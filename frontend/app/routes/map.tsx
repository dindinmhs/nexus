import { useState, useEffect, useRef, Fragment, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, X, Package, AlertTriangle, Anchor, Factory, Store, Shield, Plane, TrainFront,
  BrainCircuit, Send, Loader2, CheckCircle2, XCircle, ChevronDown, ChevronUp,
  Volume2, VolumeX, Sparkles, TrendingUp, DollarSign, Clock, Database, ExternalLink,
  FlaskConical, Play, Zap, Truck, Plus, Pencil, Trash2, Lock, Unlock, Save, GripVertical, Component, Wrench,
} from "lucide-react";
import { renderToString } from "react-dom/server";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import { getRoleStampTheme } from "~/lib/roleTheme";
import type { SupplyNode, Shipment, CopilotResult, DecisionOption, SimulationResult } from "~/types";

const NODE_TYPES = [
  { value: "SUPPLIER", label: "Supplier", icon: "🏭" },
  { value: "MANUFACTURER", label: "Manufaktur", icon: "🏭" },
  { value: "DISTRIBUTION_CENTER", label: "Gudang", icon: "📦" },
  { value: "PORT", label: "Pelabuhan", icon: "⚓" },
  { value: "AIRPORT", label: "Bandara", icon: "✈️" },
  { value: "STATION", label: "Stasiun", icon: "🚂" },
  { value: "CUSTOMER", label: "Customer", icon: "🏪" },
];

const NODE_STATUSES = [
  { value: "ACTIVE", label: "Active", color: "#22c55e" },
  { value: "AT_RISK", label: "At Risk", color: "#f59e0b" },
  { value: "DISRUPTED", label: "Disrupted", color: "#ef4444" },
  { value: "OFFLINE", label: "Offline", color: "#94a3b8" },
];

const nodeIcons: Record<string, typeof MapPin> = {
  SUPPLIER: Component,
  MANUFACTURER: Factory,
  DISTRIBUTION_CENTER: Package,
  PORT: Anchor,
  AIRPORT: Plane,
  STATION: TrainFront,
  CUSTOMER: Store,
};

const statusColors: Record<string, string> = {
  ACTIVE: "#22c55e",
  AT_RISK: "#f59e0b",
  DISRUPTED: "#ef4444",
  OFFLINE: "#94a3b8",
};

const shipmentStatusColors: Record<string, string> = {
  ON_TRACK: "#22c55e",
  AT_RISK: "#f59e0b",
  DELAYED: "#ea580c",
  DISRUPTED: "#ef4444",
  DELIVERED: "#3b82f6",
};

