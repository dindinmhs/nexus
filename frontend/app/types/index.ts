// NEXUS Shared Types

export type UserRole = "ADMIN" | "OPS_MANAGER" | "WAREHOUSE_SUPERVISOR" | "CARRIER";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  carrierId?: string | null;
  carrierName?: string | null;
  nodeId?: string | null;
  nodeName?: string | null;
}

export interface SupplyNode {
  id: string;
  name: string;
  type: "SUPPLIER" | "MANUFACTURER" | "DISTRIBUTION_CENTER" | "PORT" | "AIRPORT" | "STATION" | "CUSTOMER";
  lat: number;
  lng: number;
  address?: string;
  capacity?: number;
  currentLoad?: number;
  status: "ACTIVE" | "AT_RISK" | "DISRUPTED" | "OFFLINE";
  _count?: { originShipments: number; destShipments: number; inventory: number; incidents: number };
}

export interface Shipment {
  id: string;
  code: string;
  originNodeId: string;
  originNode: SupplyNode;
  destNodeId: string;
  destNode: SupplyNode;
  originHub?: SupplyNode;
  destHub?: SupplyNode;
  carrierId: string;
  carrier: Carrier;
  currentLat?: number;
  currentLng?: number;
  status: "ON_TRACK" | "AT_RISK" | "DELAYED" | "DISRUPTED" | "DELIVERED";
  transportType?: "TRUCK" | "SHIP" | "FLIGHT" | "TRAIN";
  cargoValue: string;
  commodity: string;
  weightKg?: number;
  etaOriginal: string;
  etaPredicted?: string;
  lastUpdate: string;
}

export interface Carrier {
  id: string;
  name: string;
  contact?: string;
  onTimeRatePct?: number;
  vehicleCount?: number;
}

export interface Inventory {
  id: string;
  sku: string;
  productName: string;
  nodeId: string;
  node: { id: string; name: string; type: string };
  currentStock: number;
  safetyStock: number;
  status: "CRITICAL" | "NORMAL" | "OVERSTOCK";
  lastMovement?: string;
}

export interface Incident {
  id: string;
  shipmentId?: string;
  shipment?: { code: string; cargoValue: string; commodity?: string };
  nodeId?: string;
  node?: { name: string; type: string };
  type: string;
  description: string;
  severity?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  severityReason?: string;
  status: "REPORTED" | "ACKNOWLEDGED" | "IN_PROGRESS" | "RESOLVED";
  reportedBy?: { name: string };
  createdAt: string;
  updatedAt: string;
  _count?: { decisions: number };
}

export interface Decision {
  id: string;
  incidentId: string;
  incident?: {
    id: string;
    description: string;
    severity?: string;
    shipment?: { code: string };
  };
  optionsJson: DecisionOption[];
  selectedOption?: string;
  reason?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  decidedBy?: { name: string };
  createdAt: string;
}

export interface DecisionOption {
  id: string;
  title: string;
  description: string;
  additional_cost: number;
  delay_reduction: string;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  downstream_impact: string;
  confidence: number;
  executable_action?: ExecutableAction;
}

export interface ExecutableAction {
  type: "REROUTE_SHIPMENT" | "UPDATE_NODE_STATUS" | "NONE";
  shipmentId?: string;
  destNodeId?: string;
  nodeId?: string;
  status?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  relatedId?: string;
  createdAt: string;
}

export interface KPIData {
  otdRate: number;
  activeShipments: number;
  financialExposure: number;
  openIncidents: number;
  inventoryHealthScore: number;
  breakdown: {
    onTrack: number;
    atRisk: number;
    delayed: number;
    disrupted: number;
    delivered: number;
  };
}

export interface CopilotResult {
  context: Record<string, unknown>;
  riskAssessment: Record<string, unknown>;
  options: DecisionOption[];
  narrativeText: string;
  decisionId: string;
  incidentId: string;
}

export interface SimulationResult {
  affected_shipments: number;
  affected_downstream_nodes: string[];
  total_financial_exposure: number;
  estimated_recovery_days: number;
  mitigation_plan: string[];
}
