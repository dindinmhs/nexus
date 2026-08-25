// AI Agent Orchestrator
// Coordinates the multi-agent workflow for incident analysis

import { prisma } from "../../lib/prisma.js";
import { callLLM, callLLMWithTools } from "../lib/openrouter.js";
import { PROMPTS } from "../utils/prompt-templates.js";
import { AGENT_TOOLS, executeToolCall } from "./agent-tools.js";

export interface OrchestratorInput {
  shipmentId?: string;
  nodeId?: string;
  description: string;
  userId: string;
  onProgress?: (agent: string, message: string, data?: any) => void;
}

export interface OrchestratorResult {
  context: Record<string, unknown>;
  riskAssessment: Record<string, unknown>;
  options: Array<Record<string, unknown>>;
  narrativeText: string;
  decisionId: string;
  incidentId: string;
}

export async function runOrchestrator(input: OrchestratorInput): Promise<OrchestratorResult> {
  const logProgress = (agent: string, msg: string, data?: any) => {
    console.log(`${agent} ${msg}`);
    if (input.onProgress) input.onProgress(agent, msg, data);
  };

  logProgress("🎯 [Orchestrator]", "Starting multi-agent workflow...");
  const startTime = Date.now();

  // ============== AGENT 1: Context Retriever ==============
  logProgress("🔍 [Agent 1]", "Membangun Konteks Penugasan (Context Retriever)...");
  const context = await retrieveContext(input);

  // Validate user exists (to handle seed resets where old local storage tokens are invalid)
  let validUserId = input.userId;
  const userExists = await prisma.user.findUnique({ where: { id: validUserId } });
  if (!userExists) {
    const fallbackUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    if (fallbackUser) validUserId = fallbackUser.id;
  }

  // ============== Create Incident ==============
  const incident = await prisma.incident.create({
    data: {
      shipmentId: input.shipmentId || null,
      nodeId: input.nodeId || null,
      type: "SIGNIFICANT_DELAY",
      description: input.description,
      status: "REPORTED",
      reportedById: validUserId,
    },
  });

  // ============== AGENT 2: Risk Analyst ==============
  logProgress("⚠️ [Agent 2]", "Menganalisis Risiko dan Dampak Finansial (Risk Analyst)...", { incidentId: incident.id });
  const contextStr = JSON.stringify(context, null, 2);
  const riskResponse = await callLLM(
    [
      { role: "system", content: "You are a supply chain risk analyst. Always respond in valid JSON." },
      { role: "user", content: PROMPTS.riskAnalyst(contextStr) },
    ],
    "riskAnalyst"
  );

  let riskAssessment: Record<string, unknown>;
  try {
    riskAssessment = JSON.parse(riskResponse.content);
  } catch (err) {
    throw new Error(`Agent 2 (Risk Analyst) returned invalid JSON: ${riskResponse.content}`);
  }

  // Update incident severity
  await prisma.incident.update({
    where: { id: incident.id },
    data: {
      severity: (riskAssessment.severity as string) || "MEDIUM",
      severityReason: (riskAssessment.reasoning as string) || "",
      status: "ACKNOWLEDGED",
    },
  });

  // ============== AGENT 3: Decision Maker (with Tool Calling) ==============
  logProgress("💡 [Agent 3]", "Menyusun Rekomendasi Keputusan dengan Tool Calling (Decision Maker)...", riskAssessment);

  const toolCallResult = await callLLMWithTools(
    [
      {
        role: "system",
        content: `Kamu adalah Decision Maker AI untuk platform supply chain NEXUS. Kamu memiliki akses ke tools untuk mencari node alternatif dan mengusulkan aksi mitigasi.

ALUR KERJA WAJIB:
1. Jika ada node/pelabuhan/gudang yang terdampak insiden, PANGGIL search_nearby_nodes untuk mencari alternatif terdekat.
2. Jika perlu tahu shipment mana yang terdampak, PANGGIL get_shipments_by_node.
3. Setelah menemukan rute baru, PANGGIL reroute_shipment. (Aksi ini hanya berupa usulan).
4. Jika node terdampak perlu dinonaktifkan, PANGGIL update_node_status. (Ini juga berupa usulan).
5. Setelah semua usulan selesai dipanggil via tool, berikan LAPORAN AKHIR berupa 3 Opsi Mitigasi dalam format JSON. Opsi A harus berisi aksi yang paling direkomendasikan.

PENTING: Gunakan ID yang valid dari database saat mengisi executable_action.`,
      },
      {
        role: "user",
        content: `KONTEKS INSIDEN:\n${contextStr}\n\nRISK ASSESSMENT:\n${JSON.stringify(riskAssessment)}\n\nBerdasarkan hasil usulan tool yang kamu jalankan, berikan laporan akhir dalam format JSON SAJA:
{
  "options": [
    {
      "id": "A",
      "title": "<judul tindakan utama>",
      "description": "<deskripsi singkat>",
      "additional_cost": <number dalam Rupiah>,
      "delay_reduction": "<deskripsi pengurangan delay>",
      "risk_level": "LOW|MEDIUM|HIGH",
      "downstream_impact": "<dampak ke downstream>",
      "confidence": <number 0-100>,
      "executable_actions": [
        {
          "type": "REROUTE_SHIPMENT|UPDATE_NODE_STATUS|UPDATE_SHIPMENT_STATUS",
          "shipmentId": "<optional id string dari context/tools>",
          "destNodeId": "<optional id string dari search_nearby_nodes>",
          "nodeId": "<optional id string dari context/tools>",
          "status": "<OFFLINE|ACTIVE|MAINTENANCE|DISRUPTED|DELAYED|AT_RISK>"
        }
      ]
    },
    { "id": "B", ... },
    { "id": "C", ... }
  ]
}`,
      },
    ],
    AGENT_TOOLS,
    executeToolCall,
    (toolName, args, result) => {
      logProgress("🔧 [Tool Call]", `${toolName}(${JSON.stringify(args)}) → ${result.summary}`);
    },
    "decisionMaker",
    8
  );

  // Parse the final response as decision options
  let decisionData: { options: Array<Record<string, unknown>> };
  try {
    // Try to extract JSON from the response (model might wrap it in text)
    const jsonMatch = toolCallResult.content.match(/\{[\s\S]*"options"[\s\S]*\}/);
    if (jsonMatch) {
      decisionData = JSON.parse(jsonMatch[0]);
    } else {
      decisionData = JSON.parse(toolCallResult.content);
    }
  } catch (err) {
    console.error("Agent 3 raw output:", toolCallResult.content);
    // Fallback: create a simple option from tool executions
    decisionData = {
      options: [
        {
          id: "A",
          title: "Aksi Mitigasi Otomatis",
          description: toolCallResult.toolExecutions.map((t) => t.result.summary).join(". ") || "AI telah menganalisis situasi.",
          additional_cost: 0,
          delay_reduction: "Dieksekusi secara otomatis oleh AI",
          risk_level: "MEDIUM",
          downstream_impact: "Telah dimitigasi oleh sistem",
          confidence: 75,
          executed: true,
        },
      ],
    };
  }

  // Attach tool execution log to each option
  for (const opt of decisionData.options) {
    (opt as any).tool_executions = toolCallResult.toolExecutions.map((t) => ({
      tool: t.tool,
      summary: t.result.summary,
      success: t.result.success,
    }));
  }

  // Save decision
  const decision = await prisma.decision.create({
    data: {
      incidentId: incident.id,
      optionsJson: decisionData.options,
      status: "PENDING",
    },
  });

  // ============== AGENT 4: Voice Narrator ==============
  logProgress("🔊 [Agent 4]", "Membuat Narasi Eksekutif (Voice Narrator)...", decisionData.options);
  const bestOption = decisionData.options[0] || {};
  const narrativeResponse = await callLLM(
    [
      { role: "system", content: "You are a voice narrator. Respond with a concise 2-3 sentence narrative in Indonesian." },
      { role: "user", content: PROMPTS.voiceNarrator(JSON.stringify(riskAssessment), JSON.stringify(bestOption)) },
    ],
    "riskAnalyst"
  );

  // Create notification
  await prisma.notification.create({
    data: {
      userId: validUserId,
      type: "DECISION_REQUIRED",
      title: "⚠️ Keputusan Diperlukan",
      message: `AI telah menganalisis insiden dan menyediakan 3 opsi keputusan.`,
      relatedId: incident.id,
    },
  });

  const elapsed = Date.now() - startTime;
  logProgress("✅ [Orchestrator]", `Selesai dalam ${elapsed}ms`, { elapsed });

  return {
    context,
    riskAssessment,
    options: decisionData.options,
    narrativeText: narrativeResponse.content,
    decisionId: decision.id,
    incidentId: incident.id,
  };
}

