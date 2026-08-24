import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import { MapPin, X, Package, AlertTriangle, Anchor, Factory, Store, Shield } from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import type { SupplyNode, Shipment } from "~/types";

// Do not import Leaflet at the top level to avoid SSR "window is not defined" error
// import "leaflet/dist/leaflet.css";
// import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
// import L from "leaflet";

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
  const { isCarrier, isWarehouseSupervisor, canSeeFinancials } = useAuth();
  const [nodes, setNodes] = useState<SupplyNode[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedNode, setSelectedNode] = useState<SupplyNode | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [filterType, setFilterType] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Dynamic Leaflet Imports
  const [Leaflet, setLeaflet] = useState<any>(null);

  useEffect(() => {
    // Load Leaflet ONLY on the client to prevent SSR window errors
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
        L: l.default,
      });
    }).catch(console.error);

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

  return (
    <div className="page-enter h-screen flex flex-col">
      <Header title="Supply Chain Map" subtitle="Peta geografis seluruh node dan pengiriman" />

      <div className="flex-1 relative overflow-hidden">
        {/* Filter Bar */}
        <div className="absolute top-4 left-4 z-[1000] flex gap-2">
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
              style={{ backdropFilter: "blur(8px)", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="absolute bottom-6 left-4 z-[1000] card p-3 shadow-lg" style={{ background: "rgba(255, 255, 255, 0.9)", backdropFilter: "blur(4px)" }}>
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

        {/* Leaflet Map Visualization */}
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
              <Leaflet.TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              />

              {/* Shipment route lines */}
              {shipments.filter((s) => s.status !== "DELIVERED").map((s) => (
                <Leaflet.Polyline
                  key={s.id}
                  positions={[
                    [s.originNode.lat, s.originNode.lng],
                    [s.destNode.lat, s.destNode.lng]
                  ]}
                  color={shipmentStatusColors[s.status] || "#94a3b8"}
                  weight={3}
                  opacity={0.6}
                  dashArray={s.status === "ON_TRACK" ? "" : "5, 10"}
                />
              ))}

              {/* Shipment position dots */}
              {shipments.filter((s) => s.currentLat && s.currentLng && s.status !== "DELIVERED").map((s) => (
                <Leaflet.Marker
                  key={"shp-" + s.id}
                  position={[s.currentLat!, s.currentLng!]}
                  icon={Leaflet.L.divIcon({
                    className: "custom-leaflet-shipment",
                    html: `
                      <div style="
                        background-color: ${shipmentStatusColors[s.status] || "#94a3b8"};
                        width: 10px;
                        height: 10px;
                        border-radius: 50%;
                        border: 1px solid white;
                      "></div>
                    `,
                    iconSize: [10, 10],
                    iconAnchor: [5, 5],
                  })}
                  eventHandlers={{
                    click: () => {
                      setSelectedShipment(s);
                      setSelectedNode(null);
                    },
                  }}
                />
              ))}

              {/* Node markers */}
              {filteredNodes.map((node) => (
                <Leaflet.Marker
                  key={node.id}
                  position={[node.lat, node.lng]}
                  icon={Leaflet.L.divIcon({
                    className: "custom-leaflet-icon",
                    html: `
                      <div style="
                        background-color: ${statusColors[node.status] || "#94a3b8"};
                        width: 14px;
                        height: 14px;
                        border-radius: 50%;
                        border: 2px solid white;
                        box-shadow: 0 0 0 3px ${(statusColors[node.status] || "#94a3b8")}33;
                      "></div>
                    `,
                    iconSize: [14, 14],
                    iconAnchor: [7, 7],
                  })}
                  eventHandlers={{
                    click: () => {
                      setSelectedNode(node);
                      setSelectedShipment(null);
                    },
                  }}
                >
                  <Leaflet.Popup>
                    <div className="text-center font-medium">
                      {node.name}
                    </div>
                  </Leaflet.Popup>
                </Leaflet.Marker>
              ))}
            </Leaflet.MapContainer>
          )}
        </div>

        {/* Node Detail Panel */}
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute right-4 top-4 bottom-4 w-96 card p-0 overflow-hidden z-[1000] shadow-2xl"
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
                <button onClick={() => navigate(isCarrier ? "/incidents" : "/copilot")} className="btn btn-primary btn-sm">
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
            className="absolute right-4 top-4 bottom-4 w-96 card p-0 overflow-hidden z-[1000] shadow-2xl"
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
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                    {canSeeFinancials ? "Cargo Value" : "Prioritas"}
                  </p>
                  <p className="text-sm font-bold font-mono">
                    {canSeeFinancials && selectedShipment.cargoValue
                      ? `Rp ${(Number(selectedShipment.cargoValue) / 1_000_000).toFixed(0)}jt`
                      : ""}
                  </p>
                  {!canSeeFinancials && (
                    <span className="stamp-badge stamp-overstock mt-1">Standard</span>
                  )}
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

              <button onClick={() => navigate(isCarrier ? "/incidents" : "/copilot")} className="btn btn-primary w-full">
                <AlertTriangle size={16} /> Report Incident
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
