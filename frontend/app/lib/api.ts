// API Client for NEXUS Backend

const API_BASE = import.meta.env.VITE_API_URL || "";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("nexus_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || error.message || "Request failed");
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ accessToken: string; refreshToken: string; user: import("~/types").User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<import("~/types").User>("/auth/me"),

  // Dashboard
  getKPI: () => request<import("~/types").KPIData>("/dashboard/kpi"),
  getAlerts: () => request<import("~/types").Incident[]>("/dashboard/alerts"),
  getRecentDecisions: () => request<import("~/types").Decision[]>("/dashboard/recent-decisions"),

  // Nodes
  getNodes: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request<import("~/types").SupplyNode[]>(`/nodes${qs}`);
  },
  getNode: (id: string) => request<import("~/types").SupplyNode>(`/nodes/${id}`),
  getAllNodes: () => request<import("~/types").SupplyNode[]>(`/nodes/all`),
  createNode: (data: Record<string, unknown>) =>
    request<import("~/types").SupplyNode>("/nodes", { method: "POST", body: JSON.stringify(data) }),
  updateNode: (id: string, data: Record<string, unknown>) =>
    request<import("~/types").SupplyNode>(`/nodes/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteNode: (id: string) =>
    request<{ success: boolean; message: string }>(`/nodes/${id}`, { method: "DELETE" }),

  // Shipments
  getShipments: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request<import("~/types").Shipment[]>(`/shipments${qs}`);
  },
  getShipment: (id: string) => request<import("~/types").Shipment>(`/shipments/${id}`),
  getCarriers: () => request<Array<{ id: string; name: string }>>("/shipments/carriers"),
  createShipment: (data: Record<string, unknown>) =>
    request<import("~/types").Shipment>("/shipments", { method: "POST", body: JSON.stringify(data) }),
  updateShipment: (id: string, data: Record<string, unknown>) =>
    request<import("~/types").Shipment>(`/shipments/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteShipment: (id: string) =>
    request<{ success: boolean; message: string }>(`/shipments/${id}`, { method: "DELETE" }),

  // Incidents
  getIncidents: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request<import("~/types").Incident[]>(`/incidents${qs}`);
  },
  getIncident: (id: string) => request<import("~/types").Incident>(`/incidents/${id}`),
  createIncident: (data: Record<string, unknown>) =>
    request<import("~/types").Incident>("/incidents", { method: "POST", body: JSON.stringify(data) }),
  updateIncident: (id: string, data: Record<string, unknown>) =>
    request<import("~/types").Incident>(`/incidents/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Inventory
  getInventory: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request<import("~/types").Inventory[]>(`/inventory${qs}`);
  },
  getInventorySummary: () =>
    request<Array<{ nodeId: string; nodeName: string; capacity: number; currentLoad: number; utilizationPct: number; totalItems: number; criticalCount: number; normalCount: number; overstockCount: number }>>("/inventory/summary"),
  createInventory: (data: Record<string, unknown>) =>
    request<import("~/types").Inventory>("/inventory", { method: "POST", body: JSON.stringify(data) }),
  updateInventory: (id: string, data: Record<string, unknown>) =>
    request<import("~/types").Inventory>(`/inventory/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteInventory: (id: string) =>
    request<{ success: boolean }>(`/inventory/${id}`, { method: "DELETE" }),

  // Decisions
  getDecisions: () => request<import("~/types").Decision[]>("/decisions"),
  acceptDecision: (id: string, selectedOption: string, userId: string) =>
    request("/decisions/" + id + "/accept", { method: "POST", body: JSON.stringify({ selectedOption, userId }) }),
  rejectDecision: (id: string, reason: string, userId: string) =>
    request("/decisions/" + id + "/reject", { method: "POST", body: JSON.stringify({ reason, userId }) }),

  analyze: (data: { shipmentId?: string; nodeId?: string; description: string; userId: string }) =>
    request<import("~/types").CopilotResult>("/copilot/analyze", { method: "POST", body: JSON.stringify(data) }),
  analyzeStream: async (
    data: { shipmentId?: string; nodeId?: string; description: string; userId: string },
    onProgress: (agent: string, message: string, detail?: any) => void
  ): Promise<import("~/types").CopilotResult> => {
    const token = getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/api/copilot/analyze`, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });

    if (!res.ok || !res.body) throw new Error("Stream connection failed");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    
    return new Promise(async (resolve, reject) => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || ""; // Keep the incomplete chunk in the buffer

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const jsonStr = line.replace("data: ", "");
              try {
                const parsed = JSON.parse(jsonStr);
                if (parsed.type === "COMPLETE") {
                  resolve(parsed.payload);
                  return;
                } else if (parsed.type === "ERROR") {
                  reject(new Error(parsed.message));
                  return;
                } else if (parsed.agent && parsed.message) {
                  onProgress(parsed.agent, parsed.message, parsed.data);
                }
              } catch (e) {
                // Ignore parse errors for incomplete chunks just in case
              }
            }
          }
        }
      } catch (err) {
        reject(err);
      }
    });
  },
  inventoryAdvice: () =>
    request<{ recommendations: Array<Record<string, unknown>> }>("/copilot/inventory-advice", { method: "POST" }),
  scoreSeverity: (data: { description: string; shipmentId?: string; nodeId?: string }) =>
    request<{ severity: string; reasoning: string; recommended_action: string }>("/copilot/score-severity", { method: "POST", body: JSON.stringify(data) }),

  // Notifications
  getNotifications: (userId: string) =>
    request<import("~/types").Notification[]>(`/notifications?userId=${userId}`),
  getNotificationCount: (userId: string) =>
    request<{ count: number }>(`/notifications/count?userId=${userId}`),
  markRead: (id: string) =>
    request(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: (userId: string) =>
    request(`/notifications/read-all?userId=${userId}`, { method: "PATCH" }),

  // Analytics
  getOTDTrend: () => request<Array<{ date: string; otdRate: number; totalShipments: number; onTime: number }>>("/analytics/otd-trend"),
  getIncidentFrequency: () => request<Array<{ type: string; label: string; count: number }>>("/analytics/incident-frequency"),
  getInventoryDistribution: () => request<Array<{ status: string; count: number }>>("/analytics/inventory-distribution"),
  getCarrierPerformance: () => request<Array<{ id: string; name: string; onTimeRatePct: number; actualRate: number; totalShipments: number; vehicleCount: number }>>("/analytics/carrier-performance"),

  // Simulator
  runSimulation: (data: { nodeId: string; failureType: string; duration: string }) =>
    request<import("~/types").SimulationResult>("/simulator/run", { method: "POST", body: JSON.stringify(data) }),
};