// Agent 1: Context Retriever
async function retrieveContext(input: OrchestratorInput): Promise<Record<string, unknown>> {
  const context: Record<string, unknown> = {};
  
  const logContext = (msg: string) => {
    console.log(`🔍 [Agent 1] ${msg}`);
    if (input.onProgress) input.onProgress("🔍 [Agent 1]", msg);
  };
  
  let targetLat = -2.5; // Default center ID
  let targetLng = 118;

  if (input.shipmentId) {
    const shipment = await prisma.shipment.findUnique({
      where: { id: input.shipmentId },
      include: {
        originNode: true,
        destNode: true,
        carrier: true,
      },
    });
    if (shipment) {
      context.shipment = {
        ...shipment,
        cargoValue: Number(shipment.cargoValue),
      };
      targetLat = shipment.destNode.lat;
      targetLng = shipment.destNode.lng;
    }
  }

  if (input.nodeId) {
    const node = await prisma.supplyNode.findUnique({
      where: { id: input.nodeId },
      include: { inventory: true },
    });
    if (node) {
      context.node = node;
      targetLat = node.lat;
      targetLng = node.lng;
    }
  }

  // Get related inventory
  const targetNodeId = input.nodeId || (context.shipment as Record<string, unknown>)?.destNodeId as string;
  if (targetNodeId) {
    const inventory = await prisma.inventory.findMany({
      where: { nodeId: targetNodeId },
    });
    context.related_inventory = inventory;
  }

  // Fetch Real Weather Data via Open-Meteo
  console.log(`☁️ Fetching real weather for coords: ${targetLat}, ${targetLng}`);
  logContext(`Mengambil data cuaca real-time (${targetLat}, ${targetLng})...`);
  context.weather = await fetchRealWeather(targetLat, targetLng);

  // Fetch Real Earthquake Data via USGS
  logContext(`Memeriksa aktivitas seismik di sekitar lokasi...`);
  context.seismic_activity = await fetchRecentEarthquakes(targetLat, targetLng);

  // Fetch Public Holiday Constraints
  logContext("Mengumpulkan Data Kalender Logistik Nasional...");
  context.logistics_calendar = await fetchPublicHolidayContext();

  // Fetch Live Forex
  logContext("Memperbarui data kurs mata uang asing...");
  context.global_economy = await fetchLiveForex();

  // Fetch Space Weather
  logContext("Memeriksa cuaca ruang angkasa & kesehatan satelit...");
  context.space_weather = await fetchSpaceWeather();

  // Air quality is now segmented along the route

  // Fetch Marine Waves (Ocean conditions)
  logContext(`Menarik Kondisi Gelombang Laut untuk Tujuan (${targetLat}, ${targetLng})...`);
  context.marine_weather = await fetchMarineWeather(targetLat, targetLng);

  // Fetch Real Road Routing (OSRM)
  if (input.shipmentId && (context.shipment as any)?.originNode && (context.shipment as any)?.destNode) {
    logContext("Menghitung Rute Pengiriman Aktual (Live Routing)...");
    const s = context.shipment as any;
    context.road_routing = await fetchRoadRouting(s.originNode.lat, s.originNode.lng, s.destNode.lat, s.destNode.lng);
    
    // --- HYBRID SYSTEM: ROUTE SEGMENTATION ---
    logContext("Memecah Jalur Menjadi Segmen Cuaca Lokal (Hybrid System)...");
    const tType = s.transportType || "TRUCK";
    let routeCoords: [number, number][] = [];
    
    if (tType === "TRUCK") {
      try {
        const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${s.originNode.lng},${s.originNode.lat};${s.destNode.lng},${s.destNode.lat}?overview=simplified&geometries=geojson`;
        const res = await fetch(osrmUrl);
        const data = await res.json() as any;
        if (data.routes && data.routes[0]) {
          routeCoords = data.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
        }
      } catch (err) {
        console.error("OSRM segment fetch error", err);
      }
    } else {
      routeCoords = [[s.originNode.lat, s.originNode.lng], [s.destNode.lat, s.destNode.lng]];
    }

    if (routeCoords.length >= 2) {
      const numSegments = 3;
      const waypoints = [];
      for (let i = 1; i <= numSegments; i++) {
        const fraction = i / (numSegments + 1);
        const index = Math.floor(fraction * (routeCoords.length - 1));
        waypoints.push(routeCoords[index]);
      }
      
      const segmentsData = [];
      for (let i = 0; i < waypoints.length; i++) {
        const [wLat, wLng] = waypoints[i];
        let segData: any = {
          segment_index: i + 1,
          lat: Math.round(wLat * 10000) / 10000,
          lng: Math.round(wLng * 10000) / 10000,
        };

        if (tType === "SHIP") {
          segData.marine_weather = await fetchMarineWeather(wLat, wLng);
        } else {
          segData.weather = await fetchRealWeather(wLat, wLng);
          segData.seismic_activity = await fetchRecentEarthquakes(wLat, wLng);
        }
        // Air quality affects all transport types (visibility)
        segData.air_quality = await fetchAirQuality(wLat, wLng);

        segmentsData.push(segData);
      }
      context.route_segments = segmentsData;
      logContext(`Berhasil mengumpulkan data bahaya untuk ${segmentsData.length} segmen jalur.`);
    }
  }

  // Fetch Regional Crisis / Disasters (UN OCHA ReliefWeb) -> BMKG
  logContext("Menarik Laporan Bencana Regional & Kabar Darurat (BNPB)...");
  context.regional_crisis = await fetchRegionalCrisisNews();

  // Fetch National News (Antara via RSS2JSON)
  logContext("Menganalisis Berita Nasional (Berita Utama)...");
  context.national_news = await fetchNationalNews();

  // Inject Exact Current Time for strict temporal reasoning
  context.current_system_time = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });

  // Mock port congestion
  context.port_congestion = {
    tanjung_priok: Math.random() > 0.5 ? "HIGH" : "MEDIUM",
    belawan: "LOW",
    wait_hours: Math.floor(Math.random() * 48),
  };

  context.description = input.description;

  return context;
}

// External API Helper: Open-Meteo
async function fetchRealWeather(lat: number, lng: number): Promise<Record<string, unknown>> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,weather_code`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch weather");
    const data = await res.json() as any;
    const current = data.current;
    
    // Parse WMO weather code
    const code = current.weather_code;
    let condition = "Clear";
    let severity = "LOW";
    if (code === 0) condition = "Cerah";
    else if (code >= 1 && code <= 3) condition = "Berawan";
    else if (code >= 45 && code <= 48) condition = "Berkabut";
    else if (code >= 51 && code <= 67) condition = "Hujan Ringan / Hujan Sedang";
    else if (code >= 80 && code <= 82) { condition = "Hujan Lebat"; severity = "HIGH"; }
    else if (code >= 95) { condition = "Badai Petir (Thunderstorm)"; severity = "CRITICAL"; }

    return {
      source: "Open-Meteo API (Real-time)",
      source_url: url,
      ui_summary: `${current.temperature_2m}°C, ${condition}`,
      coordinates: `${lat}, ${lng}`,
      temperature_celsius: current.temperature_2m,
      wind_speed_kmh: current.wind_speed_10m,
      weather_condition: condition,
      severity,
      route_alert: severity === "HIGH" || severity === "CRITICAL" ? `BAHAYA: Terdeteksi ${condition} di lokasi kargo` : "Aman untuk pengiriman",
    };
  } catch (err) {
    console.error("Open-Meteo fetch error:", err);
    return {
      source: "Mock (API Failed)",
      route_alert: "Unable to fetch real-time weather",
      severity: "LOW",
      temperature_celsius: 25,
    };
  }
}

// Helper: Haversine distance
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c; 
}

// External API Helper: USGS Earthquakes
async function fetchRecentEarthquakes(lat: number, lng: number): Promise<Record<string, unknown>> {
  try {
    // Get all M4.5+ earthquakes in the past 24 hours
    const url = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson";
    const res = await fetch(url);
    if (!res.ok) throw new Error("USGS API failed");
    const data = await res.json() as any;
    
    // Find earthquakes within 500km
    const nearbyQuakes = data.features.filter((eq: any) => {
      const eqLng = eq.geometry.coordinates[0];
      const eqLat = eq.geometry.coordinates[1];
      const distance = getDistanceFromLatLonInKm(lat, lng, eqLat, eqLng);
      return distance <= 500; // within 500km radius
    });

    if (nearbyQuakes.length > 0) {
      // Get the strongest one
      nearbyQuakes.sort((a: any, b: any) => b.properties.mag - a.properties.mag);
      const biggest = nearbyQuakes[0];
      const eqLat = biggest.geometry.coordinates[1];
      const eqLng = biggest.geometry.coordinates[0];
      const distance = getDistanceFromLatLonInKm(lat, lng, eqLat, eqLng);

      return {
        source: "USGS Earthquake API (Real-time)",
        source_url: url,
        ui_summary: `M${biggest.properties.mag} (${Math.round(distance)}km)`,
        status: "DANGER",
        alert: `Terdeteksi gempa bumi bermagnitudo ${biggest.properties.mag} di ${biggest.properties.place} (Berjarak ${Math.round(distance)} km dari lokasi insiden)`,
        magnitude: biggest.properties.mag,
        time: new Date(biggest.properties.time).toISOString(),
        action_required: "Segera aktivasi FORCE MAJEURE protokol dan periksa integritas infrastruktur bangunan",
      };
    }

    return {
      source: "USGS Earthquake API (Real-time)",
      source_url: url,
      ui_summary: "Aman (0 Gempa)",
      status: "SAFE",
      alert: "Tidak ada gempa bumi signifikan (M4.5+) dalam radius 500km dalam 24 jam terakhir.",
    };
  } catch (err) {
    console.error("USGS fetch error:", err);
    return {
      source: "Mock (API Failed)",
      status: "SAFE",
      alert: "Gagal menarik data gempa, diasumsikan stabil.",
    };
  }
}

// External API Helper: Public Holidays (Indonesia)
async function fetchPublicHolidayContext(): Promise<Record<string, unknown>> {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/ID`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Holiday API failed");
    const holidays = await res.json() as any[];
    
    // Check if we are within 7 days of a major public holiday
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    
    const upcomingHolidays = holidays.filter((h: any) => {
      const hDate = new Date(h.date);
      const diff = hDate.getTime() - today.getTime();
      return diff >= -sevenDaysMs && diff <= sevenDaysMs;
    });

    if (upcomingHolidays.length > 0) {
      const closest = upcomingHolidays[0];
      return {
        source: "Nager.Date API (Real-time)",
        source_url: url,
        ui_summary: `Libur: ${closest.localName}`,
        status: "HIGH_SEASON",
        holiday_name: closest.localName,
        holiday_date: closest.date,
        logistics_warning: `Mendekati hari raya ${closest.localName}. Risiko tinggi: Pembatasan rute truk angkutan barang (SKB 3 Menteri), kekurangan buruh angkut di pelabuhan, dan biaya armada pengganti melonjak tinggi!`,
      };
    }

    return {
      source: "Nager.Date API (Real-time)",
      source_url: url,
      ui_summary: "Kalender Normal",
      status: "NORMAL_SEASON",
      logistics_warning: "Tidak ada hari libur nasional besar dalam minggu ini. Operasional tenaga kerja dan regulasi jalan raya berjalan normal.",
    };
  } catch (err) {
    console.error("Holiday API fetch error:", err);
    return {
      source: "Mock (API Failed)",
      status: "NORMAL",
      logistics_warning: "Gagal menarik kalender libur nasional, diasumsikan normal.",
    };
  }
}

// External API Helper: Live Forex (USD to IDR)
async function fetchLiveForex(): Promise<Record<string, unknown>> {
  try {
    const url = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";
    const res = await fetch(url);
    if (!res.ok) throw new Error("Forex API failed");
    const data = await res.json() as any;
    const usdToIdr = data.usd.idr;

    return {
      source: "Currency-API (Real-time)",
      source_url: url,
      ui_summary: `1 USD = Rp ${Math.round(usdToIdr).toLocaleString('id-ID')}`,
      usd_to_idr: Math.round(usdToIdr),
      economic_warning: usdToIdr > 15800 ? "Nilai tukar Rupiah sedang melemah. Biaya replacement part (impor) akan sangat mahal, prioritaskan penyelamatan kargo ini daripada memesan ulang!" : "Nilai tukar relatif stabil.",
    };
  } catch (err) {
    console.error("Forex fetch error:", err);
    return {
      source: "Mock (API Failed)",
      usd_to_idr: 15500,
      economic_warning: "Asumsi nilai tukar stabil.",
    };
  }
}

// External API Helper: NOAA Space Weather (Geomagnetic Storms)
async function fetchSpaceWeather(): Promise<Record<string, unknown>> {
  try {
    const url = "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json";
    const res = await fetch(url);
    if (!res.ok) throw new Error("NOAA API failed");
    const data = await res.json() as any[];
    
    // The first element is the header, the last element is the latest reading
    const latest = data[data.length - 1];
    const kpIndex = parseFloat(latest[1]);

    if (kpIndex >= 5) {
      return {
        source: "NOAA Space Weather (Real-time)",
        source_url: url,
        ui_summary: `Badai (Kp: ${kpIndex})`,
        status: "GEOMAGNETIC_STORM",
        kp_index: kpIndex,
        space_warning: `Terdeteksi Badai Geomagnetik Matahari (Kp-Index: ${kpIndex}). PERINGATAN: Sinyal GPS untuk pelacakan kapal laut dan komunikasi satelit berpotensi terputus!`,
      };
    }

    return {
      source: "NOAA Space Weather (Real-time)",
      source_url: url,
      ui_summary: `Kp: ${kpIndex} (Normal)`,
      status: "NORMAL",
      kp_index: kpIndex,
      space_warning: "Cuaca antariksa normal. Sinyal GPS satelit dan pelacakan telematika stabil.",
    };
  } catch (err) {
    console.error("NOAA fetch error:", err);
    return {
      source: "Mock (API Failed)",
      status: "NORMAL",
      space_warning: "Gagal menarik data antariksa, asumsi satelit aman.",
    };
  }
}

// External API Helper: Air Quality & Visibility (PM2.5 / Karhutla)
async function fetchAirQuality(lat: number, lng: number): Promise<Record<string, unknown>> {
  try {
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm10,pm2_5`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("AQI API failed");
    const data = await res.json() as any;
    const pm25 = data.current.pm2_5;
    const pm10 = data.current.pm10;

    let visibility_status = "CLEAR";
    let warning = "Jarak pandang dan kualitas udara normal bebas asap.";

    if (pm25 > 150 || pm10 > 250) {
      visibility_status = "HAZARD_SMOG";
      warning = `BAHAYA: Terdeteksi kabut asap pekat / polusi ekstrem (PM2.5: ${pm25} µg/m³). Jarak pandang penerbangan & maritim sangat buruk. Potensi DELAY pada seluruh jadwal keberangkatan!`;
    } else if (pm25 > 75) {
      visibility_status = "POOR_VISIBILITY";
      warning = "Kualitas udara memburuk. Ada potensi keterlambatan jadwal angkutan akibat jarak pandang terbatas.";
    }

    return {
      source: "Open-Meteo Air Quality (Real-time)",
      source_url: url,
      ui_summary: `PM2.5: ${pm25} (${visibility_status})`,
      pm2_5_level: pm25,
      visibility_status,
      air_quality_warning: warning,
    };
  } catch (err) {
    console.error("AQI fetch error:", err);
    return {
      source: "Mock (API Failed)",
      visibility_status: "NORMAL",
      air_quality_warning: "Asumsi jarak pandang aman.",
    };
  }
}