const getRouteColor = (destName: string) => {
  let hash = 0;
  for (let i = 0; i < destName.length; i++) {
    hash = destName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 90%, 50%)`;
};

const getCurvePoints = (startLat: number, startLng: number, endLat: number, endLng: number): [number, number][] => {
  const points: [number, number][] = [];
  const numPoints = 50;
  const midLat = (startLat + endLat) / 2;
  const midLng = (startLng + endLng) / 2;
  const latDiff = endLat - startLat;
  const lngDiff = endLng - startLng;
  const offset = 0.2;
  const ctrlLat = midLat - lngDiff * offset;
  const ctrlLng = midLng + latDiff * offset;
  for (let i = 0; i <= numPoints; i++) {
    const t = i / numPoints;
    const t1 = 1 - t;
    const lat = t1 * t1 * startLat + 2 * t1 * t * ctrlLat + t * t * endLat;
    const lng = t1 * t1 * startLng + 2 * t1 * t * ctrlLng + t * t * endLng;
    points.push([lat, lng]);
  }
  return points;
};

function formatRupiah(n: number): string {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(0)}jt`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

const failureTypes = [
  { value: "FLOOD", label: "🌊 Banjir", desc: "Node terdampak banjir" },
  { value: "EARTHQUAKE", label: "🏚️ Gempa Bumi", desc: "Kerusakan infrastruktur" },
  { value: "FIRE", label: "🔥 Kebakaran", desc: "Kebakaran gudang/fasilitas" },
  { value: "POWER_OUTAGE", label: "⚡ Mati Listrik", desc: "Pemadaman listrik" },
  { value: "LABOR_STRIKE", label: "✊ Mogok Kerja", desc: "Aksi mogok kerja" },
  { value: "PORT_CLOSURE", label: "⚓ Penutupan Pelabuhan", desc: "Pelabuhan ditutup" },
];

const durations = [
  { value: "1 hari", label: "1 Hari" },
  { value: "3 hari", label: "3 Hari" },
  { value: "7 hari", label: "1 Minggu" },
  { value: "14 hari", label: "2 Minggu" },
  { value: "30 hari", label: "1 Bulan" },
];

const riskColors: Record<string, { bg: string; text: string; border: string }> = {
  LOW: { bg: "#dcfce7", text: "#16a34a", border: "#bbf7d0" },
  MEDIUM: { bg: "#fef3c7", text: "#d97706", border: "#fde68a" },
  HIGH: { bg: "#ffedd5", text: "#ea580c", border: "#fed7aa" },
  CRITICAL: { bg: "#fee2e2", text: "#dc2626", border: "#fecaca" },
};

export default function MapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isCarrier, canSeeFinancials, canTriggerAI } = useAuth();
  const roleStamp = getRoleStampTheme(user?.role || "OPS_MANAGER");

  // Map Data State
  const [nodes, setNodes] = useState<SupplyNode[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedNode, setSelectedNode] = useState<SupplyNode | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [filterType, setFilterType] = useState<string>("ACTIVE_ROUTES_ONLY");
  const [loading, setLoading] = useState(true);
  const [routeGeometries, setRouteGeometries] = useState<Record<string, [number, number][]>>({});
  const [firstLegGeometries, setFirstLegGeometries] = useState<Record<string, [number, number][]>>({});
  const [lastLegGeometries, setLastLegGeometries] = useState<Record<string, [number, number][]>>({});
  const [activeShipmentId, setActiveShipmentId] = useState<string | null>(null);
  const [Leaflet, setLeaflet] = useState<any>(null);

  // Admin Node Management State
  const isAdmin = user?.role === "ADMIN";
  const [manageMode, setManageMode] = useState(false);
  const [nodeFormModal, setNodeFormModal] = useState<{ mode: "create" | "edit"; node?: SupplyNode; lat?: number; lng?: number } | null>(null);
  const [nodeFormData, setNodeFormData] = useState({ name: "", type: "DISTRIBUTION_CENTER", lat: "", lng: "", address: "", capacity: "", status: "ACTIVE" });
  const [nodeFormLoading, setNodeFormLoading] = useState(false);
  const [nodeFormError, setNodeFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<SupplyNode | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ lat: number; lng: number; x: number; y: number } | null>(null);
  const [showLegend, setShowLegend] = useState(true);

  // Admin Shipment Management State
  const [drawRouteOrigin, setDrawRouteOrigin] = useState<SupplyNode | null>(null);
  const [shipmentFormModal, setShipmentFormModal] = useState<{ mode: "create" | "edit"; shipment?: Shipment; originNode?: SupplyNode; destNode?: SupplyNode } | null>(null);
  const [shipmentFormData, setShipmentFormData] = useState({ code: "", transportType: "TRUCK", carrierId: "", commodity: "", cargoValue: "", weightKg: "", etaOriginal: "", status: "ON_TRACK", currentLat: "", currentLng: "" });
  const [carriers, setCarriers] = useState<Array<{id: string, name: string}>>([]);
  const [shipmentFormLoading, setShipmentFormLoading] = useState(false);
  const [shipmentFormError, setShipmentFormError] = useState<string | null>(null);
  const [deleteShipmentConfirm, setDeleteShipmentConfirm] = useState<Shipment | null>(null);

  // AI Panel State
  const initialMode = searchParams.get("mode") === "simulator" ? "simulator" : "copilot";
  const [showAIPanel, setShowAIPanel] = useState(searchParams.has("mode"));
  const [aiMode, setAiMode] = useState<"copilot" | "simulator">(initialMode as any);

  // Copilot State
  const [copilotDesc, setCopilotDesc] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotResult, setCopilotResult] = useState<CopilotResult | null>(null);
  const [copilotProgressLogs, setCopilotProgressLogs] = useState<{agent: string, message: string}[]>([]);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [expandedOption, setExpandedOption] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  // Simulator State
  const [simFailure, setSimFailure] = useState("");
  const [simDuration, setSimDuration] = useState("3 hari");
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  // Audio Permission
  const [audioEnabled, setAudioEnabled] = useState(false);

  const aiPanelRef = useRef<HTMLDivElement>(null);
  const useMapEventsRef = useRef<any>(null);

  // --- Data Reload helper ---
  const reloadNodes = useCallback(async () => {
    try {
      const n = await api.getAllNodes();
      setNodes(n);
    } catch (err) { console.error(err); }
  }, []);

  const reloadShipments = useCallback(async () => {
    try {
      const s = await api.getShipments();
      setShipments(s);
    } catch (err) { console.error(err); }
  }, []);

  // --- Admin: Open Node Form ---
  const openNodeForm = useCallback((mode: "create" | "edit", node?: SupplyNode, lat?: number, lng?: number) => {
    setNodeFormError(null);
    setNodeFormModal({ mode, node, lat, lng });
    if (mode === "edit" && node) {
      setNodeFormData({
        name: node.name,
        type: node.type,
        lat: String(node.lat),
        lng: String(node.lng),
        address: node.address || "",
        capacity: node.capacity ? String(node.capacity) : "",
        status: node.status,
      });
    } else {
      setNodeFormData({
        name: "",
        type: "DISTRIBUTION_CENTER",
        lat: lat ? lat.toFixed(6) : "",
        lng: lng ? lng.toFixed(6) : "",
        address: "",
        capacity: "",
        status: "ACTIVE",
      });
    }
    setContextMenu(null);
  }, []);

  // --- Admin: Submit Node Form ---
  const handleNodeFormSubmit = async () => {
    if (!nodeFormData.name || !nodeFormData.type || !nodeFormData.lat || !nodeFormData.lng) {
      setNodeFormError("Nama, Tipe, Latitude, dan Longitude wajib diisi.");
      return;
    }
    setNodeFormLoading(true);
    setNodeFormError(null);
    try {
      if (nodeFormModal?.mode === "create") {
        await api.createNode(nodeFormData);
      } else if (nodeFormModal?.mode === "edit" && nodeFormModal.node) {
        await api.updateNode(nodeFormModal.node.id, nodeFormData);
      }
      setNodeFormModal(null);
      await reloadNodes();
      setSelectedNode(null);
    } catch (err: any) {
      setNodeFormError(err.message || "Gagal menyimpan node.");
    } finally {
      setNodeFormLoading(false);
    }
  };

  // --- Admin: Delete Node ---
  const handleDeleteNode = async () => {
    if (!deleteConfirm) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await api.deleteNode(deleteConfirm.id);
      setDeleteConfirm(null);
      setSelectedNode(null);
      await reloadNodes();
    } catch (err: any) {
      setDeleteError(err.message || "Gagal menghapus node.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // --- Admin: Open Shipment Form ---
  const openShipmentForm = useCallback((mode: "create" | "edit", shipment?: Shipment, originNode?: SupplyNode, destNode?: SupplyNode) => {
    setShipmentFormError(null);
    setShipmentFormModal({ mode, shipment, originNode, destNode });
    
    // Auto-generate code for create
    const randomCode = `SHP-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

    if (mode === "edit" && shipment) {
      setShipmentFormData({
        code: shipment.code,
        transportType: shipment.transportType,
        carrierId: shipment.carrierId || (carriers[0]?.id || ""),
        commodity: shipment.commodity,
        cargoValue: shipment.cargoValue ? shipment.cargoValue.toString() : "",
        weightKg: shipment.weightKg ? shipment.weightKg.toString() : "",
        etaOriginal: shipment.etaOriginal ? new Date(shipment.etaOriginal).toISOString().slice(0, 16) : "",
        status: shipment.status,
        currentLat: shipment.currentLat ? shipment.currentLat.toString() : "",
        currentLng: shipment.currentLng ? shipment.currentLng.toString() : "",
      });
    } else {
      setShipmentFormData({
        code: randomCode,
        transportType: "TRUCK",
        carrierId: carriers[0]?.id || "",
        commodity: "",
        cargoValue: "",
        weightKg: "",
        etaOriginal: "",
        status: "ON_TRACK",
        currentLat: "",
        currentLng: "",
      });
    }
  }, [carriers]);

  // --- Admin: Submit Shipment Form ---
  const handleShipmentFormSubmit = async () => {
    if (!shipmentFormData.code || !shipmentFormData.carrierId || !shipmentFormData.commodity || !shipmentFormData.cargoValue || !shipmentFormData.etaOriginal) {
      setShipmentFormError("Kode, Carrier, Komoditas, Nilai Kargo, dan ETA wajib diisi.");
      return;
    }
    
    const oNode = shipmentFormModal?.mode === "create" ? shipmentFormModal.originNode : shipmentFormModal?.shipment?.originNode;
    const dNode = shipmentFormModal?.mode === "create" ? shipmentFormModal.destNode : shipmentFormModal?.shipment?.destNode;
    
    if (!oNode || !dNode) {
      setShipmentFormError("Origin dan Destination Node harus ada.");
      return;
    }

    setShipmentFormLoading(true);
    setShipmentFormError(null);
    try {
      if (shipmentFormModal?.mode === "create") {
        await api.createShipment({
          ...shipmentFormData,
          originNodeId: oNode.id,
          destNodeId: dNode.id,
        });
      } else if (shipmentFormModal?.mode === "edit" && shipmentFormModal.shipment) {
        await api.updateShipment(shipmentFormModal.shipment.id, {
          ...shipmentFormData,
          originNodeId: oNode.id,
          destNodeId: dNode.id,
        });
      }
      setShipmentFormModal(null);
      setDrawRouteOrigin(null); // Reset draw mode
      await reloadShipments();
      setSelectedShipment(null);
    } catch (err: any) {
      setShipmentFormError(err.message || "Gagal menyimpan pengiriman.");
    } finally {
      setShipmentFormLoading(false);
    }
  };

  // --- Admin: Delete Shipment ---
  const handleDeleteShipment = async () => {
    if (!deleteShipmentConfirm) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await api.deleteShipment(deleteShipmentConfirm.id);
      setDeleteShipmentConfirm(null);
      setSelectedShipment(null);
      await reloadShipments();
    } catch (err: any) {
      setDeleteError(err.message || "Gagal menghapus pengiriman.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // --- Data Loading ---
  useEffect(() => {
    Promise.all([
      import("react-leaflet"),
      import("leaflet"),
      import("leaflet/dist/leaflet.css" as any)
    ]).then(([rl, l]) => {
      setLeaflet({
        MapContainer: rl.MapContainer,
        TileLayer: rl.TileLayer,
        Marker: rl.Marker,
        Popup: rl.Popup,
        Polyline: rl.Polyline,
        CircleMarker: rl.CircleMarker,
        useMapEvents: rl.useMapEvents,
        useMap: rl.useMap,
        L: l.default,
      });
    }).catch(console.error);

    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getAllNodes(),
      api.getShipments(),
      api.getCarriers(), // Fetch carriers
    ])
      .then(([n, s, c]) => {
        setNodes(n);
        setShipments(s);
        setCarriers(c);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load map data:", err);
        setLoading(false);
      });
  }, [navigate]);

  // --- Route Geometry Fetching ---
  useEffect(() => {
    const fetchRoutes = async () => {
      const newGeometries: Record<string, [number, number][]> = {};
      const newFirstLegs: Record<string, [number, number][]> = {};
      const newLastLegs: Record<string, [number, number][]> = {};
      for (const s of shipments) {
        if (s.status === "DELIVERED") continue;
        const tType = (s as any).transportType;
        if (tType === "TRUCK") {
          try {
            const res = await fetch(`http://router.project-osrm.org/route/v1/driving/${s.originNode.lng},${s.originNode.lat};${s.destNode.lng},${s.destNode.lat}?overview=full&geometries=geojson`);
            const data = await res.json();
            if (data.routes && data.routes[0]) {
              newGeometries[s.id] = data.routes[0].geometry.coordinates.map((coord: any) => [coord[1], coord[0]]);
            }
          } catch (err) {}
        } else if (tType === "SHIP" || tType === "FLIGHT") {
           const originHub = (s as any).originHub;
           const destHub = (s as any).destHub;
           if (originHub && destHub) {
             try {
               const r1 = await fetch(`http://router.project-osrm.org/route/v1/driving/${s.originNode.lng},${s.originNode.lat};${originHub.lng},${originHub.lat}?overview=full&geometries=geojson`);
               const d1 = await r1.json();
               if (d1.routes?.[0]) newFirstLegs[s.id] = d1.routes[0].geometry.coordinates.map((c:any) => [c[1], c[0]]);
             } catch (e) {}
             try {
               const r2 = await fetch(`http://router.project-osrm.org/route/v1/driving/${destHub.lng},${destHub.lat};${s.destNode.lng},${s.destNode.lat}?overview=full&geometries=geojson`);
               const d2 = await r2.json();
               if (d2.routes?.[0]) newLastLegs[s.id] = d2.routes[0].geometry.coordinates.map((c:any) => [c[1], c[0]]);
             } catch (e) {}
           }
        }
      }
      setRouteGeometries(newGeometries);
      setFirstLegGeometries(newFirstLegs);
      setLastLegGeometries(newLastLegs);
    };
    if (shipments.length > 0 && nodes.length > 0) fetchRoutes();
  }, [shipments, nodes]);

  // --- Map Click → AI Context ---
  const handleNodeClickForAI = (node: SupplyNode) => {
    setSelectedNode(node);
    setSelectedShipment(null);
    setActiveShipmentId(null);
    // If AI panel open, scroll to top
    if (showAIPanel) {
      setCopilotResult(null);
      setSimResult(null);
      setAccepted(false);
      setCopilotError(null);
      setSimError(null);
    }
  };

  const handleShipmentClickForAI = (s: Shipment) => {
    setSelectedShipment(s);
    setSelectedNode(null);
    setActiveShipmentId(s.id);
    if (showAIPanel) {
      setCopilotResult(null);
      setSimResult(null);
      setAccepted(false);
      setCopilotError(null);
      setSimError(null);
    }
  };

  // --- Copilot Handlers ---
  async function handleCopilotAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!copilotDesc.trim() || !user) return;
    
    setCopilotLoading(true);
    setCopilotResult(null);
    setCopilotProgressLogs([]);
    setAccepted(false);
    setCopilotError(null);
    try {
      const res = await api.analyzeStream({
        shipmentId: selectedShipment?.id || undefined,
        nodeId: selectedNode?.id || undefined,
        description: copilotDesc,
        userId: user.id,
      }, (agent, message) => {
        setCopilotProgressLogs(prev => [...prev, { agent, message }]);
      });
      setCopilotResult(res);
      
      // Auto-reload map data (tool calling may have changed DB during analysis)
      await reloadNodes();
      await reloadShipments();
      
      // Auto-play TTS narrative
      if (res.narrativeText) {
        setTimeout(() => {
          if (speaking) { speechSynthesis.cancel(); }
          const utterance = new SpeechSynthesisUtterance(res.narrativeText);
          utterance.lang = "id-ID";
          utterance.rate = 0.95;
          utterance.onend = () => setSpeaking(false);
          speechSynthesis.speak(utterance);
          setSpeaking(true);
        }, 500); // slight delay to ensure UI is ready
      }
    } catch (err: any) { 
      console.error(err);
      setCopilotError(err.message || String(err));
    }
    finally { setCopilotLoading(false); }
  }

  function handleSpeak(text: string) {
    if (speaking) { speechSynthesis.cancel(); setSpeaking(false); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  async function handleAccept(option: DecisionOption) {
    if (!copilotResult || !user) return;
    setAccepting(option.id);
    try {
      await api.acceptDecision(copilotResult.decisionId, option.id, user.id);
      setAccepted(true);
      await reloadNodes();
      await reloadShipments();
    } catch (err) { console.error(err); }
    finally { setAccepting(null); }
  }

  // --- Simulator Handlers ---
  async function handleRunSimulation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedNode || !simFailure) return;
    setSimLoading(true);
    setSimResult(null);
    setSimError(null);
    try {
      const res = await api.runSimulation({
        nodeId: selectedNode.id,
        failureType: simFailure,
        duration: simDuration,
      });
      setSimResult(res);
    } catch (err: any) { 
      console.error(err);
      setSimError(err.message || String(err));
    }
    finally { setSimLoading(false); }
  }
  const filteredNodes = nodes.filter((n) => {
    if (filterType === "ACTIVE_ROUTES_ONLY") {
      return shipments.some(s => s.originNodeId === n.id || s.destNodeId === n.id || (s as any).originHub?.id === n.id || (s as any).destHub?.id === n.id);
    }
    if (filterType && filterType !== "") {
      return n.type === filterType;
    }
    return true;
  });

  return (
    <div className="page-enter h-screen flex flex-col relative">
      {!audioEnabled && (
        <div className="absolute inset-0 z-[9999] bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-sm text-center border border-gray-100">
            <Volume2 size={48} className="mx-auto mb-4 text-primary-600" />
            <h2 className="text-xl font-bold mb-2">Akses Audio Diperlukan</h2>
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              Sistem AI NEXUS menggunakan fitur narasi suara (Text-to-Speech) untuk memberikan laporan secara real-time. Izinkan akses audio untuk melanjutkan.
            </p>
            <button 
              onClick={() => {
                const warmup = new SpeechSynthesisUtterance("");
                warmup.volume = 0;
                speechSynthesis.speak(warmup);
                setAudioEnabled(true);
              }}
              className="btn btn-primary w-full py-3 text-sm font-semibold"
            >
              Izinkan Audio & Masuk ke Peta
            </button>
          </div>
        </div>
      )}

      <Header title="Supply Chain Control Tower" subtitle="Pusat kendali visibilitas seluruh node dan rute pengiriman" />

      <div className="flex-1 flex overflow-hidden">
        {/* ===== LEFT: MAP ===== */}
        <div className="flex-1 relative overflow-hidden">
          {/* Filter Bar */}
          <div className="absolute top-4 left-4 z-[1000] flex gap-2 flex-wrap">
            {[
              { value: "ACTIVE_ROUTES_ONLY", label: "Semua Node (Aktif)" },
              { value: "", label: "Semua Node (Total)" },
              { value: "SUPPLIER", label: "Supplier" },
              { value: "MANUFACTURER", label: "Manufaktur" },
              { value: "DISTRIBUTION_CENTER", label: "Gudang" },
              { value: "PORT", label: "Pelabuhan" },
              { value: "AIRPORT", label: "Bandara" },
              { value: "STATION", label: "Stasiun" },
              { value: "CUSTOMER", label: "Customer" },
            ].map((f) => (
              <button
                key={f.value}
                onClick={() => setFilterType(f.value)}
                className={`btn btn-sm ${filterType === f.value ? "btn-primary" : "btn-secondary"}`}
                style={{ backdropFilter: "blur(8px)", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}
              >
                {f.label}
              </button>
            ))}
            {(activeShipmentId || selectedNode) && (
              <button
                onClick={() => { setActiveShipmentId(null); setSelectedNode(null); setSelectedShipment(null); }}
                className="btn btn-sm btn-primary ml-2 animate-pulse"
                style={{ backdropFilter: "blur(8px)", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}
              >
                Clear Focus
              </button>
            )}
          </div>

          {/* Top Right Buttons */}
          <div className="absolute top-4 right-4 z-[1000] flex items-center gap-2">
            {/* Admin: Manage Mode Toggle */}
            {isAdmin && (
              <button
                onClick={() => { setManageMode(!manageMode); setContextMenu(null); }}
                className={`btn btn-sm flex items-center gap-2 shadow-lg transition-all`}
                style={{
                  background: manageMode ? "#f97316" : "rgba(255,255,255,0.95)",
                  color: manageMode ? "white" : "#f97316",
                  backdropFilter: "blur(8px)",
                  border: `2px solid #f97316`,
                }}
              >
                {manageMode ? <Unlock size={14} /> : <Lock size={14} />}
                {manageMode ? "Manage: ON" : "Manage"}
              </button>
            )}
            {/* AI Toggle */}
            <button
              onClick={() => setShowAIPanel(!showAIPanel)}
              className={`btn btn-sm flex items-center gap-2 shadow-lg transition-all ${showAIPanel ? "" : "animate-pulse"}`}
              style={{
                background: showAIPanel ? roleStamp.tint : "rgba(255,255,255,0.95)",
                color: showAIPanel ? "white" : roleStamp.tint,
                backdropFilter: "blur(8px)",
                border: `2px solid ${roleStamp.tint}`,
              }}
            >
              <BrainCircuit size={16} />
              {showAIPanel ? "Tutup AI" : "🧠 AI Copilot"}
            </button>
          </div>

          {/* Banner "Tarik Jalur" */}
          {drawRouteOrigin && manageMode && (
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-orange-500 text-white px-4 py-2 rounded-full shadow-lg font-medium text-sm flex items-center gap-2 animate-bounce"
            >
              Tarik jalur dari: {drawRouteOrigin.name} 👉 Klik node tujuan
              <button onClick={() => setDrawRouteOrigin(null)} className="ml-2 p-1 hover:bg-orange-600 rounded-full"><X size={14}/></button>
            </motion.div>
          )}

          {/* Legend Toggle Button */}
          <button
            onClick={() => setShowLegend(!showLegend)}
            className="absolute bottom-6 left-4 z-[1000] btn btn-sm bg-white shadow-lg border border-gray-200 text-gray-700 flex items-center gap-2"
          >
            {showLegend ? <X size={14} /> : <MapPin size={14} />}
            {showLegend ? "Tutup Legenda" : "Lihat Legenda"}
          </button>

          {/* Legend Panel */}
          <AnimatePresence>
            {showLegend && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="absolute bottom-16 left-4 z-[1000] card p-3 shadow-lg flex gap-6" style={{ background: "rgba(255, 255, 255, 0.9)", backdropFilter: "blur(4px)" }}
              >
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-secondary)" }}>Status</p>
                  <div className="space-y-1.5">
                    {Object.entries({ "On-track": "#22c55e", "At-risk": "#f59e0b", "Disrupted": "#ef4444", "Offline": "#94a3b8" }).map(([label, color]) => (
                      <div key={label} className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                        <span className="text-xs">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-secondary)" }}>Tipe Node</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                    <div className="flex items-center gap-2"><Component size={12} className="text-gray-500" /><span className="text-xs">Supplier</span></div>
                    <div className="flex items-center gap-2"><Factory size={12} className="text-gray-500" /><span className="text-xs">Manufaktur</span></div>
                    <div className="flex items-center gap-2"><Package size={12} className="text-gray-500" /><span className="text-xs">Gudang</span></div>
                    <div className="flex items-center gap-2"><Anchor size={12} className="text-gray-500" /><span className="text-xs">Pelabuhan</span></div>
                    <div className="flex items-center gap-2"><Plane size={12} className="text-gray-500" /><span className="text-xs">Bandara</span></div>
                    <div className="flex items-center gap-2"><TrainFront size={12} className="text-gray-500" /><span className="text-xs">Stasiun</span></div>
                    <div className="flex items-center gap-2"><Store size={12} className="text-gray-500" /><span className="text-xs">Customer</span></div>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-secondary)" }}>Transport</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <svg width="24" height="4"><line x1="0" y1="2" x2="24" y2="2" stroke="#64748b" strokeWidth="3" /></svg>
                      <span className="text-xs">Truk (Jalan Raya)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg width="24" height="4"><line x1="0" y1="2" x2="24" y2="2" stroke="#64748b" strokeWidth="3" strokeDasharray="8,8" /></svg>
                      <span className="text-xs">Kapal (Laut)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg width="24" height="4"><line x1="0" y1="2" x2="24" y2="2" stroke="#64748b" strokeWidth="3" strokeDasharray="1,5" strokeLinecap="round" /></svg>
                      <span className="text-xs">Pesawat (Udara)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg width="24" height="4"><line x1="0" y1="2" x2="24" y2="2" stroke="#64748b" strokeWidth="3" strokeDasharray="4,4" /></svg>
                      <span className="text-xs">Kereta (Rel)</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Selected Context Chip (bottom-right of map) */}
          {showAIPanel && (selectedNode || selectedShipment) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-6 right-4 z-[1000] card px-4 py-3 shadow-xl max-w-xs"
              style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(8px)", border: `2px solid ${roleStamp.tint}40` }}
            >
              <p className="text-[10px] font-mono uppercase tracking-wider mb-1" style={{ color: roleStamp.tint }}>
                AI Context {aiMode === "copilot" ? "🧠" : "🧪"}
              </p>
              <p className="text-sm font-semibold truncate">
                {selectedNode ? `📍 ${selectedNode.name}` : selectedShipment ? `📦 ${selectedShipment.code} — ${selectedShipment.commodity}` : ""}
              </p>
            </motion.div>
          )}

          {/* Leaflet Map */}
          <div className="w-full h-full z-0">
            {!Leaflet ? (
              <div className="w-full h-full flex items-center justify-center" style={{ background: "#f0f4ff" }}>
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
              </div>
            ) : (
              <Leaflet.MapContainer
                center={[-2.5, 118]}
                zoom={5}
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
              >
                {/* Map Click Handler for Admin */}
                {manageMode && Leaflet.useMapEvents && (
                  <MapClickHandler useMapEvents={Leaflet.useMapEvents} onMapClick={(lat: number, lng: number, containerPoint: { x: number; y: number }) => {
                    setContextMenu({ lat, lng, x: containerPoint.x, y: containerPoint.y });
                  }} />
                )}

                <Leaflet.TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />

                {(() => {
                   const filteredShipments = shipments.filter((s) => {
                     if (filterType && filterType !== "ACTIVE_ROUTES_ONLY") {
                       const oType = s.originNode?.type;
                       const dType = s.destNode?.type;
                       const oHubType = (s as any).originHub?.type;
                       const dHubType = (s as any).destHub?.type;
                       if (oType !== filterType && dType !== filterType && oHubType !== filterType && dHubType !== filterType) return false;
                     }
                     return true;
                   });

                   const hasFocus = activeShipmentId !== null || selectedShipment !== null || selectedNode !== null;
                   const focusedShipments = filteredShipments.filter(s => {
                      if (selectedShipment) return s.id === selectedShipment.id;
                      if (activeShipmentId) return s.id === activeShipmentId;
                      if (selectedNode) {
                         if (s.originNodeId === selectedNode.id || s.destNodeId === selectedNode.id) return true;
                         const oHub = (s as any).originHub;
                         const dHub = (s as any).destHub;
                         if (oHub?.id === selectedNode.id || dHub?.id === selectedNode.id) return true;
                      }
                      return false;
                   });
                   const isFocusedShipment = (id: string) => focusedShipments.some(fs => fs.id === id);

                   return (
                     <>
                       {/* Shipment route lines */}
                       {filteredShipments.filter((s) => s.status !== "DELIVERED").map((s) => {
                  const tType = (s as any).transportType;
                  const isShip = tType === "SHIP";
                  const isFlight = tType === "FLIGHT";
                  const isTrain = tType === "TRAIN";
                  const routeColor = getRouteColor(s.destNode.name);
                  const mainColor = routeColor;
                  const truckColor = routeColor;
                  const isActive = hasFocus ? isFocusedShipment(s.id) : true;
                  const isFaded = hasFocus && !isActive;
                  if (isFaded) return null;
                  const opacityVal = isFlight ? 0.8 : 0.6;
                  const weightVal = isActive ? 5 : (isFlight ? 4 : 3);
                  const eventHandlers = {
                    click: () => {
                      if (manageMode) {
                        setSelectedShipment(s);
                      } else {
                        handleShipmentClickForAI(s);
                      }
                    },
                  };

                  if (tType === "TRUCK") {
                     const positions = routeGeometries[s.id] || [[s.originNode.lat, s.originNode.lng], [s.destNode.lat, s.destNode.lng]];
                     return (
                       <Leaflet.Polyline key={s.id} positions={positions} color={mainColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />
                     );
                  }

                  const originHub = (s as any).originHub;
                  const destHub = (s as any).destHub;
                  if (!originHub || !destHub) {
                    const pos = [[s.originNode.lat, s.originNode.lng], [s.destNode.lat, s.destNode.lng]];
                    return <Leaflet.Polyline key={s.id} positions={pos as any} color={mainColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />;
                  }

                  let mainPositions: [number, number][] = [[originHub.lat, originHub.lng], [destHub.lat, destHub.lng]];
                  if (isFlight) mainPositions = getCurvePoints(originHub.lat, originHub.lng, destHub.lat, destHub.lng);

                  const firstLeg = firstLegGeometries[s.id] || [[s.originNode.lat, s.originNode.lng], [originHub.lat, originHub.lng]];
                  const lastLeg = lastLegGeometries[s.id] || [[destHub.lat, destHub.lng], [s.destNode.lat, s.destNode.lng]];

                  return (
                    <div key={s.id}>
                      <Leaflet.Polyline positions={firstLeg} color={truckColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />
                      <Leaflet.Polyline positions={mainPositions} color={mainColor} weight={weightVal} opacity={opacityVal} dashArray={isFlight ? "1, 8" : isTrain ? "6, 8" : "10, 10"} eventHandlers={eventHandlers} />
                      <Leaflet.Polyline positions={lastLeg} color={truckColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />
                    </div>
                  );
                })}

                {/* Shipment position dots */}
                {filteredShipments.filter((s) => {
                   if (!s.currentLat || !s.currentLng || s.status === "DELIVERED") return false;
                   if (hasFocus) return isFocusedShipment(s.id);
                   return true;
                }).map((s) => (
                  <Leaflet.Marker
                    key={"shp-" + s.id}
                    position={[s.currentLat!, s.currentLng!]}
                    icon={Leaflet.L.divIcon({
                      className: "custom-leaflet-shipment",
                      html: `<div style="background-color:${shipmentStatusColors[s.status] || "#94a3b8"};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 0 5px rgba(0,0,0,0.3);"></div>`,
                      iconSize: [12, 12],
                      iconAnchor: [6, 6],
                    })}
                    eventHandlers={{ click: () => handleShipmentClickForAI(s) }}
                  />
                ))}
                {/* Hazard Segments (from AI Copilot) */}
                {copilotResult?.context?.route_segments && Array.isArray(copilotResult.context.route_segments) &&
                  copilotResult.context.route_segments.map((seg: any, idx: number) => {
                    const isBadWeather = seg.weather?.severity === "HIGH" || seg.weather?.severity === "CRITICAL" || (seg.weather?.wind_speed_kmh && seg.weather.wind_speed_kmh > 30);
                    const isBadSea = seg.marine_weather?.sea_status === "ROUGH_SEA" || seg.marine_weather?.sea_status === "DANGEROUS_WAVES";
                    const isEarthquake = seg.seismic_activity?.status === "EARTHQUAKE_DETECTED";
                    const isBadAir = seg.air_quality?.visibility_status === "HAZARD_SMOG" || seg.air_quality?.visibility_status === "POOR_VISIBILITY";
                    const hasHazard = isBadWeather || isBadSea || isEarthquake || isBadAir;
                    
                    const color = isEarthquake ? "#dc2626" : isBadSea ? "#0284c7" : isBadWeather ? "#ea580c" : isBadAir ? "#9333ea" : "#22c55e";
                    const label = isEarthquake ? "Peringatan Gempa" : isBadSea ? "Gelombang Tinggi" : isBadWeather ? "Cuaca Buruk" : isBadAir ? "Polusi/Kabut Asap" : "Kondisi Aman";
                    const radius = hasHazard ? (isEarthquake ? 30 : 20) : 10;

                    return (
                      <Leaflet.CircleMarker
                        key={`hazard-${idx}`}
                        center={[seg.lat, seg.lng]}
                        radius={radius}
                        pathOptions={{ color, fillColor: color, fillOpacity: hasHazard ? 0.3 : 0.2, weight: 2 }}
                      >
                        <Leaflet.Popup>
                          <div className="p-2 min-w-[200px]">
                            <h4 className="font-bold text-sm mb-2 pb-1 border-b" style={{ color, borderColor: "var(--color-border)" }}>
                              {hasHazard ? "⚠️" : "✅"} {label} (Segmen {seg.segment_index})
                            </h4>
                            
                            <div className="mb-3 space-y-1">
                              {hasHazard ? (
                                <>
                                  {isEarthquake && <p className="text-xs text-red-700 font-medium">🌋 Gempa: {seg.seismic_activity.ui_summary}</p>}
                                  {isBadWeather && <p className="text-xs text-orange-700 font-medium">⛈️ Cuaca: {seg.weather.ui_summary}</p>}
                                  {isBadSea && <p className="text-xs text-blue-700 font-medium">🌊 Laut: {seg.marine_weather.ui_summary}</p>}
                                  {isBadAir && <p className="text-xs text-purple-700 font-medium">🌫️ Udara: {seg.air_quality.ui_summary}</p>}
                                </>
                              ) : (
                                <p className="text-xs text-green-700 font-medium">✅ Aman ({seg.weather ? seg.weather.ui_summary : seg.marine_weather?.ui_summary}) {seg.air_quality ? `| ${seg.air_quality.ui_summary}` : ''}</p>
                              )}
                            </div>

                            {/* Datasource Links */}
                            <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t" style={{ borderColor: "var(--color-border)" }}>
                              {seg.weather && (
                                <a href={seg.weather.source_url} target="_blank" rel="noreferrer" className="px-1.5 py-0.5 rounded text-[9px] font-medium border hover:bg-sky-50" style={{ background: "rgba(14,165,233,0.1)", borderColor: "rgba(14,165,233,0.2)", color: "#0284c7" }}>
                                  🌤️ Cuaca
                                </a>
                              )}
                              {seg.seismic_activity && (
                                <a href={seg.seismic_activity.source_url} target="_blank" rel="noreferrer" className="px-1.5 py-0.5 rounded text-[9px] font-medium border hover:bg-red-50" style={{ background: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.2)", color: "#dc2626" }}>
                                  🌋 Gempa
                                </a>
                              )}
                              {seg.air_quality && (
                                <a href={seg.air_quality.source_url} target="_blank" rel="noreferrer" className="px-1.5 py-0.5 rounded text-[9px] font-medium border hover:bg-purple-50" style={{ background: "rgba(147,51,234,0.1)", borderColor: "rgba(147,51,234,0.2)", color: "#9333ea" }}>
                                  🌫️ Udara
                                </a>
                              )}
                            </div>

                            <p className="text-[9px] text-gray-400 mt-2 font-mono">Lat: {seg.lat}, Lng: {seg.lng}</p>
                          </div>
                        </Leaflet.Popup>
                      </Leaflet.CircleMarker>
                    );
                })}

                {/* Node markers */}
                {filteredNodes.map((node) => {
                  const IconComp = nodeIcons[node.type] || MapPin;
                  const iconHtml = renderToString(<IconComp size={16} color="#fff" />);
                  const isSelectedForAI = showAIPanel && selectedNode?.id === node.id;
                  let isNodeActive = !hasFocus;
                  if (hasFocus) {
                     if (selectedNode && selectedNode.id === node.id) {
                        isNodeActive = true;
                     } else {
                        isNodeActive = focusedShipments.some(s => {
                           if (s.originNodeId === node.id || s.destNodeId === node.id) return true;
                           const oHub = (s as any).originHub;
                           const dHub = (s as any).destHub;
                           if (oHub?.id === node.id || dHub?.id === node.id) return true;
                           return false;
                        });
                     }
                  }
                  const opacity = isNodeActive ? 1 : 0.2;

                  return (
                    <Leaflet.Marker
                      key={node.id}
                      position={[node.lat, node.lng]}
                      icon={Leaflet.L.divIcon({
                        className: "custom-leaflet-icon",
                        html: `
                          <div style="
                            background-color: ${statusColors[node.status] || "#94a3b8"};
                            width: ${isSelectedForAI ? "36px" : "28px"};
                            height: ${isSelectedForAI ? "36px" : "28px"};
                            border-radius: 50%;
                            border: ${isSelectedForAI ? `3px solid ${roleStamp.tint}` : "2px solid white"};
                            box-shadow: ${isSelectedForAI ? `0 0 0 4px ${roleStamp.tint}55, 0 0 16px ${roleStamp.tint}44` : `0 0 0 3px ${(statusColors[node.status] || "#94a3b8")}33`};
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            opacity: ${opacity};
                            transition: all 0.3s ease;
                          ">
                            ${iconHtml}
                          </div>
                        `,
                        iconSize: [isSelectedForAI ? 36 : 28, isSelectedForAI ? 36 : 28],
                        iconAnchor: [isSelectedForAI ? 18 : 14, isSelectedForAI ? 18 : 14],
                      })}
                      eventHandlers={{ 
                        click: () => { 
                          if (manageMode) { 
                            if (drawRouteOrigin && drawRouteOrigin.id !== node.id) {
                              openShipmentForm("create", undefined, drawRouteOrigin, node);
                            } else {
                              setSelectedNode(node); 
                              setContextMenu(null); 
                            }
                          } else { 
                            handleNodeClickForAI(node); 
                          } 
                        } 
                      }}
                    >
                      <Leaflet.Popup>
                        <div className="text-center">
                          <p className="font-medium">{node.name}</p>
                          <p className="text-[10px] text-gray-500">{node.type.replace(/_/g, " ")}</p>
                          {manageMode && (
                            <div className="flex flex-col gap-1 mt-2 justify-center">
                              <div className="flex gap-1 justify-center">
                                <button onClick={(e) => { e.stopPropagation(); openNodeForm("edit", node); }} className="px-2 py-1 rounded text-[10px] font-medium bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100"><Pencil size={10} className="inline mr-0.5" />Edit Node</button>
                                <button onClick={(e) => { e.stopPropagation(); setDeleteConfirm(node); }} className="px-2 py-1 rounded text-[10px] font-medium bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"><Trash2 size={10} className="inline mr-0.5" />Hapus</button>
                              </div>
                              <button onClick={(e) => { e.stopPropagation(); setDrawRouteOrigin(node); }} className="px-2 py-1 mt-1 rounded text-[10px] font-medium bg-orange-50 text-orange-600 border border-orange-200 hover:bg-orange-100 w-full">
                                <Truck size={10} className="inline mr-0.5" />Tarik Jalur
                              </button>
                            </div>
                          )}
                        </div>
                      </Leaflet.Popup>
                    </Leaflet.Marker>
                  );
                })}
                </>
              );
            })()}
                <MapFocusController useMap={Leaflet.useMap} L={Leaflet.L} selectedNode={selectedNode} selectedShipment={selectedShipment} />
              </Leaflet.MapContainer>
            )}
          </div>

          {/* Node Detail Overlay (only when AI panel is CLOSED) */}
          {!showAIPanel && selectedNode && (
            <motion.div
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="absolute right-4 top-4 bottom-4 w-96 card p-0 overflow-hidden z-[1000] shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="font-semibold">{selectedNode.name}</h3>
                <button onClick={() => setSelectedNode(null)} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex gap-2">
                  <span className={`badge badge-${selectedNode.status === "ACTIVE" ? "low" : selectedNode.status === "AT_RISK" ? "medium" : selectedNode.status === "DISRUPTED" ? "critical" : "offline"}`}>{selectedNode.status}</span>
                  <span className="badge" style={{ background: "#f1f5f9", color: "#475569" }}>{selectedNode.type.replace(/_/g, " ")}</span>
                </div>
                {selectedNode.address && (
                  <div>
                    <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>Alamat</p>
                    <p className="text-sm">{selectedNode.address}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Kapasitas</p>
                    <p className="text-lg font-bold font-mono">{selectedNode.capacity?.toLocaleString() || "—"}</p>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Load</p>
                    <p className="text-lg font-bold font-mono">{selectedNode.currentLoad?.toLocaleString() || "—"}</p>
                  </div>
                </div>
                {selectedNode.capacity && selectedNode.currentLoad && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span style={{ color: "var(--color-text-secondary)" }}>Utilisasi</span>
                      <span className="font-mono font-semibold">{Math.round((selectedNode.currentLoad / selectedNode.capacity) * 100)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full transition-all"
                        style={{ width: `${Math.min((selectedNode.currentLoad / selectedNode.capacity) * 100, 100)}%`, background: (selectedNode.currentLoad / selectedNode.capacity) > 0.85 ? "#ef4444" : "#6366f1" }} />
                    </div>
                  </div>
                )}

                {/* Node Metrics from DB */}
                <div className="grid grid-cols-4 gap-2 border-t pt-4 border-gray-100">
                  <div className="text-center p-2">
                    <p className="text-lg font-bold font-mono">{selectedNode._count?.originShipments || 0}</p>
                    <p className="text-[9px] text-gray-500 uppercase font-bold">Outbound</p>
                  </div>
                  <div className="text-center p-2">
                    <p className="text-lg font-bold font-mono">{selectedNode._count?.destShipments || 0}</p>
                    <p className="text-[9px] text-gray-500 uppercase font-bold">Inbound</p>
                  </div>
                  <div 
                    className="text-center cursor-pointer hover:bg-gray-50 rounded-lg p-2 transition-colors border border-transparent hover:border-gray-200"
                    onClick={() => navigate(`/inventory`)}
                    title="Buka halaman Inventory"
                  >
                    <p className="text-lg font-bold font-mono text-blue-600 hover:underline">{selectedNode._count?.inventory || 0}</p>
                    <p className="text-[9px] text-gray-500 uppercase font-bold">Inventory</p>
                  </div>
                  <div 
                    className="text-center cursor-pointer hover:bg-gray-50 rounded-lg p-2 transition-colors border border-transparent hover:border-gray-200"
                    onClick={() => navigate(`/incidents`)}
                    title="Buka halaman Incidents"
                  >
                    <p className="text-lg font-bold font-mono text-red-500 hover:underline">{selectedNode._count?.incidents || 0}</p>
                    <p className="text-[9px] text-gray-500 uppercase font-bold">Incidents</p>
                  </div>
                </div>

                {/* Connected Shipments */}
                <div className="border-t pt-4 border-gray-100">
                   <h4 className="text-[10px] font-bold uppercase text-gray-500 mb-2">Connected Shipments</h4>
                   <div className="max-h-32 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                     {(() => {
                        const connShipments = shipments.filter(s => s.originNodeId === selectedNode.id || s.destNodeId === selectedNode.id);
                        if (connShipments.length === 0) return <p className="text-xs text-gray-400 italic">Tidak ada pengiriman aktif.</p>;
                        return connShipments.map(s => (
                          <div key={s.id} onClick={() => { setSelectedNode(null); setSelectedShipment(s); }} className="p-2 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer flex justify-between items-center transition-colors">
                            <div className="flex-1 min-w-0 pr-2">
                               <p className="text-xs font-mono font-bold text-gray-800 truncate">{s.code}</p>
                               <p className="text-[10px] text-gray-500 truncate">
                                 {s.originNodeId === selectedNode.id ? (
                                   <span className="text-blue-600 font-medium">To: {s.destNode.name}</span>
                                 ) : (
                                   <span className="text-green-600 font-medium">From: {s.originNode.name}</span>
                                 )}
                               </p>
                            </div>
                            <span className={`badge text-[9px] shrink-0 badge-${s.status.toLowerCase().replace("_", "-")}`}>{s.status.replace("_", " ")}</span>
                          </div>
                        ))
                     })()}
                   </div>
                </div>
                <button onClick={() => { setShowAIPanel(true); setAiMode("copilot"); }} className="btn btn-primary w-full">
                  <BrainCircuit size={16} /> Analyze with AI
                </button>
                {isAdmin && (
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => openNodeForm("edit", selectedNode)} className="btn btn-sm btn-secondary flex-1">
                      <Pencil size={14} /> Edit Node
                    </button>
                    <button onClick={() => setDeleteConfirm(selectedNode)} className="btn btn-sm flex-1" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
                      <Trash2 size={14} /> Hapus
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Shipment Detail Overlay (only when AI panel is CLOSED) */}
          {!showAIPanel && selectedShipment && (
            <motion.div
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute right-4 top-4 bottom-4 w-96 card p-0 overflow-hidden z-[1000] shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="font-semibold font-mono">{selectedShipment.code}</h3>
                <button onClick={() => setSelectedShipment(null)} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
              </div>
              <div className="p-5 space-y-4">
                <span className={`badge badge-${selectedShipment.status.toLowerCase().replace("_", "-")}`}>{selectedShipment.status.replace("_", " ")}</span>
                <div className="space-y-0 relative">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative z-10" style={{ background: "#dcfce7" }}><Factory size={14} style={{ color: "#16a34a" }} /></div>
                    <div className="pt-1">
                      <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: "var(--color-text-secondary)" }}>Origin</p>
                      <p className="text-sm font-medium">{selectedShipment.originNode.name}</p>
                    </div>
                  </div>
                  
                  {selectedShipment.originHub && (
                    <>
                      <div className="flex items-center gap-3 py-1.5">
                        <div className="w-8 flex justify-center shrink-0">
                          <div className="w-0.5 h-6 border-l-2 border-dashed border-gray-300"></div>
                        </div>
                        <div className="flex-1 px-2 py-0.5 flex items-center gap-2">
                           <Truck size={10} className="text-gray-400" />
                           <span className="text-[9px] font-mono text-gray-400">First Mile</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative z-10 bg-gray-100"><MapPin size={12} className="text-gray-600" /></div>
                        <div className="pt-1">
                          <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: "var(--color-text-secondary)" }}>Transit Hub</p>
                          <p className="text-sm font-medium">{selectedShipment.originHub.name}</p>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex items-center gap-3 py-1.5">
                    <div className="w-8 flex justify-center shrink-0">
                      <div className="w-0.5 h-8 border-l-2 border-dashed border-gray-300"></div>
                    </div>
                    <div className="flex-1 py-1 px-2 rounded bg-gray-50 border border-gray-100 flex items-center gap-2">
                       {selectedShipment.transportType === "SHIP" ? <Anchor size={12} className="text-gray-400" /> :
                        selectedShipment.transportType === "FLIGHT" ? <Plane size={12} className="text-gray-400" /> :
                        selectedShipment.transportType === "TRAIN" ? <TrainFront size={12} className="text-gray-400" /> :
                        <Truck size={12} className="text-gray-400" />}
                       <span className="text-[10px] font-mono text-gray-500">
                         {selectedShipment.originHub ? 'Main Transit: ' : 'Transit: '} Via {selectedShipment.transportType || "TRUCK"}
                       </span>
                    </div>
                  </div>

                  {selectedShipment.destHub && (
                    <>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative z-10 bg-gray-100"><MapPin size={12} className="text-gray-600" /></div>
                        <div className="pt-1">
                          <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: "var(--color-text-secondary)" }}>Transit Hub</p>
                          <p className="text-sm font-medium">{selectedShipment.destHub.name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 py-1.5">
                        <div className="w-8 flex justify-center shrink-0">
                          <div className="w-0.5 h-6 border-l-2 border-dashed border-gray-300"></div>
                        </div>
                        <div className="flex-1 px-2 py-0.5 flex items-center gap-2">
                           <Truck size={10} className="text-gray-400" />
                           <span className="text-[9px] font-mono text-gray-400">Last Mile</span>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative z-10" style={{ background: "#dbeafe" }}><Package size={14} style={{ color: "#2563eb" }} /></div>
                    <div className="pt-1">
                      <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: "var(--color-text-secondary)" }}>Destination</p>
                      <p className="text-sm font-medium">{selectedShipment.destNode.name}</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Commodity</p>
                    <p className="text-sm font-medium line-clamp-1" title={selectedShipment.commodity}>{selectedShipment.commodity}</p>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Nilai Kargo</p>
                    <p className="text-sm font-medium font-mono text-green-600">
                      {selectedShipment.cargoValue ? `Rp ${(Number(selectedShipment.cargoValue) / 1000000).toFixed(0)}jt` : 'N/A'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Berat</p>
                    <p className="text-sm font-medium font-mono">
                      {selectedShipment.weightKg ? `${selectedShipment.weightKg} kg` : 'N/A'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>ETA</p>
                    <p className="text-sm font-mono">{new Date(selectedShipment.etaOriginal).toLocaleDateString("id-ID")}</p>
                  </div>
                </div>

                {selectedShipment.carrier && (
                  <div className="p-3 rounded-lg border border-gray-100 flex items-center justify-between" style={{ background: "var(--color-page-bg)" }}>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded bg-gray-200 flex items-center justify-center">
                        <Truck size={14} className="text-gray-500" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-gray-500">Carrier</p>
                        <p className="text-sm font-semibold">{selectedShipment.carrier.name}</p>
                      </div>
                    </div>
                    {selectedShipment.carrier.onTimeRatePct && (
                      <div className="text-right">
                        <p className="text-[10px] text-gray-500">On-Time Rate</p>
                        <p className={`text-sm font-mono font-bold ${selectedShipment.carrier.onTimeRatePct >= 80 ? 'text-green-600' : 'text-orange-500'}`}>
                          {selectedShipment.carrier.onTimeRatePct}%
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <button onClick={() => { setShowAIPanel(true); setAiMode("copilot"); }} className="btn btn-primary w-full">
                  <BrainCircuit size={16} /> Analyze with AI
                </button>
                {isAdmin && (
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => openShipmentForm("edit", selectedShipment, selectedShipment.originNode, selectedShipment.destNode)} className="btn btn-sm btn-secondary flex-1">
                      <Pencil size={14} /> Edit Jalur
                    </button>
                    <button onClick={() => setDeleteShipmentConfirm(selectedShipment)} className="btn btn-sm flex-1" style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca" }}>
                      <Trash2 size={14} /> Hapus
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* ===== RIGHT: AI PANEL ===== */}
        <AnimatePresence>
          {showAIPanel && (
            <motion.div
              ref={aiPanelRef}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 480, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="h-full border-l overflow-hidden flex flex-col"
              style={{ borderColor: "var(--color-border)", background: "var(--paper)" }}
            >
              {/* Panel Header + Mode Switcher */}
              <div className="flex-shrink-0 px-4 py-3 border-b" style={{ borderColor: "var(--color-border)" }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BrainCircuit size={18} style={{ color: roleStamp.tint }} />
                    <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>NEXUS AI</span>
                  </div>
                  <button onClick={() => setShowAIPanel(false)} className="p-1 rounded hover:bg-gray-100">
                    <X size={14} />
                  </button>
                </div>
                {/* Mode Tabs */}
                <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "var(--color-border)" }}>
                  {([
                    { key: "copilot", label: "🧠 Copilot", icon: BrainCircuit, allowed: true },
                    { key: "simulator", label: "🧪 Simulator", icon: FlaskConical, allowed: canTriggerAI },
                  ] as const).filter(m => m.allowed).map((m) => (
                    <button
                      key={m.key}
                      onClick={() => { setAiMode(m.key); setCopilotResult(null); setSimResult(null); }}
                      className="flex-1 py-2 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                      style={{
                        background: aiMode === m.key ? roleStamp.tint : "transparent",
                        color: aiMode === m.key ? "white" : "var(--color-text-secondary)",
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Panel Content (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">

                {/* === COPILOT MODE === */}
                {aiMode === "copilot" && (
                  <>
                    {/* Context Display */}
                    <div className="rounded-xl p-3" style={{ background: "var(--color-page-bg)" }}>
                      <p className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Context dari Map</p>
                      {selectedNode && (
                        <div className="flex items-center gap-2">
                          <MapPin size={14} style={{ color: roleStamp.tint }} />
                          <span className="text-sm font-medium">{selectedNode.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "#f1f5f9", color: "#475569" }}>{selectedNode.type.replace(/_/g, " ")}</span>
                        </div>
                      )}
                      {selectedShipment && (
                        <div className="flex items-center gap-2">
                          <Package size={14} style={{ color: roleStamp.tint }} />
                          <span className="text-sm font-medium">{selectedShipment.code}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "#f1f5f9", color: "#475569" }}>{selectedShipment.commodity}</span>
                        </div>
                      )}
                      {!selectedNode && !selectedShipment && (
                        <p className="text-xs italic" style={{ color: "var(--color-text-muted)" }}>
                          Klik node atau shipment di peta untuk memilih context...
                        </p>
                      )}
                    </div>

                    {/* Incident Form */}
                    <form onSubmit={handleCopilotAnalyze} className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: "var(--color-text-primary)" }}>Deskripsi Insiden *</label>
                        <textarea
                          className="input text-sm"
                          placeholder="Contoh: Truk mengalami kecelakaan di Tol Cikampek KM 42..."
                          value={copilotDesc}
                          onChange={(e) => setCopilotDesc(e.target.value)}
                          required
                          rows={3}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={copilotLoading || !copilotDesc.trim()}
                        className="btn w-full"
                        style={{ background: roleStamp.tint, color: "white" }}
                      >
                        {copilotLoading ? (
                          <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Analyzing...</span>
                        ) : (
                          <><Sparkles size={16} /> Analyze with AI</>
                        )}
                      </button>
                    </form>

                    {copilotError && (
                      <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-700">
                        <div className="flex items-center gap-2 mb-2">
                          <AlertTriangle size={16} className="text-red-600" />
                          <h4 className="font-bold text-sm">AI Analysis Failed</h4>
                        </div>
                        <p className="text-xs break-words">{copilotError}</p>
                      </div>
                    )}

                    {/* Live Progress Logs (SSE Streaming) */}
                    {copilotLoading && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-xl" style={{ background: "var(--color-page-bg)" }}>
                        <div className="flex items-center gap-3 mb-4">
                          <div className="relative w-8 h-8">
                            <div className="w-8 h-8 rounded-full border-2 border-primary-100 animate-spin" style={{ borderTopColor: roleStamp.tint }} />
                            <BrainCircuit size={14} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ color: roleStamp.tint }} />
                          </div>
                          <h4 className="font-semibold text-sm">AI sedang bekerja...</h4>
                        </div>
                        
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2" style={{ scrollbarWidth: "thin" }}>
                          {copilotProgressLogs.length === 0 && (
                            <p className="text-xs text-gray-500 italic">Menghubungkan ke server AI...</p>
                          )}
                          {copilotProgressLogs.map((log, i) => (
                            <motion.div 
                              key={i} 
                              initial={{ opacity: 0, y: 5 }} 
                              animate={{ opacity: 1, y: 0 }} 
                              className="flex items-start gap-2 bg-white p-2.5 rounded-lg border border-gray-100 shadow-sm"
                            >
                              <div className="text-[10px] font-mono font-bold mt-0.5 whitespace-nowrap" style={{ color: roleStamp.tint }}>
                                {log.agent}
                              </div>
                              <div className="text-xs text-gray-700 leading-relaxed">
                                {log.message}
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {/* Copilot Results */}
                    {copilotResult && (
                      <div className="space-y-4">
                        {/* Risk Card */}
                        <div className="rounded-xl overflow-hidden">
                          <div className="px-4 py-3 flex items-center justify-between"
                            style={{
                              background: riskColors[(copilotResult.riskAssessment.severity as string) || "MEDIUM"]?.bg,
                              borderBottom: `1px solid ${riskColors[(copilotResult.riskAssessment.severity as string) || "MEDIUM"]?.border}`,
                            }}>
                            <div className="flex items-center gap-2">
                              <AlertTriangle size={16} style={{ color: riskColors[(copilotResult.riskAssessment.severity as string) || "MEDIUM"]?.text }} />
                              <div>
                                <h4 className="font-bold text-sm" style={{ color: riskColors[(copilotResult.riskAssessment.severity as string) || "MEDIUM"]?.text }}>
                                  Risk: {(copilotResult.riskAssessment.severity as string) || "MEDIUM"}
                                </h4>
                                <p className="text-[10px] opacity-80">Confidence: {(copilotResult.riskAssessment.confidence as number) || 0}%</p>
                              </div>
                            </div>
                            <button onClick={() => handleSpeak(copilotResult.narrativeText)} className="btn btn-sm" style={{ background: speaking ? "var(--color-danger)" : "white", color: speaking ? "white" : "var(--color-text-primary)", border: `1px solid ${speaking ? "var(--color-danger)" : "var(--color-border)"}` }}>
                              {speaking ? <VolumeX size={12} /> : <Volume2 size={12} />}
                            </button>
                          </div>

                          <div className="p-4 space-y-3" style={{ background: "white" }}>
                            {/* KPIs */}
                            <div className="grid grid-cols-3 gap-2">
                              <div className="p-2 rounded-lg text-center" style={{ background: "var(--color-page-bg)" }}>
                                <Clock size={14} className="mx-auto mb-1" style={{ color: "var(--color-warning)" }} />
                                <p className="text-[10px]" style={{ color: "var(--color-text-secondary)" }}>Delay</p>
                                <p className="font-bold font-mono text-sm">{(copilotResult.riskAssessment.estimated_delay_days as number) || 0}d</p>
                              </div>
                              <div className="p-2 rounded-lg text-center" style={{ background: "var(--color-page-bg)" }}>
                                <DollarSign size={14} className="mx-auto mb-1" style={{ color: "var(--color-danger)" }} />
                                <p className="text-[10px]" style={{ color: "var(--color-text-secondary)" }}>Exposure</p>
                                <p className="font-bold font-mono text-sm">{formatRupiah((copilotResult.riskAssessment.financial_exposure as number) || 0)}</p>
                              </div>
                              <div className="p-2 rounded-lg text-center" style={{ background: "var(--color-page-bg)" }}>
                                <TrendingUp size={14} className="mx-auto mb-1" style={{ color: "var(--color-primary-500)" }} />
                                <p className="text-[10px]" style={{ color: "var(--color-text-secondary)" }}>Conf.</p>
                                <p className="font-bold font-mono text-sm">{(copilotResult.riskAssessment.confidence as number) || 0}%</p>
                              </div>
                            </div>
                            {/* Reasoning */}
                            <div className="p-3 rounded-lg text-xs leading-relaxed" style={{ background: "var(--color-page-bg)" }}>
                              {(copilotResult.riskAssessment.reasoning as string) || "—"}
                            </div>
                          </div>
                        </div>

                        {/* Hazard Segments UI */}
                        {copilotResult.context.route_segments && Array.isArray(copilotResult.context.route_segments) && copilotResult.context.route_segments.length > 0 && (
                          <div className="rounded-xl p-4" style={{ background: "white" }}>
                            <h4 className="font-semibold text-xs mb-3 flex items-center gap-1.5"><MapPin size={14} style={{ color: roleStamp.tint }}/> Segmen Jalur Pengiriman</h4>
                            <div className="space-y-2">
                              {copilotResult.context.route_segments.map((seg: any, idx: number) => {
                                const isBadWeather = seg.weather?.severity === "HIGH" || seg.weather?.severity === "CRITICAL" || (seg.weather?.wind_speed_kmh && seg.weather.wind_speed_kmh > 30);
                                const isBadSea = seg.marine_weather?.sea_status === "ROUGH_SEA" || seg.marine_weather?.sea_status === "DANGEROUS_WAVES";
                                const isEarthquake = seg.seismic_activity?.status === "EARTHQUAKE_DETECTED";
                                const isBadAir = seg.air_quality?.visibility_status === "HAZARD_SMOG" || seg.air_quality?.visibility_status === "POOR_VISIBILITY";
                                const hasHazard = isBadWeather || isBadSea || isEarthquake || isBadAir;
                                
                                return (
                                  <div key={idx} className={`flex items-start gap-2 p-2 rounded-lg border ${hasHazard ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
                                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${hasHazard ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{seg.segment_index}</span>
                                    <div>
                                      {hasHazard ? (
                                        <>
                                          {isEarthquake && <p className="text-xs text-red-700 font-medium">🌋 Gempa: {seg.seismic_activity.ui_summary}</p>}
                                          {isBadWeather && <p className="text-xs text-orange-700 font-medium">⛈️ Cuaca: {seg.weather.ui_summary}</p>}
                                          {isBadSea && <p className="text-xs text-blue-700 font-medium">🌊 Laut: {seg.marine_weather.ui_summary}</p>}
                                          {isBadAir && <p className="text-xs text-purple-700 font-medium">🌫️ Udara: {seg.air_quality.ui_summary}</p>}
                                        </>
                                      ) : (
                                        <p className="text-xs text-green-700 font-medium">✅ Aman ({seg.weather ? seg.weather.ui_summary : seg.marine_weather?.ui_summary}) {seg.air_quality ? `| ${seg.air_quality.ui_summary}` : ''}</p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Data Sources */}
                        <div className="rounded-xl p-4" style={{ background: "white" }}>
                          <h4 className="font-semibold text-xs mb-2 flex items-center gap-1.5"><Database size={14} style={{ color: roleStamp.tint }} /> Data Sources</h4>
                          <div className="flex flex-wrap gap-1.5">
                            <span className="px-2 py-1 rounded text-[10px] font-medium border" style={{ background: "var(--color-page-bg)", borderColor: "var(--color-border)" }}><Database size={10} className="inline mr-1" />PostgreSQL</span>
                            
                            {/* Segments sources */}
                            {copilotResult.context.route_segments && Array.isArray(copilotResult.context.route_segments) && copilotResult.context.route_segments.map((seg: any, idx: number) => (
                              <Fragment key={`src-${idx}`}>
                                {seg.weather && (
                                  <a href={seg.weather.source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-sky-50 transition-colors" style={{ background: "rgba(14,165,233,0.1)", borderColor: "rgba(14,165,233,0.2)", color: "#0284c7" }}>
                                    <ExternalLink size={10} className="inline mr-1" />🌤️ Cuaca (Seg. {seg.segment_index})
                                  </a>
                                )}
                                {seg.seismic_activity && (
                                  <a href={seg.seismic_activity.source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-red-50 transition-colors" style={{ background: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.2)", color: "#dc2626" }}>
                                    <ExternalLink size={10} className="inline mr-1" />🌋 Gempa (Seg. {seg.segment_index})
                                  </a>
                                )}
                                {seg.marine_weather && (
                                  <a href={seg.marine_weather.source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-sky-50 transition-colors" style={{ background: "rgba(56,189,248,0.1)", borderColor: "rgba(56,189,248,0.2)", color: "#0369a1" }}>
                                    <ExternalLink size={10} className="inline mr-1" />🌊 Laut (Seg. {seg.segment_index})
                                  </a>
                                )}
                                {seg.air_quality && (
                                  <a href={seg.air_quality.source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-purple-50 transition-colors" style={{ background: "rgba(147,51,234,0.1)", borderColor: "rgba(147,51,234,0.2)", color: "#9333ea" }}>
                                    <ExternalLink size={10} className="inline mr-1" />🌫️ Udara (Seg. {seg.segment_index})
                                  </a>
                                )}
                              </Fragment>
                            ))}
                            
                            {/* Destination/Global sources */}
                            {(!copilotResult.context.route_segments || (copilotResult.context.route_segments as any[]).length === 0) && copilotResult.context.weather && (
                              <a href={(copilotResult.context.weather as any).source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-sky-50 transition-colors" style={{ background: "rgba(14,165,233,0.1)", borderColor: "rgba(14,165,233,0.2)", color: "#0284c7" }}>
                                <ExternalLink size={10} className="inline mr-1" />🌤️ Weather
                              </a>
                            )}
                            {(!copilotResult.context.route_segments || (copilotResult.context.route_segments as any[]).length === 0) && copilotResult.context.seismic_activity && (
                              <a href={(copilotResult.context.seismic_activity as any).source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-red-50 transition-colors" style={{ background: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.2)", color: "#dc2626" }}>
                                <ExternalLink size={10} className="inline mr-1" />🌋 Seismic
                              </a>
                            )}
                            
                            {copilotResult.context.road_routing && (
                              <a href={(copilotResult.context.road_routing as any).source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-rose-50 transition-colors" style={{ background: "rgba(244,63,94,0.1)", borderColor: "rgba(244,63,94,0.2)", color: "#e11d48" }}>
                                <ExternalLink size={10} className="inline mr-1" />🚦 TomTom
                              </a>
                            )}
                            {copilotResult.context.regional_crisis && (
                              <a href={(copilotResult.context.regional_crisis as any).source_url} target="_blank" rel="noreferrer" className="px-2 py-1 rounded text-[10px] font-medium border hover:bg-orange-50 transition-colors" style={{ background: "rgba(249,115,22,0.1)", borderColor: "rgba(249,115,22,0.2)", color: "#ea580c" }}>
                                <ExternalLink size={10} className="inline mr-1" />📰 Bencana
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Tool Execution Log */}
                        {copilotResult.options?.[0]?.tool_executions && (copilotResult.options[0] as any).tool_executions.length > 0 && (
                          <div className="rounded-xl p-4" style={{ background: "white" }}>
                            <h4 className="font-semibold text-xs mb-3 flex items-center gap-1.5"><Wrench size={14} style={{ color: roleStamp.tint }}/> Aksi yang Dijalankan AI</h4>
                            <div className="space-y-1.5">
                              {((copilotResult.options[0] as any).tool_executions as Array<{tool: string; summary: string; success: boolean}>).map((exec, idx) => (
                                <div key={idx} className={`flex items-start gap-2 p-2 rounded-lg border ${exec.success ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                                  <span className={`mt-0.5 flex-shrink-0 ${exec.success ? 'text-green-600' : 'text-red-600'}`}>
                                    {exec.success ? <CheckCircle2 size={12}/> : <XCircle size={12}/>}
                                  </span>
                                  <div>
                                    <p className="text-[10px] font-mono font-bold" style={{ color: roleStamp.tint }}>{exec.tool}</p>
                                    <p className="text-xs text-gray-700">{exec.summary}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Decision Options */}
                        <div>
                          <h4 className="font-semibold text-xs mb-2 flex items-center gap-1.5"><Shield size={14} style={{ color: roleStamp.tint }} /> Opsi Keputusan</h4>
                          {accepted && (
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg mb-2" style={{ background: "var(--color-success-light)", border: "1px solid #bbf7d0" }}>
                              <CheckCircle2 size={14} style={{ color: "var(--color-success)" }} />
                              <p className="text-xs font-medium" style={{ color: "#15803d" }}>Keputusan diterima!</p>
                            </div>
                          )}
                          <div className="space-y-2">
                            {copilotResult.options.map((option, i) => {
                              const isExpanded = expandedOption === option.id;
                              const riskStyle = riskColors[option.risk_level] || riskColors.MEDIUM;
                              return (
                                <div key={option.id} className={`rounded-xl overflow-hidden border ${i === 0 ? "ring-1" : ""}`}
                                  style={i === 0 ? { borderColor: roleStamp.tint, boxShadow: `0 0 0 1px ${roleStamp.tintSoft}` } : { borderColor: "var(--color-border)" }}>
                                  <div className="px-3 py-2.5 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                                    onClick={() => setExpandedOption(isExpanded ? null : option.id)}>
                                    <div className="flex items-center gap-2">
                                      <div className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm"
                                        style={{ background: i === 0 ? roleStamp.tint : "var(--color-page-bg)", color: i === 0 ? "white" : "var(--color-text-primary)" }}>{option.id}</div>
                                      <div>
                                        <div className="flex items-center gap-1.5">
                                          <h5 className="font-semibold text-xs">{option.title}</h5>
                                          {i === 0 && <span className="text-[8px] px-1 py-0.5 rounded-full font-bold" style={{ background: roleStamp.tintSoft, color: roleStamp.tint }}>REC</span>}
                                        </div>
                                        <p className="text-[11px]" style={{ color: "var(--color-text-secondary)" }}>{option.description}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: riskStyle.bg, color: riskStyle.text }}>{option.risk_level}</span>
                                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                    </div>
                                  </div>
                                  <AnimatePresence>
                                    {isExpanded && (
                                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                        <div className="px-3 pb-3 border-t" style={{ borderColor: "var(--color-border)" }}>
                                          <div className="grid grid-cols-2 gap-2 mt-2 mb-2">
                                            <div className="p-2 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                              <p className="text-[10px]" style={{ color: "var(--color-text-secondary)" }}>Biaya</p>
                                              <p className="font-bold font-mono text-xs">{formatRupiah(option.additional_cost)}</p>
                                            </div>
                                            <div className="p-2 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                              <p className="text-[10px]" style={{ color: "var(--color-text-secondary)" }}>Delay Reduction</p>
                                              <p className="font-bold text-xs">{option.delay_reduction}</p>
                                            </div>
                                          </div>
                                          {!accepted && canTriggerAI && (
                                            <div className="flex gap-2">
                                              <button onClick={() => handleAccept(option)} disabled={accepting !== null} className="btn btn-sm flex-1" style={{ background: "#22c55e", color: "white" }}>
                                                {accepting === option.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />} Terima
                                              </button>
                                              <button className="btn btn-sm btn-secondary"><XCircle size={12} /></button>
                                            </div>
                                          )}
                                          {!accepted && !canTriggerAI && (
                                            <div className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200 mt-2 text-center font-medium">
                                                Menunggu persetujuan Ops Manager.
                                            </div>
                                          )}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Narrative */}
                        {copilotResult.narrativeText && (
                          <div className="rounded-xl p-3" style={{ background: "var(--color-page-bg)" }}>
                            <div className="flex items-center gap-2 mb-2">
                              <Volume2 size={14} style={{ color: roleStamp.tint }} />
                              <h4 className="font-semibold text-xs">Voice Narrative</h4>
                            </div>
                            <p className="text-[11px] italic leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>"{copilotResult.narrativeText}"</p>
                            <button onClick={() => handleSpeak(copilotResult.narrativeText)} className="btn btn-sm mt-2" style={{ background: roleStamp.tint, color: "white" }}>
                              {speaking ? <VolumeX size={12} /> : <Volume2 size={12} />} {speaking ? "Stop" : "Dengarkan"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* === SIMULATOR MODE === */}
                {aiMode === "simulator" && (
                  <>
                    {/* Context */}
                    <div className="rounded-xl p-3" style={{ background: "var(--color-page-bg)" }}>
                      <p className="text-[10px] font-mono uppercase tracking-wider mb-2" style={{ color: "var(--color-text-muted)" }}>Node Target (klik di peta)</p>
                      {selectedNode ? (
                        <div className="flex items-center gap-2">
                          <MapPin size={14} style={{ color: roleStamp.tint }} />
                          <span className="text-sm font-medium">{selectedNode.name}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            selectedNode.status === "ACTIVE" ? "text-green-600" : selectedNode.status === "AT_RISK" ? "text-yellow-600" : "text-red-600"
                          }`} style={{ background: "#f1f5f9" }}>{selectedNode.status}</span>
                        </div>
                      ) : (
                        <p className="text-xs italic" style={{ color: "var(--color-text-muted)" }}>Klik node di peta untuk memilih target simulasi...</p>
                      )}
                    </div>

                    {/* Failure Type */}
                    <div>
                      <label className="block text-xs font-medium mb-2">Tipe Kegagalan *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {failureTypes.map((ft) => (
                          <div
                            key={ft.value}
                            onClick={() => setSimFailure(ft.value)}
                            className={`p-2.5 rounded-xl border-2 cursor-pointer transition-all text-center ${
                              simFailure === ft.value ? "border-primary-500" : "border-transparent bg-gray-50 hover:bg-gray-100"
                            }`}
                            style={simFailure === ft.value ? { borderColor: roleStamp.tint, background: roleStamp.tintSoft } : {}}
                          >
                            <p className="font-medium text-xs">{ft.label}</p>
                            <p className="text-[10px] mt-0.5" style={{ color: "var(--color-text-muted)" }}>{ft.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Duration */}
                    <div>
                      <label className="block text-xs font-medium mb-2">Durasi Gangguan</label>
                      <div className="flex flex-wrap gap-1.5">
                        {durations.map((d) => (
                          <button
                            key={d.value}
                            type="button"
                            onClick={() => setSimDuration(d.value)}
                            className={`btn btn-sm ${simDuration === d.value ? "btn-primary" : "btn-secondary"}`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Run Button */}
                    <button
                      onClick={handleRunSimulation as any}
                      disabled={simLoading || !selectedNode || !simFailure}
                      className="btn w-full mb-2"
                      style={{ background: "#8b5cf6", color: "white" }}
                    >
                      {simLoading ? (
                        <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Simulating...</span>
                      ) : (
                        <><Play size={16} /> Jalankan Simulasi</>
                      )}
                    </button>

                    {simError && (
                      <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 mb-2">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertTriangle size={16} className="text-red-600" />
                          <h4 className="font-bold text-sm">Simulation Failed</h4>
                        </div>
                        <p className="text-xs break-words">{simError}</p>
                      </div>
                    )}

                    {/* Loading */}
                    {simLoading && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-xl text-center" style={{ background: "var(--color-page-bg)" }}>
                        <div className="relative mx-auto w-12 h-12 mb-3">
                          <div className="w-12 h-12 rounded-full border-4 border-purple-100 animate-spin" style={{ borderTopColor: "#8b5cf6" }} />
                          <FlaskConical size={18} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ color: "#8b5cf6" }} />
                        </div>
                        <div className="space-y-1 text-[11px]" style={{ color: "var(--color-text-muted)" }}>
                          {["Mengidentifikasi shipments...", "Menghitung downstream cascade...", "Mengestimasi financial exposure...", "Membuat mitigation plan..."].map((step, i) => (
                            <motion.p key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.6 }}>{step}</motion.p>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {/* Simulation Results */}
                    {simResult && (
                      <div className="space-y-3">
                        <div className="rounded-xl overflow-hidden">
                          <div className="px-4 py-3" style={{ background: "linear-gradient(135deg, #8b5cf6, #6d28d9)" }}>
                            <h4 className="text-white font-bold text-sm">Hasil Simulasi</h4>
                            <p className="text-white/70 text-[11px] mt-0.5">
                              {failureTypes.find(f => f.value === simFailure)?.label} di {selectedNode?.name} ({simDuration})
                            </p>
                          </div>
                          <div className="p-4 space-y-3" style={{ background: "white" }}>
                            <div className="grid grid-cols-2 gap-2">
                              {[
                                { icon: Truck, label: "Shipments", value: simResult.affected_shipments, color: "#ef4444", bg: "#fee2e2" },
                                { icon: MapPin, label: "Downstream", value: simResult.affected_downstream_nodes.length, color: "#f59e0b", bg: "#fef3c7" },
                                { icon: DollarSign, label: "Exposure", value: formatRupiah(simResult.total_financial_exposure), color: "#dc2626", bg: "#fee2e2" },
                                { icon: Clock, label: "Recovery", value: `${simResult.estimated_recovery_days}d`, color: "#6366f1", bg: "#eef2ff" },
                              ].map((kpi) => (
                                <div key={kpi.label} className="p-2.5 rounded-xl text-center" style={{ background: kpi.bg }}>
                                  <kpi.icon size={18} className="mx-auto mb-1" style={{ color: kpi.color }} />
                                  <p className="text-[10px] font-medium" style={{ color: kpi.color }}>{kpi.label}</p>
                                  <p className="text-sm font-bold font-mono mt-0.5">{kpi.value}</p>
                                </div>
                              ))}
                            </div>

                            {/* Downstream Nodes */}
                            <div>
                              <h5 className="font-semibold text-xs mb-1.5 flex items-center gap-1"><Zap size={12} style={{ color: "#f59e0b" }} /> Downstream</h5>
                              <div className="flex flex-wrap gap-1">
                                {simResult.affected_downstream_nodes.map((node) => (
                                  <span key={node} className="px-2 py-1 rounded text-[10px] font-medium" style={{ background: "#fef3c7", color: "#92400e" }}>📍 {node}</span>
                                ))}
                              </div>
                            </div>

                            {/* Mitigation Plan */}
                            <div>
                              <h5 className="font-semibold text-xs mb-1.5 flex items-center gap-1"><Shield size={12} style={{ color: "#22c55e" }} /> Mitigasi</h5>
                              <div className="space-y-1.5">
                                {simResult.mitigation_plan.map((step, i) => (
                                  <div key={i} className="flex items-start gap-2 p-2 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: "#dcfce7", color: "#16a34a" }}>{i + 1}</span>
                                    <p className="text-[11px] leading-relaxed">{step}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ===== ADMIN: Context Menu (click on map empty area) ===== */}
      {contextMenu && manageMode && (
        <div
          className="absolute z-[9000]"
          style={{ left: contextMenu.x + 60, top: contextMenu.y + 100 }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden min-w-[200px]"
          >
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
              <p className="text-[10px] font-mono text-gray-500">
                📍 {contextMenu.lat.toFixed(5)}, {contextMenu.lng.toFixed(5)}
              </p>
            </div>
            <button
              onClick={() => openNodeForm("create", undefined, contextMenu.lat, contextMenu.lng)}
              className="w-full px-4 py-3 text-left text-sm font-medium hover:bg-blue-50 flex items-center gap-2 transition-colors"
            >
              <Plus size={16} className="text-blue-600" /> Tambah Node di Sini
            </button>
            <button
              onClick={() => setContextMenu(null)}
              className="w-full px-4 py-2 text-left text-xs text-gray-500 hover:bg-gray-50 border-t border-gray-100"
            >
              Batal
            </button>
          </motion.div>
          {/* Click outside to close */}
          <div className="fixed inset-0 -z-10" onClick={() => setContextMenu(null)} />
        </div>
      )}

      {/* ===== ADMIN: Node Form Modal ===== */}
      <AnimatePresence>
        {nodeFormModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4"
            onClick={() => setNodeFormModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between" style={{ background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" }}>
                <div className="flex items-center gap-2 text-white">
                  {nodeFormModal.mode === "create" ? <Plus size={18} /> : <Pencil size={18} />}
                  <h2 className="font-bold">{nodeFormModal.mode === "create" ? "Tambah Node Baru" : `Edit: ${nodeFormModal.node?.name}`}</h2>
                </div>
                <button onClick={() => setNodeFormModal(null)} className="text-white/80 hover:text-white"><X size={18} /></button>
              </div>

              {/* Form */}
              <div className="p-6 space-y-4">
                {nodeFormError && (
                  <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs flex items-center gap-2">
                    <AlertTriangle size={14} /> {nodeFormError}
                  </div>
                )}

                {/* Name */}
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Node *</label>
                  <input
                    type="text"
                    value={nodeFormData.name}
                    onChange={(e) => setNodeFormData({ ...nodeFormData, name: e.target.value })}
                    placeholder="e.g. Gudang Surabaya Utara"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>

                {/* Type */}
                <div>
                  <label className="block text-xs font-semibold mb-1">Tipe Node *</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {NODE_TYPES.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setNodeFormData({ ...nodeFormData, type: t.value })}
                        className={`p-2 rounded-lg border-2 text-center transition-all ${nodeFormData.type === t.value ? "border-orange-500 bg-orange-50" : "border-gray-100 hover:border-gray-200"}`}
                      >
                        <span className="text-lg">{t.icon}</span>
                        <p className="text-[9px] font-medium mt-0.5">{t.label}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Coordinates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Latitude *</label>
                    <input
                      type="number"
                      step="any"
                      value={nodeFormData.lat}
                      onChange={(e) => setNodeFormData({ ...nodeFormData, lat: e.target.value })}
                      placeholder="-6.200000"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Longitude *</label>
                    <input
                      type="number"
                      step="any"
                      value={nodeFormData.lng}
                      onChange={(e) => setNodeFormData({ ...nodeFormData, lng: e.target.value })}
                      placeholder="106.816666"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                    />
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-xs font-semibold mb-1">Alamat</label>
                  <input
                    type="text"
                    value={nodeFormData.address}
                    onChange={(e) => setNodeFormData({ ...nodeFormData, address: e.target.value })}
                    placeholder="Jl. Raya Industri No. 1"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>

                {/* Capacity & Status */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Kapasitas</label>
                    <input
                      type="number"
                      value={nodeFormData.capacity}
                      onChange={(e) => setNodeFormData({ ...nodeFormData, capacity: e.target.value })}
                      placeholder="1000"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Status</label>
                    <div className="flex gap-1">
                      {NODE_STATUSES.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => setNodeFormData({ ...nodeFormData, status: s.value })}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-bold border-2 transition-all ${nodeFormData.status === s.value ? "" : "opacity-50"}`}
                          style={{
                            borderColor: nodeFormData.status === s.value ? s.color : "transparent",
                            background: nodeFormData.status === s.value ? `${s.color}15` : "#f9fafb",
                            color: s.color,
                          }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                <button onClick={() => setNodeFormModal(null)} className="btn btn-secondary flex-1">Batal</button>
                <button
                  onClick={handleNodeFormSubmit}
                  disabled={nodeFormLoading}
                  className="btn flex-1"
                  style={{ background: "#f97316", color: "white" }}
                >
                  {nodeFormLoading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {nodeFormModal.mode === "create" ? " Tambah Node" : " Simpan Perubahan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== ADMIN: Delete Confirmation Dialog ===== */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4"
            onClick={() => { setDeleteConfirm(null); setDeleteError(null); }}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center"
            >
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={28} className="text-red-500" />
              </div>
              <h3 className="font-bold text-lg mb-1">Hapus Node?</h3>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-semibold">{deleteConfirm.name}</span>
              </p>
              <p className="text-xs text-gray-500 mb-4">
                {deleteConfirm.type.replace(/_/g, " ")} • ({deleteConfirm.lat.toFixed(4)}, {deleteConfirm.lng.toFixed(4)})
              </p>

              {deleteError && (
                <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs mb-4 text-left">
                  <AlertTriangle size={12} className="inline mr-1" />{deleteError}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => { setDeleteConfirm(null); setDeleteError(null); }} className="btn btn-secondary flex-1">Batal</button>
                <button
                  onClick={handleDeleteNode}
                  disabled={deleteLoading}
                  className="btn flex-1"
                  style={{ background: "#dc2626", color: "white" }}
                >
                  {deleteLoading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {" "}Hapus
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== ADMIN: Shipment Form Modal ===== */}
      <AnimatePresence>
        {shipmentFormModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => { setShipmentFormModal(null); setDrawRouteOrigin(null); setShipmentFormError(null); }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "#fef3c7" }}>
                    <Truck size={20} style={{ color: "#d97706" }} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">
                      {shipmentFormModal.mode === "create" ? "Buat Jalur Baru" : "Edit Jalur Pengiriman"}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {shipmentFormModal.originNode?.name} → {shipmentFormModal.destNode?.name}
                    </p>
                  </div>
                </div>
                <button onClick={() => { setShipmentFormModal(null); setDrawRouteOrigin(null); }} className="p-2 rounded-full hover:bg-gray-100"><X size={20}/></button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-4">
                {/* Visual Preview */}
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 mb-2">
                  <div className="flex items-center justify-between">
                    <div className="text-center flex-1">
                      <div className="w-8 h-8 mx-auto rounded-lg flex items-center justify-center mb-1" style={{ background: "#dcfce7" }}>
                        <Factory size={14} style={{ color: "#16a34a" }} />
                      </div>
                      <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: "var(--color-text-secondary)" }}>Origin</p>
                      <p className="text-xs font-medium line-clamp-1" title={shipmentFormModal.originNode?.name}>{shipmentFormModal.originNode?.name}</p>
                    </div>
                    
                    <div className="flex-[1.5] flex flex-col items-center justify-center px-2">
                      <div className="w-full relative">
                        <div className="w-full border-t-2 border-dashed border-gray-300"></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gray-50 px-2 py-1 rounded-full border border-gray-200">
                          {shipmentFormData.transportType === "SHIP" ? <Anchor size={14} className="text-gray-500" /> :
                           shipmentFormData.transportType === "FLIGHT" ? <Plane size={14} className="text-gray-500" /> :
                           shipmentFormData.transportType === "TRAIN" ? <TrainFront size={14} className="text-gray-500" /> :
                           <Truck size={14} className="text-gray-500" />}
                        </div>
                      </div>
                      <p className="text-[10px] font-mono text-gray-500 mt-4">Via {shipmentFormData.transportType}</p>
                    </div>

                    <div className="text-center flex-1">
                      <div className="w-8 h-8 mx-auto rounded-lg flex items-center justify-center mb-1" style={{ background: "#dbeafe" }}>
                        <Package size={14} style={{ color: "#2563eb" }} />
                      </div>
                      <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: "var(--color-text-secondary)" }}>Destination</p>
                      <p className="text-xs font-medium line-clamp-1" title={shipmentFormModal.destNode?.name}>{shipmentFormModal.destNode?.name}</p>
                    </div>
                  </div>
                </div>

                {shipmentFormError && (
                  <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm flex gap-2 items-start">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <p>{shipmentFormError}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Kode Pengiriman *</label>
                    <input
                      type="text"
                      value={shipmentFormData.code}
                      onChange={(e) => setShipmentFormData({ ...shipmentFormData, code: e.target.value })}
                      placeholder="SHP-1234"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 font-mono"
                      readOnly={shipmentFormModal.mode === "edit"}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Tipe Transportasi *</label>
                    <select
                      value={shipmentFormData.transportType}
                      onChange={(e) => setShipmentFormData({ ...shipmentFormData, transportType: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    >
                      <option value="TRUCK">TRUCK (Darat)</option>
                      <option value="SHIP">SHIP (Laut)</option>
                      <option value="FLIGHT">FLIGHT (Udara)</option>
                      <option value="TRAIN">TRAIN (Rel)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Carrier (Perusahaan Pengirim) *</label>
                  <select
                    value={shipmentFormData.carrierId}
                    onChange={(e) => setShipmentFormData({ ...shipmentFormData, carrierId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  >
                    <option value="" disabled>Pilih Carrier...</option>
                    {carriers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Komoditas *</label>
                  <input
                    type="text"
                    value={shipmentFormData.commodity}
                    onChange={(e) => setShipmentFormData({ ...shipmentFormData, commodity: e.target.value })}
                    placeholder="Contoh: Elektronik Konsumer"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Nilai Kargo (Rp) *</label>
                    <input
                      type="number"
                      value={shipmentFormData.cargoValue}
                      onChange={(e) => setShipmentFormData({ ...shipmentFormData, cargoValue: e.target.value })}
                      placeholder="1000000"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Berat (Kg)</label>
                    <input
                      type="number"
                      value={shipmentFormData.weightKg}
                      onChange={(e) => setShipmentFormData({ ...shipmentFormData, weightKg: e.target.value })}
                      placeholder="1000"
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">ETA (Estimasi Kedatangan) *</label>
                    <input
                      type="datetime-local"
                      value={shipmentFormData.etaOriginal}
                      onChange={(e) => setShipmentFormData({ ...shipmentFormData, etaOriginal: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                    />
                  </div>
                  {shipmentFormModal.mode === "edit" && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">Status</label>
                      <select
                        value={shipmentFormData.status}
                        onChange={(e) => setShipmentFormData({ ...shipmentFormData, status: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                      >
                        <option value="ON_TRACK">ON TRACK</option>
                        <option value="AT_RISK">AT RISK</option>
                        <option value="DELAYED">DELAYED</option>
                        <option value="DISRUPTED">DISRUPTED</option>
                        <option value="DELIVERED">DELIVERED</option>
                      </select>
                    </div>
                  )}
                </div>

                {shipmentFormModal.mode === "edit" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Posisi Saat Ini (Latitude)</label>
                      <input
                        type="number"
                        step="any"
                        value={shipmentFormData.currentLat}
                        onChange={(e) => setShipmentFormData({ ...shipmentFormData, currentLat: e.target.value })}
                        placeholder="-6.2000"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Posisi Saat Ini (Longitude)</label>
                      <input
                        type="number"
                        step="any"
                        value={shipmentFormData.currentLng}
                        onChange={(e) => setShipmentFormData({ ...shipmentFormData, currentLng: e.target.value })}
                        placeholder="106.8166"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-300"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                <button onClick={() => { setShipmentFormModal(null); setDrawRouteOrigin(null); }} className="btn btn-secondary flex-1">Batal</button>
                <button
                  onClick={handleShipmentFormSubmit}
                  disabled={shipmentFormLoading}
                  className="btn flex-1"
                  style={{ background: "#f97316", color: "white" }}
                >
                  {shipmentFormLoading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {shipmentFormModal.mode === "create" ? " Buat Jalur" : " Simpan Perubahan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== ADMIN: Delete Shipment Confirmation Dialog ===== */}
      <AnimatePresence>
        {deleteShipmentConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4"
            onClick={() => { setDeleteShipmentConfirm(null); setDeleteError(null); }}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center"
            >
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={28} className="text-red-500" />
              </div>
              <h3 className="font-bold text-lg mb-1">Hapus Jalur?</h3>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-semibold">{deleteShipmentConfirm.code}</span>
              </p>
              <p className="text-xs text-gray-500 mb-4">
                {deleteShipmentConfirm.commodity} • {deleteShipmentConfirm.transportType}
              </p>

              {deleteError && (
                <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs mb-4 text-left">
                  <AlertTriangle size={12} className="inline mr-1" />{deleteError}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => { setDeleteShipmentConfirm(null); setDeleteError(null); }} className="btn btn-secondary flex-1">Batal</button>
                <button
                  onClick={handleDeleteShipment}
                  disabled={deleteLoading}
                  className="btn flex-1"
                  style={{ background: "#dc2626", color: "white" }}
                >
                  {deleteLoading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  {" "}Hapus
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper component: MapClickHandler (uses Leaflet's useMapEvents hook)
function MapClickHandler({ useMapEvents, onMapClick }: { useMapEvents: any; onMapClick: (lat: number, lng: number, containerPoint: { x: number; y: number }) => void }) {
  useMapEvents({
    click(e: any) {
      onMapClick(e.latlng.lat, e.latlng.lng, e.containerPoint);
    },
  });
  return null;
}

// Helper component: MapFocusController (uses Leaflet's useMap hook)
function MapFocusController({ useMap, L, selectedNode, selectedShipment }: { useMap: any, L: any, selectedNode: any, selectedShipment: any }) {
  const map = useMap();
  
  useEffect(() => {
    if (!map || !L) return;

    if (selectedShipment) {
      // Create bounds that include origin and destination (and hubs if they exist)
      const points = [
        [selectedShipment.originNode.lat, selectedShipment.originNode.lng],
        [selectedShipment.destNode.lat, selectedShipment.destNode.lng]
      ];
      if (selectedShipment.originHub) points.push([selectedShipment.originHub.lat, selectedShipment.originHub.lng]);
      if (selectedShipment.destHub) points.push([selectedShipment.destHub.lat, selectedShipment.destHub.lng]);
      if (selectedShipment.currentLat && selectedShipment.currentLng) {
        points.push([selectedShipment.currentLat, selectedShipment.currentLng]);
      }
      
      const bounds = L.latLngBounds(points);
      // We add paddingBottomRight to account for the sidebar taking up space on the right
      map.flyToBounds(bounds, { paddingBottomRight: [420, 0], paddingTopLeft: [50, 50], duration: 1.5 });
    } else if (selectedNode) {
      // Shift center slightly left so the node isn't hidden behind the right sidebar
      // At zoom 6, moving longitude by a few degrees shifts it right on screen
      const shiftedLng = selectedNode.lng + 1.5; 
      map.flyTo([selectedNode.lat, shiftedLng], 6, { duration: 1.5 });
    }
  }, [map, L, selectedNode, selectedShipment]);

  return null;
}
