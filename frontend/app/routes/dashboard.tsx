import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import {
  TrendingUp, Truck, DollarSign, AlertTriangle, HeartPulse,
  ArrowUpRight, ArrowDownRight, ChevronRight, ExternalLink,
} from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import { getRoleStampTheme } from "~/lib/roleTheme";
import type { KPIData, Incident, Decision } from "~/types";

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

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getKPI().catch(() => null),
      api.getAlerts().catch(() => []),
      api.getRecentDecisions().catch(() => []),
    ]).then(([k, a, d]) => {
      if (k) setKpi(k);
      setAlerts(a as Incident[]);
      setDecisions(d as Decision[]);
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
              className="card p-5 card-interactive cursor-default"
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
                <button onClick={() => navigate("/copilot")} className="text-sm font-medium flex items-center gap-1"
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
                      onClick={() => navigate(`/copilot`)}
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
      </div>
    </div>
  );
}