// External API Helper: Marine Waves & Ocean Currents
async function fetchMarineWeather(lat: number, lng: number): Promise<Record<string, unknown>> {
  try {
    const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lng}&current=wave_height`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Marine API failed");
    const data = await res.json() as any;
    const waveHeight = data.current.wave_height;

    if (waveHeight === null || waveHeight === undefined) {
      return {
        source: "Open-Meteo Marine (Real-time)",
        source_url: url,
        ui_summary: "Inland (Darat)",
        status: "INLAND",
        marine_warning: "Lokasi kargo berada di pedalaman darat (Inland), tidak terpengaruh kondisi ombak laut.",
      };
    }

    let status = "CALM_SEA";
    let warning = `Tinggi gelombang laut normal (${waveHeight} meter). Operasional pelabuhan dan kapal tongkang sangat aman.`;

    if (waveHeight > 4.0) {
      status = "DANGEROUS_WAVES";
      warning = `BAHAYA MARITIM: Gelombang laut ekstrem (${waveHeight} meter)! Operasional bongkar muat ditutup sementara, kapal dilarang bersandar/berlayar!`;
    } else if (waveHeight > 2.5) {
      status = "ROUGH_SEA";
      warning = `Gelombang laut cukup tinggi (${waveHeight} meter). Kapal kecil dilarang berlayar, kecepatan bongkar muat melambat signifikan.`;
    }

    return {
      source: "Open-Meteo Marine (Real-time)",
      source_url: url,
      ui_summary: `${waveHeight}m (${status})`,
      wave_height_meters: waveHeight,
      sea_status: status,
      marine_warning: warning,
    };
  } catch (err) {
    console.error("Marine fetch error:", err);
    return {
      source: "Mock (API Failed)",
      status: "UNKNOWN",
      marine_warning: "Gagal menarik data gelombang laut, asumsi laut aman.",
    };
  }
}

// External API Helper: TomTom Live Traffic & Routing ETA
async function fetchRoadRouting(lat1: number, lng1: number, lat2: number, lng2: number): Promise<Record<string, unknown>> {
  try {
    // Gunakan env var, jika gagal gunakan API key langsung sebagai safety net untuk demo
    const apiKey = process.env.TOMTOM_API_KEY || "E7VRsr2ecvr2KTE5MVxJbgxmkI1ScKzL";
    if (!apiKey || apiKey === "YOUR_TOMTOM_API_KEY_HERE") {
      throw new Error("Missing TomTom API Key");
    }

    // TomTom format: lat,lng:lat,lng
    const url = `https://api.tomtom.com/routing/1/calculateRoute/${lat1},${lng1}:${lat2},${lng2}/json?key=${apiKey}&traffic=true`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("TomTom API failed");
    const data = await res.json() as any;

    if (data.routes && data.routes.length > 0) {
      const summary = data.routes[0].summary;
      const distanceKm = summary.lengthInMeters / 1000;
      const normalTimeHours = summary.noTrafficTravelTimeInSeconds / 3600;
      const actualTimeHours = summary.travelTimeInSeconds / 3600;
      const delayMinutes = summary.trafficDelayInSeconds / 60;

      let trafficStatus = "LANCAR";
      if (delayMinutes > 60) trafficStatus = "MACET PARAH";
      else if (delayMinutes > 20) trafficStatus = "PADAT MERAYAP";
      else if (delayMinutes > 5) trafficStatus = "RAMAI LANCAR";

      return {
        source: "TomTom Live Traffic (Real-time)",
        source_url: url,
        ui_summary: `${Math.round(distanceKm)}km (${trafficStatus})`,
        status: "ROUTE_CALCULATED",
        driving_distance_km: Math.round(distanceKm * 10) / 10,
        estimated_driving_hours: Math.round(actualTimeHours * 10) / 10,
        normal_driving_hours: Math.round(normalTimeHours * 10) / 10,
        live_traffic_delay_minutes: Math.round(delayMinutes),
        routing_info: `Jarak tempuh ${Math.round(distanceKm)} km. Waktu normal ${Math.round(normalTimeHours*10)/10} jam. Waktu aktual saat ini ${Math.round(actualTimeHours*10)/10} jam. Keterlambatan akibat macet riil: ${Math.round(delayMinutes)} menit. Status: ${trafficStatus}.`,
      };
    }
    
    throw new Error("No route found");
  } catch (err) {
    console.error("TomTom fetch error:", err);
    return {
      source: "Mock (API Failed / Overwater)",
      status: "ROUTE_UNKNOWN",
      routing_info: "Tidak dapat mengkalkulasi rute darat (mungkin terpisahkan lautan atau rute pulau yang berbeda).",
    };
  }
}

