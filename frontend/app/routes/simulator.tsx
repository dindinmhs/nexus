import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  FlaskConical, Play, Loader2, AlertTriangle, Truck,
  MapPin, DollarSign, Clock, Shield, Zap,
} from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import { getRoleStampTheme } from "~/lib/roleTheme";
import type { SupplyNode, SimulationResult } from "~/types";

function formatRupiah(n: number): string {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(0)}jt`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

const failureTypes = [
  { value: "FLOOD", label: "🌊 Banjir", desc: "Node terdampak banjir, akses terbatas" },
  { value: "EARTHQUAKE", label: "🏚️ Gempa Bumi", desc: "Kerusakan infrastruktur signifikan" },
  { value: "FIRE", label: "🔥 Kebakaran", desc: "Kebakaran gudang/fasilitas" },
  { value: "POWER_OUTAGE", label: "⚡ Mati Listrik", desc: "Pemadaman listrik berkepanjangan" },
  { value: "LABOR_STRIKE", label: "✊ Mogok Kerja", desc: "Tenaga kerja melakukan aksi mogok" },
  { value: "PORT_CLOSURE", label: "⚓ Penutupan Pelabuhan", desc: "Pelabuhan ditutup sementara" },
];

const durations = [
  { value: "1 hari", label: "1 Hari" },
  { value: "3 hari", label: "3 Hari" },
  { value: "7 hari", label: "1 Minggu" },
  { value: "14 hari", label: "2 Minggu" },
  { value: "30 hari", label: "1 Bulan" },
];

export default function SimulatorPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const roleStamp = getRoleStampTheme(user?.role || "OPS_MANAGER");
  const [nodes, setNodes] = useState<SupplyNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [selectedFailure, setSelectedFailure] = useState("");
  const [selectedDuration, setSelectedDuration] = useState("3 hari");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    api.getNodes().then(setNodes).catch(() => {});
  }, [navigate]);

  async function runSimulation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedNodeId || !selectedFailure) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await api.runSimulation({
        nodeId: selectedNodeId,
        failureType: selectedFailure,
        duration: selectedDuration,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const selectedFailureInfo = failureTypes.find((f) => f.value === selectedFailure);

  return (
    <div className="page-enter">
      <Header title="Cascade Simulator" subtitle="Simulasi dampak kegagalan node untuk perencanaan kontingensi" />

      <div className="p-8 max-w-5xl mx-auto">
        {/* Setup Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6 mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: roleStamp.tint }}>
              <FlaskConical size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold">Konfigurasi Simulasi</h3>
              <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                Pilih node, tipe kegagalan, dan durasi gangguan
              </p>
            </div>
          </div>

          <form onSubmit={runSimulation} className="space-y-6">
            {/* Node Selection */}
            <div>
              <label className="block text-sm font-medium mb-2">Node yang Gagal *</label>
              <select className="input" value={selectedNodeId}
                onChange={(e) => setSelectedNodeId(e.target.value)} required>
                <option value="">— Pilih Supply Chain Node —</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} ({n.type.replace(/_/g, " ")}) — Kapasitas: {n.capacity || "—"}
                  </option>
                ))}
              </select>
              {selectedNode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-2 p-3 rounded-lg flex items-center gap-3"
                  style={{ background: "var(--color-page-bg)" }}
                >
                  <MapPin size={16} style={{ color: "var(--color-primary-500)" }} />
                  <div className="text-sm">
                    <span className="font-medium">{selectedNode.name}</span>
                    <span className="mx-2 text-gray-300">|</span>
                    <span style={{ color: "var(--color-text-secondary)" }}>
                      Status: <span className={`font-semibold ${
                        selectedNode.status === "ACTIVE" ? "text-green-600" :
                        selectedNode.status === "AT_RISK" ? "text-yellow-600" : "text-red-600"
                      }`}>{selectedNode.status}</span>
                    </span>
                    {selectedNode.capacity && (
                      <>
                        <span className="mx-2 text-gray-300">|</span>
                        <span style={{ color: "var(--color-text-secondary)" }}>
                          Load: {selectedNode.currentLoad || 0}/{selectedNode.capacity}
                        </span>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Failure Type */}
            <div>
              <label className="block text-sm font-medium mb-2">Tipe Kegagalan *</label>
              <div className="grid grid-cols-3 gap-3">
                {failureTypes.map((ft) => (
                  <div
                    key={ft.value}
                    onClick={() => setSelectedFailure(ft.value)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedFailure === ft.value
                        ? "border-primary-500 bg-primary-50"
                        : "border-transparent bg-gray-50 hover:bg-gray-100"
                    }`}
                    style={selectedFailure === ft.value ? { borderColor: "var(--color-primary-500)", background: "var(--color-primary-50)" } : {}}
                  >
                    <p className="font-medium text-sm">{ft.label}</p>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--color-text-muted)" }}>{ft.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-medium mb-2">Durasi Gangguan</label>
              <div className="flex gap-2">
                {durations.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setSelectedDuration(d.value)}
                    className={`btn btn-sm ${selectedDuration === d.value ? "btn-primary" : "btn-secondary"}`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !selectedNodeId || !selectedFailure}
              className="btn btn-lg w-full"
              style={{ background: roleStamp.tint, color: "white" }}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={18} className="animate-spin" />
                  Menjalankan Simulasi...
                </span>
              ) : (
                <>
                  <Play size={18} />
                  Jalankan Simulasi Cascade
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Loading */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="card p-8 mb-8"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-4 border-purple-100 animate-spin"
                    style={{ borderTopColor: "#8b5cf6" }} />
                  <FlaskConical size={28} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    style={{ color: "#8b5cf6" }} />
                </div>
                <div className="text-center">
                  <p className="font-semibold">AI Cascade Simulator</p>
                  <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
                    Menghitung dampak berantai pada {selectedNode?.name || "node"}...
                  </p>
                  <div className="space-y-1.5 mt-4 text-xs" style={{ color: "var(--color-text-muted)" }}>
                    {[
                      "Mengidentifikasi shipments terdampak...",
                      "Menghitung downstream cascade...",
                      "Mengestimasi financial exposure...",
                      "Membuat mitigation plan...",
                    ].map((step, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.8 }}
                      >
                        {step}
                      </motion.p>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Scenario Summary */}
            <div className="card overflow-hidden">
              <div className="px-6 py-4"
                style={{ background: "linear-gradient(135deg, #8b5cf6, #6d28d9)" }}>
                <h3 className="text-white font-bold text-lg">Hasil Simulasi</h3>
                <p className="text-white/70 text-sm mt-1">
                  {selectedFailureInfo?.label} di {selectedNode?.name} selama {selectedDuration}
                </p>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-4 gap-4 mb-6">
                  {[
                    { icon: Truck, label: "Shipments Terdampak", value: result.affected_shipments, color: "#ef4444", bg: "#fee2e2" },
                    { icon: MapPin, label: "Node Downstream", value: result.affected_downstream_nodes.length, color: "#f59e0b", bg: "#fef3c7" },
                    { icon: DollarSign, label: "Financial Exposure", value: formatRupiah(result.total_financial_exposure), color: "#dc2626", bg: "#fee2e2" },
                    { icon: Clock, label: "Recovery Time", value: `${result.estimated_recovery_days} hari`, color: "#6366f1", bg: "#eef2ff" },
                  ].map((kpi, i) => (
                    <motion.div
                      key={kpi.label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.1 }}
                      className="p-4 rounded-xl text-center"
                      style={{ background: kpi.bg }}
                    >
                      <kpi.icon size={24} className="mx-auto mb-2" style={{ color: kpi.color }} />
                      <p className="text-xs font-medium" style={{ color: kpi.color }}>{kpi.label}</p>
                      <p className="text-xl font-bold font-mono mt-1" style={{ color: "var(--color-text-primary)" }}>
                        {kpi.value}
                      </p>
                    </motion.div>
                  ))}
                </div>

                {/* Affected Downstream Nodes */}
                <div className="mb-6">
                  <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
                    <Zap size={16} style={{ color: "#f59e0b" }} />
                    Node Downstream Terdampak
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {result.affected_downstream_nodes.map((node, i) => (
                      <motion.span
                        key={node}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.4 + i * 0.1 }}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium"
                        style={{ background: "#fef3c7", color: "#92400e" }}
                      >
                        📍 {node}
                      </motion.span>
                    ))}
                  </div>
                </div>

                {/* Mitigation Plan */}
                <div>
                  <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
                    <Shield size={16} style={{ color: "#22c55e" }} />
                    Rencana Mitigasi AI
                  </h4>
                  <div className="space-y-2">
                    {result.mitigation_plan.map((step, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 + i * 0.15 }}
                        className="flex items-start gap-3 p-3 rounded-lg"
                        style={{ background: "var(--color-page-bg)" }}
                      >
                        <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: "#dcfce7", color: "#16a34a" }}>
                          {i + 1}
                        </span>
                        <p className="text-sm leading-relaxed">{step}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
