import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle, Search, Plus, Eye,
  Clock, CheckCircle, XCircle, Send, X,
} from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import type { Incident } from "~/types";

const typeLabels: Record<string, string> = {
  VEHICLE_ACCIDENT: "Kecelakaan Kendaraan",
  CARGO_DAMAGE: "Kerusakan Barang",
  SIGNIFICANT_DELAY: "Keterlambatan Signifikan",
  THEFT: "Pencurian",
  NATURAL_DISASTER: "Bencana Alam",
  SYSTEM_FAILURE: "Kegagalan Sistem",
};

const statusIcons: Record<string, { icon: typeof Clock; color: string; label: string }> = {
  REPORTED: { icon: AlertTriangle, color: "#f59e0b", label: "Dilaporkan" },
  ACKNOWLEDGED: { icon: Eye, color: "#3b82f6", label: "Diakui" },
  IN_PROGRESS: { icon: Clock, color: "#6366f1", label: "Ditindak" },
  RESOLVED: { icon: CheckCircle, color: "#22c55e", label: "Selesai" },
};

export default function IncidentsPage() {
  const navigate = useNavigate();
  const { user, isCarrier, isWarehouseSupervisor } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [showQuickReport, setShowQuickReport] = useState(false);
  const [reportType, setReportType] = useState("SIGNIFICANT_DELAY");
  const [reportDescription, setReportDescription] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    loadIncidents();
  }, [navigate]);

  async function loadIncidents() {
    setLoading(true);
    try {
      const data = await api.getIncidents();
      setIncidents(data);
    } catch {}
    setLoading(false);
  }

  async function handleQuickReport(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setReportLoading(true);
    try {
      await api.createIncident({
        type: reportType,
        description: reportDescription,
        reportedById: user.id,
      });
      setReportSuccess(true);
      setReportDescription("");
      setTimeout(() => {
        setShowQuickReport(false);
        setReportSuccess(false);
        loadIncidents();
      }, 1500);
    } catch {}
    setReportLoading(false);
  }

  const filtered = incidents.filter((inc) => {
    if (filterSeverity && inc.severity !== filterSeverity) return false;
    if (filterStatus && inc.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return inc.description.toLowerCase().includes(q) ||
        inc.shipment?.code.toLowerCase().includes(q) ||
        inc.node?.name.toLowerCase().includes(q);
    }
    return true;
  });

  const severityStats = {
    CRITICAL: incidents.filter((i) => i.severity === "CRITICAL").length,
    HIGH: incidents.filter((i) => i.severity === "HIGH").length,
    MEDIUM: incidents.filter((i) => i.severity === "MEDIUM").length,
    LOW: incidents.filter((i) => i.severity === "LOW").length,
  };

  return (
    <div className="page-enter">
      <Header title="Incident Management" subtitle="Kelola dan tracking seluruh insiden supply chain" />

      <div className="p-8">
        {/* Severity Stats */}
        <div className="grid grid-cols-4 gap-5 mb-8">
          {(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((sev, i) => {
            const colors: Record<string, { bg: string; text: string; iconBg: string }> = {
              CRITICAL: { bg: "#fee2e2", text: "#dc2626", iconBg: "#fecaca" },
              HIGH: { bg: "#ffedd5", text: "#ea580c", iconBg: "#fed7aa" },
              MEDIUM: { bg: "#fef3c7", text: "#d97706", iconBg: "#fde68a" },
              LOW: { bg: "#dcfce7", text: "#16a34a", iconBg: "#bbf7d0" },
            };
            const c = colors[sev];
            return (
              <motion.div
                key={sev}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="card p-4 card-interactive cursor-pointer"
                style={filterSeverity === sev ? { borderColor: c.text, boxShadow: `0 0 0 2px ${c.bg}` } : {}}
                onClick={() => setFilterSeverity(filterSeverity === sev ? "" : sev)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: c.text }}>{sev}</p>
                    <p className="text-2xl font-bold font-mono mt-1">{severityStats[sev]}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: c.iconBg }}>
                    <AlertTriangle size={20} style={{ color: c.text }} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--color-text-muted)" }} />
              <input
                type="text"
                placeholder="Cari insiden, shipment, node..."
                className="input pl-9"
                style={{ width: 300 }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {!isCarrier && (
              <select className="input" style={{ width: 160 }} value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="">Semua Status</option>
                <option value="REPORTED">Dilaporkan</option>
                <option value="ACKNOWLEDGED">Diakui</option>
                <option value="IN_PROGRESS">Ditindak</option>
                <option value="RESOLVED">Selesai</option>
              </select>
            )}
          </div>

          {/* Action button: CARRIER sees quick report, others see AI Copilot */}
          {isCarrier ? (
            <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(178,58,47,0.08)", color: "var(--manifest-red)", border: "1px dashed rgba(178,58,47,0.3)" }}>
              Gunakan tombol FAB untuk laporan cepat armada.
            </div>
          ) : (
            <button onClick={() => navigate("/copilot")} className="btn btn-primary">
              <Plus size={16} /> Report via AI Copilot
            </button>
          )}
        </div>

        {/* Carrier Quick Report Modal */}
        <AnimatePresence>
          {showQuickReport && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              style={{ background: "rgba(30,36,34,0.45)" }}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-md rounded-2xl shadow-2xl"
                style={{ background: "var(--paper)", border: "1px solid var(--kraft-line)" }}
              >
                {reportSuccess ? (
                  <div className="p-10 flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "rgba(63,122,82,0.12)" }}>
                      <CheckCircle size={32} style={{ color: "var(--yard-green)" }} />
                    </div>
                    <p className="font-semibold text-lg" style={{ color: "var(--ink)" }}>Laporan Terkirim!</p>
                    <p className="text-sm text-center" style={{ color: "#6B7169" }}>Laporan Anda akan ditindaklanjuti oleh tim ops.</p>
                  </div>
                ) : (
                  <form onSubmit={handleQuickReport} className="p-6">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-3 rounded-xl" style={{ background: "rgba(178,58,47,0.10)" }}>
                        <AlertTriangle size={24} style={{ color: "var(--manifest-red)" }} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg" style={{ color: "var(--ink)" }}>Lapor Kendala Pengiriman</h3>
                        <p className="text-xs" style={{ color: "#6B7169" }}>Laporan diteruskan ke AI Copilot untuk penanganan.</p>
                      </div>
                      <button type="button" onClick={() => setShowQuickReport(false)}
                        className="ml-auto p-1.5 rounded-lg transition-colors"
                        style={{ color: "#6B7169" }}>
                        <X size={18} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "#6B7169" }}>Jenis Kendala</label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { value: "VEHICLE_ACCIDENT", label: "Kecelakaan", emoji: "💥" },
                            { value: "SIGNIFICANT_DELAY", label: "Macet/Terlambat", emoji: "⏳" },
                            { value: "CARGO_DAMAGE", label: "Kerusakan Segel", emoji: "📦" },
                            { value: "THEFT", label: "Pencurian/Force", emoji: "🚨" },
                          ].map((t) => (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => setReportType(t.value)}
                              className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border text-left"
                              style={reportType === t.value
                                ? { background: "rgba(226,98,43,0.12)", borderColor: "var(--route-orange)", color: "var(--ink)" }
                                : { background: "white", borderColor: "var(--kraft-line)", color: "#6B7169" }
                              }
                            >
                              <span>{t.emoji}</span> {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "#6B7169" }}>Deskripsi Singkat</label>
                        <textarea
                          className="w-full rounded-xl px-3 py-2.5 text-sm resize-none"
                          style={{ background: "white", border: "1px solid var(--kraft-line)", color: "var(--ink)", minHeight: 80 }}
                          placeholder="Jelaskan situasi secara singkat..."
                          value={reportDescription}
                          onChange={(e) => setReportDescription(e.target.value)}
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={reportLoading || !reportDescription.trim()}
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                        style={{ background: "var(--manifest-red)", color: "white" }}
                      >
                        {reportLoading ? (
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                        ) : <Send size={16} />}
                        Kirim Laporan
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Incident List */}
        <div className="space-y-3">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-24 w-full" />
            ))
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <AlertTriangle size={40} className="mx-auto mb-3 opacity-15" />
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                {searchQuery || filterSeverity || filterStatus
                  ? "Tidak ada insiden sesuai filter"
                  : "Belum ada insiden tercatat"}
              </p>
            </div>
          ) : (
            filtered.map((inc, i) => {
              const statusInfo = statusIcons[inc.status] || statusIcons.REPORTED;
              const StatusIcon = statusInfo.icon;

              return (
                <motion.div
                  key={inc.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="card p-5 card-interactive cursor-pointer"
                  onClick={() => setSelectedIncident(selectedIncident?.id === inc.id ? null : inc)}
                >
                  <div className="flex items-start gap-4">
                    {/* Severity indicator */}
                    <div className={`w-1.5 h-full min-h-[60px] rounded-full ${
                      inc.severity === "CRITICAL" ? "bg-red-500" :
                      inc.severity === "HIGH" ? "bg-orange-500" :
                      inc.severity === "MEDIUM" ? "bg-yellow-500" : "bg-green-500"
                    }`} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className={`badge badge-${(inc.severity || "medium").toLowerCase()}`}>
                              {inc.severity || "—"}
                            </span>
                            <span className="badge" style={{
                              background: statusInfo.color + "15",
                              color: statusInfo.color,
                            }}>
                              <StatusIcon size={10} />
                              {statusInfo.label}
                            </span>
                            <span className="badge" style={{ background: "#f1f5f9", color: "#475569" }}>
                              {typeLabels[inc.type] || inc.type}
                            </span>
                          </div>
                          <p className="text-sm font-medium line-clamp-2" style={{ color: "var(--color-text-primary)" }}>
                            {inc.description}
                          </p>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <p className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>
                            {new Date(inc.createdAt).toLocaleDateString("id-ID")}
                          </p>
                          <p className="text-[10px] mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                            {new Date(inc.createdAt).toLocaleTimeString("id-ID")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mt-3">
                        {inc.shipment && (
                          <span className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: "var(--color-page-bg)" }}>
                            📦 {inc.shipment.code}
                          </span>
                        )}
                        {inc.node && (
                          <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--color-page-bg)" }}>
                            📍 {inc.node.name}
                          </span>
                        )}
                        {inc.reportedBy && (
                          <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--color-page-bg)" }}>
                            👤 {inc.reportedBy.name}
                          </span>
                        )}
                        {(inc._count?.decisions || 0) > 0 && (
                          <span className="text-xs px-2 py-0.5 rounded"
                            style={{ background: "var(--color-primary-50)", color: "var(--color-primary-600)" }}>
                            🤖 {inc._count?.decisions} keputusan AI
                          </span>
                        )}
                      </div>

                      {/* Expanded detail */}
                      {selectedIncident?.id === inc.id && inc.severityReason && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="mt-4 p-4 rounded-lg"
                          style={{ background: "var(--color-page-bg)" }}
                        >
                          <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-text-secondary)" }}>
                            AI Severity Analysis:
                          </p>
                          <p className="text-sm leading-relaxed">{inc.severityReason}</p>
                          <button
                            onClick={(e) => { e.stopPropagation(); navigate("/copilot"); }}
                            className="btn btn-primary btn-sm mt-3"
                          >
                            <Eye size={14} /> Analisis Lebih Lanjut
                          </button>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {isCarrier && (
        <button
          onClick={() => setShowQuickReport(true)}
          className="fixed right-8 bottom-8 z-40 h-14 px-5 rounded-full flex items-center gap-2 text-sm font-bold shadow-lg"
          id="carrier-quick-report-btn"
          style={{ background: "var(--manifest-red)", color: "white" }}
        >
          <AlertTriangle size={16} />
          🚨 Lapor Kendala Armada
        </button>
      )}
    </div>
  );
}