// External API Helper: BMKG Peringatan Dini (Indonesia)
async function fetchRegionalCrisisNews(): Promise<Record<string, unknown>> {
  try {
    const url = "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json";
    const res = await fetch(url);
    if (!res.ok) throw new Error("BMKG API failed");
    const data = await res.json() as any;

    if (data.Infogempa && data.Infogempa.gempa) {
      const gempa = data.Infogempa.gempa;
      return {
        source: "BMKG Indonesia (Real-time)",
        source_url: url,
        ui_summary: `Info BMKG: ${gempa.Wilayah.substring(0, 20)}...`,
        status: "MONITORING_ACTIVE",
        latest_regional_disasters: `Magnitudo ${gempa.Magnitude} di ${gempa.Wilayah}`,
        crisis_warning: `BMKG melaporkan gempa M${gempa.Magnitude} di ${gempa.Wilayah}. Meskipun gempa lokal, harap periksa potensi kerusakan jalan tol atau pelabuhan di wilayah tersebut.`,
      };
    }
    
    throw new Error("Invalid BMKG data");
  } catch (err) {
    console.error("BMKG fetch error:", err);
    return {
      source: "Mock (API Failed)",
      source_url: "https://data.bmkg.go.id/",
      ui_summary: "BMKG Aman (Mock)",
      status: "UNKNOWN",
      crisis_warning: "Gagal menarik data BMKG, asumsi operasional aman.",
    };
  }
}

