import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import { MapPin, X, Truck, Package, AlertTriangle, Anchor, Factory, Store } from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import type { SupplyNode, Shipment } from "~/types";

const nodeIcons: Record<string, typeof MapPin> = {
  SUPPLIER: Factory,
  MANUFACTURER: Factory,
  DISTRIBUTION_CENTER: Package,
  PORT: Anchor,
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

export default function MapPage() {
  const navigate = useNavigate();
  const [nodes, setNodes] = useState<SupplyNode[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedNode, setSelectedNode] = useState<SupplyNode | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [filterType, setFilterType] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getNodes(),
      api.getShipments(),
    ]).then(([n, s]) => {
      setNodes(n);
      setShipments(s);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [navigate]);

  const filteredNodes = filterType ? nodes.filter((n) => n.type === filterType) : nodes;

  // Indonesia bounds for map visualization
  const mapBounds = { minLat: -11, maxLat: 6, minLng: 95, maxLng: 141 };

  function latToY(lat: number): number {
    return ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * 100;
  }
  function lngToX(lng: number): number {
    return ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * 100;
  }

  return (
    <div className="page-enter h-screen flex flex-col">
      <Header title="Supply Chain Map" subtitle="Peta interaktif seluruh node dan pengiriman" />

      <div className="flex-1 relative overflow-hidden">
        {/* Filter Bar */}
        <div className="absolute top-4 left-4 z-10 flex gap-2">
          {[
            { value: "", label: "Semua Node" },
            { value: "SUPPLIER", label: "Supplier" },
            { value: "DISTRIBUTION_CENTER", label: "Gudang" },
            { value: "PORT", label: "Pelabuhan" },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setFilterType(f.value)}
              className={`btn btn-sm ${filterType === f.value ? "btn-primary" : "btn-secondary"}`}
              style={{ backdropFilter: "blur(8px)" }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 z-10 card p-3">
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

        {/* Map SVG Visualization */}
        <div className="w-full h-full" style={{ background: "#f0f4ff" }}>
          <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
            {/* Indonesia outline (simplified) */}
            <rect x="0" y="0" width="100" height="100" fill="#e8f0fe" />

            {/* Grid lines */}
            {[20, 40, 60, 80].map((v) => (
              <g key={v}>
                <line x1={v} y1="0" x2={v} y2="100" stroke="#d0d8e8" strokeWidth="0.15" strokeDasharray="1,1" />
                <line x1="0" y1={v} x2="100" y2={v} stroke="#d0d8e8" strokeWidth="0.15" strokeDasharray="1,1" />
              </g>
            ))}

            {/* Shipment route lines */}
            {shipments.filter((s) => s.status !== "DELIVERED").map((s) => (
              <line
                key={s.id}
                x1={lngToX(s.originNode.lng)}
                y1={latToY(s.originNode.lat)}
                x2={lngToX(s.destNode.lng)}
                y2={latToY(s.destNode.lat)}
                stroke={shipmentStatusColors[s.status] || "#94a3b8"}
                strokeWidth="0.3"
                strokeDasharray={s.status === "ON_TRACK" ? "none" : "1,0.5"}
                opacity="0.5"
              />
            ))}

            {/* Shipment position dots */}
            {shipments.filter((s) => s.currentLat && s.currentLng && s.status !== "DELIVERED").map((s) => (
              <g key={"shp-" + s.id} onClick={() => { setSelectedShipment(s); setSelectedNode(null); }}
                className="cursor-pointer">
                <circle
                  cx={lngToX(s.currentLng!)}
                  cy={latToY(s.currentLat!)}
                  r="0.8"
                  fill={shipmentStatusColors[s.status] || "#94a3b8"}
                  stroke="white"
                  strokeWidth="0.3"
                />
              </g>
            ))}

            {/* Node markers */}
            {filteredNodes.map((node) => (
              <g key={node.id} onClick={() => { setSelectedNode(node); setSelectedShipment(null); }}
                className="cursor-pointer">
                <circle
                  cx={lngToX(node.lng)}
                  cy={latToY(node.lat)}
                  r="1.5"
                  fill={statusColors[node.status] || "#94a3b8"}
                  stroke="white"
                  strokeWidth="0.4"
                  opacity="0.9"
                />
                <circle
                  cx={lngToX(node.lng)}
                  cy={latToY(node.lat)}
                  r="2.5"
                  fill={statusColors[node.status] || "#94a3b8"}
                  opacity="0.15"
                />
                <text
                  x={lngToX(node.lng)}
                  y={latToY(node.lat) + 3.5}
                  textAnchor="middle"
                  fontSize="1.5"
                  fill="#334155"
                  fontWeight="500"
                >
                  {node.name.replace("Gudang ", "").replace("Supplier ", "").replace("Pelabuhan ", "")}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Node Detail Panel */}
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute right-4 top-4 bottom-4 w-96 card p-0 overflow-hidden z-20 shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
              <h3 className="font-semibold">{selectedNode.name}</h3>
              <button onClick={() => setSelectedNode(null)} className="p-1 rounded hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex gap-2">
                <span className={`badge badge-${selectedNode.status === "ACTIVE" ? "low" : selectedNode.status === "AT_RISK" ? "medium" : selectedNode.status === "DISRUPTED" ? "critical" : "offline"}`}>
                  {selectedNode.status}
                </span>
                <span className="badge" style={{ background: "#f1f5f9", color: "#475569" }}>
                  {selectedNode.type.replace(/_/g, " ")}
                </span>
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
                      style={{
                        width: `${Math.min((selectedNode.currentLoad / selectedNode.capacity) * 100, 100)}%`,
                        background: (selectedNode.currentLoad / selectedNode.capacity) > 0.85 ? "#ef4444" : "#6366f1",
                      }} />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button onClick={() => navigate("/copilot")} className="btn btn-primary btn-sm">
                  <AlertTriangle size={14} /> Report Incident
                </button>
                <button onClick={() => navigate("/inventory")} className="btn btn-secondary btn-sm">
                  <Package size={14} /> Inventory
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Shipment Detail Panel */}
        {selectedShipment && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            className="absolute right-4 top-4 bottom-4 w-96 card p-0 overflow-hidden z-20 shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
              <h3 className="font-semibold font-mono">{selectedShipment.code}</h3>
              <button onClick={() => setSelectedShipment(null)} className="p-1 rounded hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <span className={`badge badge-${selectedShipment.status.toLowerCase().replace("_", "-")}`}>
                {selectedShipment.status.replace("_", " ")}
              </span>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#dcfce7" }}>
                    <Factory size={14} style={{ color: "#16a34a" }} />
                  </div>
                  <div>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Origin</p>
                    <p className="text-sm font-medium">{selectedShipment.originNode.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#dbeafe" }}>
                    <Package size={14} style={{ color: "#2563eb" }} />
                  </div>
                  <div>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Destination</p>
                    <p className="text-sm font-medium">{selectedShipment.destNode.name}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Cargo Value</p>
                  <p className="text-sm font-bold font-mono">Rp {(Number(selectedShipment.cargoValue) / 1_000_000).toFixed(0)}jt</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Commodity</p>
                  <p className="text-sm font-medium">{selectedShipment.commodity}</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>ETA</p>
                  <p className="text-sm font-mono">{new Date(selectedShipment.etaOriginal).toLocaleDateString("id-ID")}</p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Carrier</p>
                  <p className="text-sm font-medium">{selectedShipment.carrier.name}</p>
                </div>
              </div>

              <button onClick={() => navigate("/copilot")} className="btn btn-primary w-full">
                <AlertTriangle size={16} /> Report Incident
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
