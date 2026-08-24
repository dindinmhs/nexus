import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import { MapPin, X, Package, AlertTriangle, Anchor, Factory, Store, Shield, Plane, TrainFront } from "lucide-react";
import { renderToString } from "react-dom/server";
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

// Helper to generate distinct color per destination
const getRouteColor = (destName: string) => {
  let hash = 0;
  for (let i = 0; i < destName.length; i++) {
    hash = destName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 90%, 50%)`; 
};

// Helper function to generate a curved path (Quadratic Bezier) for Flights
const getCurvePoints = (startLat: number, startLng: number, endLat: number, endLng: number): [number, number][] => {
  const points: [number, number][] = [];
  const numPoints = 50;
  
  // Calculate midpoint
  const midLat = (startLat + endLat) / 2;
  const midLng = (startLng + endLng) / 2;
  
  // Offset the midpoint to create a curve
  const latDiff = endLat - startLat;
  const lngDiff = endLng - startLng;
  const offset = 0.2; // Curvature amount
  
  // Control point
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

export default function MapPage() {
  const navigate = useNavigate();
  const { isCarrier, isWarehouseSupervisor, canSeeFinancials } = useAuth();
  const [nodes, setNodes] = useState<SupplyNode[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedNode, setSelectedNode] = useState<SupplyNode | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [filterType, setFilterType] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [routeGeometries, setRouteGeometries] = useState<Record<string, [number, number][]>>({});
  const [firstLegGeometries, setFirstLegGeometries] = useState<Record<string, [number, number][]>>({});
  const [lastLegGeometries, setLastLegGeometries] = useState<Record<string, [number, number][]>>({});
  const [activeShipmentId, setActiveShipmentId] = useState<string | null>(null);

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

  useEffect(() => {
    // Fetch realistic road geometry for TRUCKs and multi-modal legs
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
             // Fetch first leg (Origin -> Origin Hub)
             try {
               const r1 = await fetch(`http://router.project-osrm.org/route/v1/driving/${s.originNode.lng},${s.originNode.lat};${originHub.lng},${originHub.lat}?overview=full&geometries=geojson`);
               const d1 = await r1.json();
               if (d1.routes?.[0]) newFirstLegs[s.id] = d1.routes[0].geometry.coordinates.map((c:any) => [c[1], c[0]]);
             } catch (e) {}
             
             // Fetch last leg (Dest Hub -> Dest)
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

    if (shipments.length > 0 && nodes.length > 0) {
      fetchRoutes();
    }
  }, [shipments, nodes]);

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
            { value: "AIRPORT", label: "Bandara" },
            { value: "STATION", label: "Stasiun" },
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
          {/* Clear focus if active route or node */}
          {(activeShipmentId || selectedNode) && (
            <button
              onClick={() => {
                setActiveShipmentId(null);
                setSelectedNode(null);
              }}
              className="btn btn-sm btn-primary ml-2 animate-pulse"
              style={{ backdropFilter: "blur(8px)", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}
            >
              Clear Focus (View All)
            </button>
          )}
        </div>

        {/* Legend */}
        <div className="absolute bottom-6 left-4 z-[1000] card p-3 shadow-lg flex gap-6" style={{ background: "rgba(255, 255, 255, 0.9)", backdropFilter: "blur(4px)" }}>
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
            <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-text-secondary)" }}>Transport</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 rounded-sm" style={{ background: "#94a3b8" }} />
                <span className="text-xs">Truk (Jalur Darat)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 rounded-sm border-b-2 border-dashed border-[#06b6d4]" />
                <span className="text-xs">Kapal (Jalur Laut)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 rounded-sm border-b-4 border-dotted border-[#8b5cf6]" />
                <span className="text-xs">Pesawat (Jalur Udara)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 rounded-sm border-b-2 border-dashed border-[#f97316]" />
                <span className="text-xs">Kereta (Jalur Rel)</span>
              </div>
            </div>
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

              {(() => {
                 const hasFocus = activeShipmentId !== null || selectedNode !== null;
                 const focusedShipments = shipments.filter(s => {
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
                     {shipments.filter((s) => s.status !== "DELIVERED").map((s) => {
                const tType = (s as any).transportType;
                const isShip = tType === "SHIP";
                const isFlight = tType === "FLIGHT";
                const isTrain = tType === "TRAIN";
                
                const routeColor = getRouteColor(s.destNode.name);
                const mainColor = routeColor;
                const truckColor = routeColor;
                
                const isActive = hasFocus ? isFocusedShipment(s.id) : true;
                const isFaded = hasFocus && !isActive;
                
                if (isFaded) return null; // Sembunyikan jalur lain jika sedang mode fokus
                
                const opacityVal = isFlight ? 0.8 : 0.6;
                const weightVal = isActive ? 5 : (isFlight ? 4 : 3);
                
                const eventHandlers = {
                  click: () => {
                    setActiveShipmentId(s.id);
                    setSelectedShipment(s);
                  },
                };

                // Simple TRUCK
                if (tType === "TRUCK") {
                   const positions = routeGeometries[s.id] || [[s.originNode.lat, s.originNode.lng], [s.destNode.lat, s.destNode.lng]];
                   return (
                     <Leaflet.Polyline key={s.id} positions={positions} color={mainColor} weight={weightVal} opacity={opacityVal} dashArray={s.status === "ON_TRACK" ? "" : "5, 10"} eventHandlers={eventHandlers} />
                   );
                }
                
                // MULTI-MODAL (SHIP / FLIGHT)
                const originHub = (s as any).originHub;
                const destHub = (s as any).destHub;
                
                if (!originHub || !destHub) {
                  // Fallback if no hub found
                  const pos = [[s.originNode.lat, s.originNode.lng], [s.destNode.lat, s.destNode.lng]];
                  return <Leaflet.Polyline key={s.id} positions={pos as any} color={mainColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />;
                }

                let mainPositions: [number, number][] = [
                  [originHub.lat, originHub.lng],
                  [destHub.lat, destHub.lng]
                ];
                if (isFlight) mainPositions = getCurvePoints(originHub.lat, originHub.lng, destHub.lat, destHub.lng);

                const firstLeg = firstLegGeometries[s.id] || [[s.originNode.lat, s.originNode.lng], [originHub.lat, originHub.lng]];
                const lastLeg = lastLegGeometries[s.id] || [[destHub.lat, destHub.lng], [s.destNode.lat, s.destNode.lng]];

                return (
                  <div key={s.id}>
                    {/* Leg 1: Truck (Pabrik ke Bandara/Pelabuhan) */}
                    <Leaflet.Polyline positions={firstLeg} color={truckColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />
                    {/* Leg 2: Main Flight/Ship/Train (Antar Bandara/Pelabuhan/Stasiun) */}
                    <Leaflet.Polyline positions={mainPositions} color={mainColor} weight={weightVal} opacity={opacityVal} dashArray={isFlight ? "1, 8" : isTrain ? "6, 8" : "10, 10"} eventHandlers={eventHandlers} />
                    {/* Leg 3: Truck (Bandara/Pelabuhan ke Gudang) */}
                    <Leaflet.Polyline positions={lastLeg} color={truckColor} weight={weightVal} opacity={opacityVal} eventHandlers={eventHandlers} />
                  </div>
                );
              })}

              {/* Shipment position dots */}
              {shipments.filter((s) => {
                 if (!s.currentLat || !s.currentLng || s.status === "DELIVERED") return false;
                 if (hasFocus) return isFocusedShipment(s.id);
                 return true;
              }).map((s) => (
                <Leaflet.Marker
                  key={"shp-" + s.id}
                  position={[s.currentLat!, s.currentLng!]}
                  icon={Leaflet.L.divIcon({
                    className: "custom-leaflet-shipment",
                    html: `
                      <div style="
                        background-color: ${shipmentStatusColors[s.status] || "#94a3b8"};
                        width: 12px;
                        height: 12px;
                        border-radius: 50%;
                        border: 2px solid white;
                        box-shadow: 0 0 5px rgba(0,0,0,0.3);
                      "></div>
                    `,
                    iconSize: [12, 12],
                    iconAnchor: [6, 6],
                  })}
                  eventHandlers={{
                    click: () => {
                      setSelectedShipment(s);
                      setSelectedNode(null);
                      setActiveShipmentId(s.id);
                    },
                  }}
                />
              ))}

              {/* Node markers */}
              {filteredNodes.map((node) => {
                const IconComp = nodeIcons[node.type] || MapPin;
                const iconHtml = renderToString(<IconComp size={16} color="#fff" />);
                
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
                          width: 28px;
                          height: 28px;
                          border-radius: 50%;
                          border: 2px solid white;
                          box-shadow: 0 0 0 3px ${(statusColors[node.status] || "#94a3b8")}33;
                          display: flex;
                          align-items: center;
                          justify-content: center;
                          opacity: ${opacity};
                          transition: opacity 0.3s ease;
                        ">
                          ${iconHtml}
                        </div>
                      `,
                      iconSize: [28, 28],
                      iconAnchor: [14, 14],
                    })}
                    eventHandlers={{
                      click: () => {
                        setSelectedNode(node);
                        setSelectedShipment(null);
                        setActiveShipmentId(null);
                      },
                    }}
                  >
                    <Leaflet.Popup>
                      <div className="text-center font-medium">
                        {node.name}
                      </div>
                    </Leaflet.Popup>
                  </Leaflet.Marker>
                );
              })}
              </>
            );
          })()}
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

                {(() => {
                  const oHub = (selectedShipment as any).originHub;
                  const dHub = (selectedShipment as any).destHub;
                  const tType = (selectedShipment as any).transportType;
                  if (oHub && dHub) {
                    const isTrain = tType === "TRAIN";
                    const isFlight = tType === "FLIGHT";
                    const iconComp = isFlight ? <Plane size={16} className="text-purple-600" /> : isTrain ? <TrainFront size={16} className="text-orange-500" /> : <Anchor size={16} className="text-blue-600" />;
                    const bgClass = isFlight ? "#f3e8ff" : isTrain ? "#ffedd5" : "#dbeafe";
                    
                    return (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: bgClass }}>
                              {iconComp}
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-medium text-slate-500">{isFlight ? "Origin Airport" : isTrain ? "Origin Station" : "Origin Port"}</p>
                              <p className="text-sm font-semibold text-slate-900">{oHub.name}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: bgClass }}>
                              {iconComp}
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-medium text-slate-500">{isFlight ? "Destination Airport" : isTrain ? "Dest. Station" : "Destination Port"}</p>
                              <p className="text-sm font-semibold text-slate-900">{dHub.name}</p>
                            </div>
                          </div>
                        </>
                      );
                  }
                  return null;
                })()}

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