// External API Helper: Antara News (Berita Nasional)
async function fetchNationalNews(): Promise<Record<string, unknown>> {
  try {
    const url = "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antaranews.com%2Frss%2Fterkini.xml";
    const res = await fetch(url);
    if (!res.ok) throw new Error("News API failed");
    const data = await res.json() as any;

    if (data.items && data.items.length > 0) {
      const topNews = data.items.slice(0, 3).map((n: any) => n.title).join(" | ");
      return {
        source: "Antara News (Real-time)",
        source_url: data.feed.link || url,
        ui_summary: `Berita: ${data.items[0].title.substring(0, 25)}...`,
        status: "MONITORING_ACTIVE",
        latest_national_news: topNews,
        news_warning: "Ini adalah daftar berita (headline) nasional terkini. Perhatikan apakah ada berita tentang demo buruh, kebijakan pelabuhan, atau bencana alam yang dapat mengganggu Supply Chain.",
      };
    }
    
    return {
      source: "Antara News (Real-time)",
      source_url: url,
      ui_summary: "Berita: Aman",
      status: "SAFE",
      news_warning: "Tidak ada berita nasional terkini.",
    };
  } catch (err) {
    console.error("News fetch error:", err);
    return {
      source: "Mock (API Failed)",
      source_url: "https://www.antaranews.com/",
      ui_summary: "Berita: Offline",
      status: "UNKNOWN",
      news_warning: "Gagal menarik data berita.",
    };
  }
}

