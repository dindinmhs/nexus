import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import {
  TrendingUp, Truck, DollarSign, AlertTriangle, HeartPulse,
  ArrowUpRight, ArrowDownRight, ChevronRight, ExternalLink, Package, BarChart3
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  Area, AreaChart,
} from "recharts";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import { getRoleStampTheme } from "~/lib/roleTheme";
import type { KPIData, Incident, Decision } from "~/types";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6"];
const invColors: Record<string, string> = {
  NORMAL: "#22c55e",
  CRITICAL: "#ef4444",
  OVERSTOCK: "#f59e0b",
};

function formatRupiah(n: number): string {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(0)}jt`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

const kpiConfig: Array<{
  key: keyof KPIData;
  label: string;
  icon: typeof TrendingUp;
  suffix: string;
  color: string;
  bgColor: string;
  isRupiah?: boolean;
}> = [
  { key: "otdRate", label: "On-Time Delivery", icon: TrendingUp, suffix: "%", color: "#22c55e", bgColor: "#dcfce7" },
  { key: "activeShipments", label: "Active Shipments", icon: Truck, suffix: "", color: "#3b82f6", bgColor: "#dbeafe" },
  { key: "financialExposure", label: "Financial Exposure", icon: DollarSign, suffix: "", color: "#f59e0b", bgColor: "#fef3c7", isRupiah: true },
  { key: "openIncidents", label: "Open Incidents", icon: AlertTriangle, suffix: "", color: "#ef4444", bgColor: "#fee2e2" },
  { key: "inventoryHealthScore", label: "Inventory Health", icon: HeartPulse, suffix: "%", color: "#6366f1", bgColor: "#eef2ff" },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const { canSeeFinancials, user } = useAuth();
  const roleStamp = getRoleStampTheme(user?.role || "OPS_MANAGER");
  const [kpi, setKpi] = useState<KPIData | null>(null);
  const [alerts, setAlerts] = useState<Incident[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);

  // Analytics states
  const [otdTrend, setOtdTrend] = useState<Array<{ date: string; otdRate: number; totalShipments: number; onTime: number }>>([]);
  const [incidentFreq, setIncidentFreq] = useState<Array<{ type: string; label: string; count: number }>>([]);
  const [invDist, setInvDist] = useState<Array<{ status: string; count: number }>>([]);
  const [carrierPerf, setCarrierPerf] = useState<Array<{ id: string; name: string; onTimeRatePct: number; actualRate: number; totalShipments: number; vehicleCount: number }>>([]);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getKPI().catch(() => null),
      api.getAlerts().catch(() => []),
      api.getRecentDecisions().catch(() => []),
      api.getOTDTrend().catch(() => []),
      api.getIncidentFrequency().catch(() => []),
      api.getInventoryDistribution().catch(() => []),
      api.getCarrierPerformance().catch(() => []),
    ]).then(([k, a, d, otd, inc, inv, car]) => {
      if (k) setKpi(k as KPIData);
      setAlerts(a as Incident[]);
      setDecisions(d as Decision[]);
      setOtdTrend(otd as any);
      setIncidentFreq(inc as any);
      setInvDist(inv as any);
      setCarrierPerf(car as any);
      setLoading(false);
    });
  }, [navigate]);

  const severityClass: Record<string, string> = {
    CRITICAL: "stamp-critical",
    HIGH: "stamp-overstock",
    MEDIUM: "stamp-overstock",
    LOW: "stamp-normal",
  };

  return (
    <div className="page-enter">
      <Header title="Command Center" subtitle="Gambaran menyeluruh kondisi supply chain Anda" />

      <div className="p-8">
        {/* KPI Cards — Financial Exposure disembunyikan untuk non-financial roles */}
        <div className="grid grid-cols-5 gap-5 mb-8">
          {kpiConfig.filter((cfg) => cfg.key !== "financialExposure" || canSeeFinancials).map((cfg, i) => (
            <motion.div
              key={cfg.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.4, ease: "easeOut" }}
              className={`card p-5 ${cfg.key === "inventoryHealthScore" || cfg.key === "activeShipments" ? "card-interactive cursor-pointer" : "cursor-default"}`}
              onClick={() => {
                if (cfg.key === "inventoryHealthScore") navigate("/inventory");
                if (cfg.key === "activeShipments") navigate("/map");
              }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: cfg.bgColor }}>
                  <cfg.icon size={20} style={{ color: cfg.color }} />
                </div>
                {cfg.key === "otdRate" && kpi && (
                  <span className="flex items-center text-xs font-medium" style={{ color: "var(--yard-green)" }}>
                    <ArrowUpRight size={14} /> 2.3%
                  </span>
                )}
                {cfg.key === "openIncidents" && kpi && kpi.openIncidents > 3 && (
                  <span className="flex items-center text-xs font-medium" style={{ color: "#ef4444" }}>
                    <ArrowDownRight size={14} /> +2
                  </span>
                )}
              </div>
              <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>
                {cfg.label}
              </p>
              {loading ? (
                <div className="skeleton h-8 w-24" />
              ) : (
                <p className="text-2xl font-bold font-mono" style={{ color: "var(--color-text-primary)" }}>
                  {cfg.isRupiah
                    ? formatRupiah(kpi?.[cfg.key] as number || 0)
                    : `${kpi?.[cfg.key] ?? 0}${cfg.suffix}`
                  }
                </p>
              )}
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Main Content: Mini Map Placeholder + Recent Decisions */}
          <div className="col-span-2 space-y-6">
            {/* Mini Map */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
              className="card p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold" style={{ color: "var(--color-text-primary)" }}>Supply Chain Map</h3>
                <button onClick={() => navigate("/map")} className="btn btn-sm btn-secondary">
                  <ExternalLink size={14} /> Buka Peta Penuh
                </button>
              </div>
              <div className="rounded-xl overflow-hidden bg-gray-100 relative" style={{ height: 280 }}>
                <div className="absolute inset-0 flex items-center justify-center flex-col gap-2">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--color-primary-100)" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <p className="text-sm font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    {kpi ? `${kpi.breakdown.onTrack + kpi.breakdown.atRisk + kpi.breakdown.delayed + kpi.breakdown.disrupted} shipments aktif` : "Memuat peta..."}
                  </p>
                  <div className="flex gap-4 mt-2">
                    <span className="flex items-center gap-1 text-xs"><span className="status-dot status-dot-active" /> On Track ({kpi?.breakdown.onTrack ?? 0})</span>
                    <span className="flex items-center gap-1 text-xs"><span className="status-dot status-dot-at-risk" /> At Risk ({kpi?.breakdown.atRisk ?? 0})</span>
                    <span className="flex items-center gap-1 text-xs"><span className="status-dot status-dot-disrupted" /> Disrupted ({kpi?.breakdown.disrupted ?? 0})</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Recent Decisions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.4 }}
              className="card"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="font-semibold" style={{ color: "var(--color-text-primary)" }}>Keputusan Terbaru</h3>
                <button onClick={() => navigate("/map?mode=copilot")} className="text-sm font-medium flex items-center gap-1"
                  style={{ color: "var(--color-primary-500)" }}>
                  Lihat Semua <ChevronRight size={14} />
                </button>
              </div>
              <div className="table-container border-none">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Incident</th>
                      <th>Opsi Dipilih</th>
                      <th>Status</th>
                      <th>Oleh</th>
                      <th>Tanggal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decisions.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-sm" style={{ color: "var(--color-text-muted)" }}>
                          Belum ada keputusan
                        </td>
                      </tr>
                    ) : (
                      decisions.slice(0, 5).map((d) => (
                        <tr key={d.id}>
                          <td className="font-medium text-sm">
                            {d.incident?.shipment?.code || "—"}
                            <p className="text-xs mt-0.5 truncate max-w-[200px]" style={{ color: "var(--color-text-secondary)" }}>
                              {d.incident?.description?.slice(0, 60)}...
                            </p>
                          </td>
                          <td className="font-mono text-sm font-semibold"
                            style={{ color: "var(--color-primary-500)" }}>
                            Opsi {d.selectedOption || "—"}
                          </td>
                          <td>
                            <span className={`stamp-badge ${d.status === "ACCEPTED" ? "stamp-normal" : d.status === "REJECTED" ? "stamp-critical" : "stamp-overstock"}`}>
                              {d.status}
                            </span>
                          </td>
                          <td className="text-sm">{d.decidedBy?.name || "—"}</td>
                          <td className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>
                            {new Date(d.createdAt).toLocaleDateString("id-ID")}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>

          {/* Alert Feed Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            className="col-span-1"
          >
            <div className="card h-full">
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="font-semibold flex items-center gap-2" style={{ color: "var(--color-text-primary)" }}>
                  <AlertTriangle size={16} style={{ color: "var(--color-danger)" }} />
                  Alert Feed
                </h3>
                <span className="stamp-badge stamp-critical text-[10px]">{alerts.length}</span>
              </div>
              <div className="divide-y overflow-y-auto" style={{ maxHeight: 520, borderColor: "#f1f5f9" }}>
                {alerts.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Tidak ada alert aktif</p>
                  </div>
                ) : (
                  alerts.map((alert, i) => (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.08 }}
                      className="px-5 py-3.5 hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/incidents`)}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className={`stamp-badge text-[10px] ${severityClass[alert.severity || "MEDIUM"]}`}>
                          {alert.severity || "MEDIUM"}
                        </span>
                        <span className="text-[10px] font-mono" style={{ color: "var(--color-text-muted)" }}>
                          {new Date(alert.createdAt).toLocaleDateString("id-ID")}
                        </span>
                      </div>
                      <p className="text-sm font-medium line-clamp-2 mt-1" style={{ color: "var(--color-text-primary)" }}>
                        {alert.description.slice(0, 100)}...
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        {alert.shipment && (
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded" style={{ background: roleStamp.tintSoft, color: roleStamp.tint }}>
                            {alert.shipment.code}
                          </span>
                        )}
                        {alert.node && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-gray-100">
                            {alert.node.name}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ANALYTICS CHARTS */}
        <div className="grid grid-cols-2 gap-6 mt-6">
          {/* OTD Rate Trend */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-5 col-span-2"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                style={{ background: "#dcfce7" }}>
                <TrendingUp size={18} style={{ color: "#16a34a" }} />
              </div>
              <div>
                <h3 className="font-semibold">On-Time Delivery Rate (30 Hari)</h3>
                <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  Trend persentase pengiriman tepat waktu
                </p>
              </div>
            </div>

            {loading ? (
              <div className="skeleton h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={otdTrend}>
                  <defs>
                    <linearGradient id="otdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" fontSize={11} tickFormatter={(v) => v.slice(5)} stroke="#94a3b8" />
                  <YAxis domain={[70, 100]} fontSize={11} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      background: "white",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                      fontSize: 12,
                    }}
                    formatter={(value) => [`${Number(value ?? 0)}%`, "OTD Rate"]}
                  />
                  <Area type="monotone" dataKey="otdRate" stroke="#6366f1" strokeWidth={2.5}
                    fill="url(#otdGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          {/* Incident Frequency */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-5"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                style={{ background: "#fee2e2" }}>
                <AlertTriangle size={18} style={{ color: "#dc2626" }} />
              </div>
              <div>
                <h3 className="font-semibold">Frekuensi Insiden</h3>
                <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  Berdasarkan tipe insiden
                </p>
              </div>
            </div>

            {loading ? (
              <div className="skeleton h-56 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={incidentFreq} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" fontSize={11} stroke="#94a3b8" />
                  <YAxis dataKey="label" type="category" fontSize={10} width={110} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      background: "white",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          {/* Inventory Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card p-5"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                style={{ background: "#eef2ff" }}>
                <Package size={18} style={{ color: "#6366f1" }} />
              </div>
              <div>
                <h3 className="font-semibold">Distribusi Inventory</h3>
                <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  Status stok keseluruhan
                </p>
              </div>
            </div>

            {loading ? (
              <div className="skeleton h-56 w-full" />
            ) : (
              <div className="flex items-center">
                <ResponsiveContainer width="60%" height={220}>
                  <PieChart>
                    <Pie
                      data={invDist}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {invDist.map((entry) => (
                         <Cell key={entry.status} fill={invColors[entry.status] || "#94a3b8"} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {invDist.map((item) => (
                    <div key={item.status} className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ background: invColors[item.status] || "#94a3b8" }} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{item.status}</p>
                        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{item.count} items</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Carrier Performance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card p-5 col-span-2"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                style={{ background: "#dbeafe" }}>
                <Truck size={18} style={{ color: "#2563eb" }} />
              </div>
              <div>
                <h3 className="font-semibold">Carrier Performance</h3>
                <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  Perbandingan OTD rate dan jumlah armada
                </p>
              </div>
            </div>

            {loading ? (
              <div className="skeleton h-48 w-full" />
            ) : (
              <div className="table-container border-none">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Carrier</th>
                      <th>Reported OTD Rate</th>
                      <th>Actual Rate</th>
                      <th>Total Shipments</th>
                      <th>Armada</th>
                      <th>Performance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {carrierPerf.map((carrier) => (
                      <tr key={carrier.id}>
                        <td className="font-semibold text-sm">{carrier.name}</td>
                        <td className="font-mono text-sm">{carrier.onTimeRatePct}%</td>
                        <td className="font-mono text-sm font-bold"
                          style={{ color: carrier.actualRate >= 80 ? "#16a34a" : carrier.actualRate >= 60 ? "#d97706" : "#dc2626" }}>
                          {carrier.actualRate}%
                        </td>
                        <td className="font-mono text-sm">{carrier.totalShipments}</td>
                        <td className="text-sm">{carrier.vehicleCount} unit</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 rounded-full bg-gray-100 overflow-hidden">
                              <div className="h-full rounded-full" style={{
                                width: `${carrier.actualRate}%`,
                                background: carrier.actualRate >= 80 ? "#22c55e" : carrier.actualRate >= 60 ? "#f59e0b" : "#ef4444",
                              }} />
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
