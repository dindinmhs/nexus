// AI Agent Orchestrator
// Coordinates the multi-agent workflow for incident analysis

import { prisma } from "../../lib/prisma.js";
import { callLLM } from "../lib/openrouter.js";
import { PROMPTS } from "../utils/prompt-templates.js";

export interface OrchestratorInput {
  shipmentId?: string;
  nodeId?: string;
  description: string;
  userId: string;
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
  console.log("🎯 [Orchestrator] Starting multi-agent workflow...");
  const startTime = Date.now();

  // ============== AGENT 1: Context Retriever ==============
  console.log("🔍 [Agent 1] Context Retriever...");
  const context = await retrieveContext(input);

  // ============== Create Incident ==============
  const incident = await prisma.incident.create({
    data: {
      shipmentId: input.shipmentId || null,
      nodeId: input.nodeId || null,
      type: "SIGNIFICANT_DELAY",
      description: input.description,
      status: "REPORTED",
      reportedById: input.userId,
    },
  });

  // ============== AGENT 2: Risk Analyst ==============
  console.log("⚠️ [Agent 2] Risk Analyst...");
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
  } catch {
    riskAssessment = { severity: "MEDIUM", estimated_delay_days: 2, financial_exposure: 50000000, confidence: 60, reasoning: riskResponse.content };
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

  // ============== AGENT 3: Decision Maker ==============
  console.log("💡 [Agent 3] Decision Maker...");
  const decisionResponse = await callLLM(
    [
      { role: "system", content: "You are a supply chain decision maker. Always respond in valid JSON." },
      { role: "user", content: PROMPTS.decisionMaker(contextStr, JSON.stringify(riskAssessment)) },
    ],
    "decisionMaker"
  );

  let decisionData: { options: Array<Record<string, unknown>> };
  try {
    decisionData = JSON.parse(decisionResponse.content);
  } catch {
    decisionData = {
      options: [
        { id: "A", title: "Opsi Utama", description: "Tindakan segera", additional_cost: 15000000, delay_reduction: "Signifikan", risk_level: "LOW", downstream_impact: "Minimal", confidence: 80 },
        { id: "B", title: "Opsi Alternatif", description: "Tunggu kondisi", additional_cost: 0, delay_reduction: "Tidak ada", risk_level: "MEDIUM", downstream_impact: "Moderate", confidence: 60 },
        { id: "C", title: "Opsi Konservatif", description: "Mitigasi parsial", additional_cost: 25000000, delay_reduction: "Parsial", risk_level: "MEDIUM", downstream_impact: "Rendah", confidence: 70 },
      ],
    };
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
  console.log("🔊 [Agent 4] Voice Narrator...");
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
      userId: input.userId,
      type: "DECISION_REQUIRED",
      title: "⚠️ Keputusan Diperlukan",
      message: `AI telah menganalisis insiden dan menyediakan 3 opsi keputusan.`,
      relatedId: incident.id,
    },
  });

  const elapsed = Date.now() - startTime;
  console.log(`✅ [Orchestrator] Complete in ${elapsed}ms`);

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
    }
  }

  if (input.nodeId) {
    const node = await prisma.supplyNode.findUnique({
      where: { id: input.nodeId },
      include: { inventory: true },
    });
    if (node) {
      context.node = node;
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

  // Mock weather data (would call OpenWeatherMap in production)
  context.weather = {
    route_alert: Math.random() > 0.5 ? "Thunderstorm warning" : "Clear",
    severity: Math.random() > 0.7 ? "HIGH" : "LOW",
    temperature: 28 + Math.floor(Math.random() * 8),
  };

  // Mock port congestion
  context.port_congestion = {
    tanjung_priok: Math.random() > 0.5 ? "HIGH" : "MEDIUM",
    belawan: "LOW",
    wait_hours: Math.floor(Math.random() * 48),
  };

  context.description = input.description;

  return context;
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
  } catch {
    return { severity: "MEDIUM", reasoning: response.content, recommended_action: "Review manual diperlukan" };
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
  } catch {
    return {
      affected_shipments: 0,
      affected_downstream_nodes: [],
      total_financial_exposure: 0,
      estimated_recovery_days: 0,
      mitigation_plan: [response.content],
    };
  }
}