// Agent 5: Inventory Advisor
export async function runInventoryAdvisor(): Promise<Record<string, unknown>> {
  console.log("🏭 [Agent 5] Inventory Advisor...");

  const inventory = await prisma.inventory.findMany({
    include: { node: { select: { name: true, type: true } } },
  });

  const inventoryStr = JSON.stringify(
    inventory.map((i) => ({
      sku: i.sku,
      product: i.productName,
      warehouse: i.node.name,
      stock: i.currentStock,
      safetyStock: i.safetyStock,
      status: i.status,
      lastMovement: i.lastMovement,
    })),
    null,
    2
  );

  const response = await callLLM(
    [
      { role: "system", content: "You are an inventory advisor. Always respond in valid JSON." },
      { role: "user", content: PROMPTS.inventoryAdvisor(inventoryStr) },
    ],
    "inventoryAdvisor"
  );

  try {
    return JSON.parse(response.content);
  } catch {
    return { recommendations: [], raw: response.content };
  }
}

// Agent 6: Severity Scorer
export async function runSeverityScorer(
  description: string,
  shipmentId?: string,
  nodeId?: string
): Promise<Record<string, unknown>> {
  console.log("🔎 [Agent 6] Severity Scorer...");

  let context = "";
  if (shipmentId) {
    const shipment = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: { originNode: true, destNode: true },
    });
    if (shipment) {
      context += `Shipment: ${shipment.code}, Kargo: Rp ${Number(shipment.cargoValue).toLocaleString()}, ${shipment.commodity}. `;
      context += `Dari: ${shipment.originNode.name} ke ${shipment.destNode.name}. `;
    }
  }
  if (nodeId) {
    const node = await prisma.supplyNode.findUnique({ where: { id: nodeId } });
    if (node) {
      context += `Node: ${node.name} (${node.type}), Kapasitas: ${node.capacity}, Load: ${node.currentLoad}. `;
    }
  }

  const response = await callLLM(
    [
      { role: "system", content: "You are a severity scorer. Always respond in valid JSON." },
      { role: "user", content: PROMPTS.severityScorer(description, context) },
    ],
    "severityScorer"
  );

  try {
    return JSON.parse(response.content);
  } catch (err) {
    throw new Error(`Agent (Severity Scorer) returned invalid JSON: ${response.content}`);
  }
}

// Agent 7: Cascade Simulator
export async function runCascadeSimulator(
  nodeId: string,
  failureType: string,
  duration: string
): Promise<Record<string, unknown>> {
  console.log("🌊 [Agent 7] Cascade Simulator...");

  const node = await prisma.supplyNode.findUnique({
    where: { id: nodeId },
    include: {
      originShipments: { include: { destNode: true, carrier: true } },
      destShipments: { include: { originNode: true, carrier: true } },
      inventory: true,
    },
  });

  if (!node) throw new Error("Node not found");

  const nodeInfo = `${node.name} (${node.type}), Kapasitas: ${node.capacity}, Load: ${node.currentLoad}, Status: ${node.status}`;

  const connectedData = JSON.stringify({
    outgoing_shipments: node.originShipments.map((s) => ({
      code: s.code,
      dest: s.destNode.name,
      cargoValue: Number(s.cargoValue),
      status: s.status,
    })),
    incoming_shipments: node.destShipments.map((s) => ({
      code: s.code,
      origin: s.originNode.name,
      cargoValue: Number(s.cargoValue),
      status: s.status,
    })),
    inventory: node.inventory.map((i) => ({
      sku: i.sku,
      product: i.productName,
      stock: i.currentStock,
      safetyStock: i.safetyStock,
    })),
  }, null, 2);

  const response = await callLLM(
    [
      { role: "system", content: "You are a cascade simulator. Always respond in valid JSON." },
      { role: "user", content: PROMPTS.cascadeSimulator(nodeInfo, failureType, duration, connectedData) },
    ],
    "cascadeSimulator"
  );

  try {
    return JSON.parse(response.content);
  } catch (err) {
    throw new Error(`Agent 7 (Cascade Simulator) returned invalid JSON: ${response.content}`);
  }
}
