import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  BrainCircuit, Send, Loader2, AlertTriangle, CheckCircle2,
  XCircle, ChevronDown, ChevronUp, Volume2, VolumeX, Sparkles,
  TrendingUp, DollarSign, Clock, Shield, Database, ExternalLink,
} from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import { getRoleStampTheme } from "~/lib/roleTheme";
import type { Shipment, SupplyNode, CopilotResult, DecisionOption } from "~/types";

function formatRupiah(n: number): string {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(0)}jt`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

export default function CopilotPage() {
  const navigate = useNavigate();
  const { user, canTriggerAI } = useAuth();
  const roleStamp = getRoleStampTheme(user?.role || "OPS_MANAGER");
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [nodes, setNodes] = useState<SupplyNode[]>([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState("");
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CopilotResult | null>(null);
  const [expandedOption, setExpandedOption] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getShipments().catch(() => []),
      api.getNodes().catch(() => []),
    ]).then(([s, n]) => {
      setShipments(s);
      setNodes(n);
    });
  }, [navigate]);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim() || !user) return;

    setLoading(true);
    setResult(null);
    setAccepted(false);

    try {
      const res = await api.analyze({
        shipmentId: selectedShipmentId || undefined,
        nodeId: selectedNodeId || undefined,
        description,
        userId: user.id,
      });
      setResult(res);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 300);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleSpeak(text: string) {
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  async function handleAccept(option: DecisionOption) {
    if (!result || !user) return;
    setAccepting(option.id);
    try {
      await api.acceptDecision(result.decisionId, option.id, user.id);
      setAccepted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setAccepting(null);
    }
  }

  const riskColors: Record<string, { bg: string; text: string; border: string }> = {
    LOW: { bg: "#dcfce7", text: "#16a34a", border: "#bbf7d0" },
    MEDIUM: { bg: "#fef3c7", text: "#d97706", border: "#fde68a" },
    HIGH: { bg: "#ffedd5", text: "#ea580c", border: "#fed7aa" },
    CRITICAL: { bg: "#fee2e2", text: "#dc2626", border: "#fecaca" },
  };

  return (
    <div className="page-enter">
      <Header title="AI Copilot" subtitle="Analisis insiden dan rekomendasi keputusan otomatis" />

      <div className="p-8 max-w-5xl mx-auto">
        {/* Input Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6 mb-8"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: roleStamp.tint }}>
              <BrainCircuit size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold" style={{ color: "var(--color-text-primary)" }}>Report & Analyze Incident</h3>
              <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                AI akan menganalisis risiko dan memberikan opsi keputusan
              </p>
            </div>
          </div>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-primary)" }}>
                  Shipment (Opsional)
                </label>
                <select className="input" value={selectedShipmentId}
                  onChange={(e) => setSelectedShipmentId(e.target.value)}>
                  <option value="">— Pilih Shipment —</option>
                  {shipments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.commodity} ({s.status.replace("_", " ")})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-primary)" }}>
                  Node (Opsional)
                </label>
                <select className="input" value={selectedNodeId}
                  onChange={(e) => setSelectedNodeId(e.target.value)}>
                  <option value="">— Pilih Node —</option>
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({n.type.replace(/_/g, " ")})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text-primary)" }}>
                Deskripsi Insiden *
              </label>
              <textarea
                className="input"
                placeholder="Contoh: Truk pengiriman mengalami kecelakaan di Tol Cikampek KM 42, muatan CPO 20 ton tumpah sebagian..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={3}
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={loading || !description.trim()}
                className="btn btn-lg"
                style={{ background: roleStamp.tint, color: "white" }}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={18} className="animate-spin" />
                    AI sedang menganalisis...
                  </span>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Analyze with AI
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>

        {/* Loading Animation */}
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
                  <div className="w-16 h-16 rounded-full border-4 border-primary-100 animate-spin"
                    style={{ borderTopColor: "var(--color-primary-500)" }} />
                  <BrainCircuit size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    style={{ color: "var(--color-primary-500)" }} />
                </div>
                <div className="text-center">
                  <p className="font-semibold" style={{ color: "var(--color-text-primary)" }}>Multi-Agent Processing</p>
                  <div className="space-y-2 mt-3 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                    {[
                      "🔍 Agent 1: Context Retriever — Mengumpulkan data...",
                      "⚠️ Agent 2: Risk Analyst — Menilai severity...",
                      "💡 Agent 3: Decision Maker — Membuat opsi keputusan...",
                      "🔊 Agent 4: Voice Narrator — Membuat narasi...",
                    ].map((step, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 1.2 }}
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
          <div ref={resultRef} className="space-y-6">
            {/* Risk Assessment Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card overflow-hidden"
            >
              <div className="px-6 py-4 flex items-center justify-between"
                style={{
                  background: riskColors[(result.riskAssessment.severity as string) || "MEDIUM"]?.bg,
                  borderBottom: `1px solid ${riskColors[(result.riskAssessment.severity as string) || "MEDIUM"]?.border}`,
                }}>
                <div className="flex items-center gap-3">
                  <AlertTriangle size={20}
                    style={{ color: riskColors[(result.riskAssessment.severity as string) || "MEDIUM"]?.text }} />
                  <div>
                    <h3 className="font-bold" style={{ color: riskColors[(result.riskAssessment.severity as string) || "MEDIUM"]?.text }}>
                      Risk Assessment: {(result.riskAssessment.severity as string) || "MEDIUM"}
                    </h3>
                    <p className="text-xs opacity-80">Confidence: {(result.riskAssessment.confidence as number) || 0}%</p>
                  </div>
                </div>
                {/* TTS Button */}
                <button
                  onClick={() => handleSpeak(result.narrativeText)}
                  className="btn btn-sm"
                  style={{
                    background: speaking ? "var(--color-danger)" : "white",
                    color: speaking ? "white" : "var(--color-text-primary)",
                    border: `1px solid ${speaking ? "var(--color-danger)" : "var(--color-border)"}`,
                  }}
                >
                  {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  {speaking ? "Stop" : "Narasi Suara"}
                </button>
              </div>

              <div className="p-6">
                {/* KPI row */}
                <div className="grid grid-cols-3 gap-4 mb-5">
                  <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <Clock size={18} style={{ color: "var(--color-warning)" }} />
                    <div>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Est. Delay</p>
                      <p className="font-bold font-mono">{(result.riskAssessment.estimated_delay_days as number) || 0} hari</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <DollarSign size={18} style={{ color: "var(--color-danger)" }} />
                    <div>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Financial Exposure</p>
                      <p className="font-bold font-mono">{formatRupiah((result.riskAssessment.financial_exposure as number) || 0)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                    <TrendingUp size={18} style={{ color: "var(--color-primary-500)" }} />
                    <div>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Confidence</p>
                      <p className="font-bold font-mono">{(result.riskAssessment.confidence as number) || 0}%</p>
                    </div>
                  </div>
                </div>

                {/* Reasoning */}
                <div className="p-4 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                  <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>
                    Analisis AI:
                  </p>
                  <p className="text-sm leading-relaxed">
                    {(result.riskAssessment.reasoning as string) || "—"}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Real-Time Data Sources */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2"
                style={{ color: "var(--color-text-primary)" }}>
                <Database size={20} style={{ color: "var(--color-primary-500)" }} />
                Real-Time Data Sources
              </h3>
              <div className="flex flex-wrap gap-3">
                <div className="px-3 py-2 rounded-lg text-sm font-medium border flex items-center gap-1.5" style={{ background: "var(--color-page-bg)", borderColor: "var(--color-border)", color: "var(--color-text-primary)" }}>
                  <Database size={14} /> Internal PostgreSQL
                </div>
                {result.context.weather && (
                  <a href={(result.context.weather as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-sky-50" style={{ background: "rgba(14, 165, 233, 0.1)", borderColor: "rgba(14, 165, 233, 0.2)", color: "#0284c7" }}>
                    <ExternalLink size={14} /> 🌤️ {(result.context.weather as any).ui_summary}
                  </a>
                )}
                {result.context.seismic_activity && (
                  <a href={(result.context.seismic_activity as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-red-50" style={{ background: "rgba(239, 68, 68, 0.1)", borderColor: "rgba(239, 68, 68, 0.2)", color: "#dc2626" }}>
                    <ExternalLink size={14} /> 🌋 {(result.context.seismic_activity as any).ui_summary}
                  </a>
                )}
                {result.context.logistics_calendar && (
                  <a href={(result.context.logistics_calendar as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-amber-50" style={{ background: "rgba(245, 158, 11, 0.1)", borderColor: "rgba(245, 158, 11, 0.2)", color: "#d97706" }}>
                    <ExternalLink size={14} /> 📅 {(result.context.logistics_calendar as any).ui_summary}
                  </a>
                )}
                {result.context.global_economy && (
                  <a href={(result.context.global_economy as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-emerald-50" style={{ background: "rgba(16, 185, 129, 0.1)", borderColor: "rgba(16, 185, 129, 0.2)", color: "#059669" }}>
                    <ExternalLink size={14} /> 💱 {(result.context.global_economy as any).ui_summary}
                  </a>
                )}
                {result.context.space_weather && (
                  <a href={(result.context.space_weather as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-violet-50" style={{ background: "rgba(139, 92, 246, 0.1)", borderColor: "rgba(139, 92, 246, 0.2)", color: "#7c3aed" }}>
                    <ExternalLink size={14} /> 🛰️ {(result.context.space_weather as any).ui_summary}
                  </a>
                )}
                {result.context.air_quality && (
                  <a href={(result.context.air_quality as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-slate-50" style={{ background: "rgba(100, 116, 139, 0.1)", borderColor: "rgba(100, 116, 139, 0.2)", color: "#475569" }}>
                    <ExternalLink size={14} /> 🌫️ {(result.context.air_quality as any).ui_summary}
                  </a>
                )}
                {result.context.marine_weather && (
                  <a href={(result.context.marine_weather as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-sky-50" style={{ background: "rgba(56, 189, 248, 0.1)", borderColor: "rgba(56, 189, 248, 0.2)", color: "#0369a1" }}>
                    <ExternalLink size={14} /> 🌊 {(result.context.marine_weather as any).ui_summary}
                  </a>
                )}
                {result.context.road_routing && (
                  <a href={(result.context.road_routing as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-rose-50" style={{ background: "rgba(244, 63, 94, 0.1)", borderColor: "rgba(244, 63, 94, 0.2)", color: "#e11d48" }}>
                    <ExternalLink size={14} /> 🚦 {(result.context.road_routing as any).ui_summary}
                  </a>
                )}
                {result.context.regional_crisis && (
                  <a href={(result.context.regional_crisis as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-pink-50" style={{ background: "rgba(236, 72, 153, 0.1)", borderColor: "rgba(236, 72, 153, 0.2)", color: "#db2777" }}>
                    <ExternalLink size={14} /> 📰 {(result.context.regional_crisis as any).ui_summary}
                  </a>
                )}
                {result.context.national_news && (
                  <a href={(result.context.national_news as any).source_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer hover:bg-zinc-50" style={{ background: "rgba(82, 82, 91, 0.1)", borderColor: "rgba(82, 82, 91, 0.2)", color: "#3f3f46" }}>
                    <ExternalLink size={14} /> 🗞️ {(result.context.national_news as any).ui_summary}
                  </a>
                )}
              </div>
            </motion.div>

            {/* Decision Options */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2"
                style={{ color: "var(--color-text-primary)" }}>
                <Shield size={20} style={{ color: "var(--color-primary-500)" }} />
                Opsi Keputusan
              </h3>

              {accepted && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-3 px-5 py-4 rounded-xl mb-4"
                  style={{ background: "var(--color-success-light)", border: "1px solid #bbf7d0" }}
                >
                  <CheckCircle2 size={20} style={{ color: "var(--color-success)" }} />
                  <p className="text-sm font-medium" style={{ color: "#15803d" }}>
                    Keputusan berhasil diterima! Notifikasi telah dikirim ke tim terkait.
                  </p>
                </motion.div>
              )}

              <div className="space-y-4">
                {result.options.map((option, i) => {
                  const isExpanded = expandedOption === option.id;
                  const riskStyle = riskColors[option.risk_level] || riskColors.MEDIUM;

                  return (
                    <motion.div
                      key={option.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + i * 0.15 }}
                      className={`card overflow-hidden transition-all ${i === 0 ? "ring-2" : ""}`}
                      style={i === 0 ? { borderColor: roleStamp.tint, boxShadow: `0 0 0 2px ${roleStamp.tintSoft}` } : {}}
                    >
                      <div
                        className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={() => setExpandedOption(isExpanded ? null : option.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg"
                            style={{
                              background: i === 0 ? roleStamp.tint : "var(--color-page-bg)",
                              color: i === 0 ? "white" : "var(--color-text-primary)",
                            }}>
                            {option.id}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{option.title}</h4>
                              {i === 0 && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                                  style={{ background: roleStamp.tintSoft, color: roleStamp.tint }}>
                                  RECOMMENDED
                                </span>
                              )}
                            </div>
                            <p className="text-sm mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                              {option.description}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="badge" style={{ background: riskStyle.bg, color: riskStyle.text }}>
                            {option.risk_level}
                          </span>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </div>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-5 border-t" style={{ borderColor: "var(--color-border)" }}>
                              <div className="grid grid-cols-2 gap-3 mt-4 mb-4">
                                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Biaya Tambahan</p>
                                  <p className="font-bold font-mono text-sm">{formatRupiah(option.additional_cost)}</p>
                                </div>
                                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Pengurangan Delay</p>
                                  <p className="font-bold text-sm">{option.delay_reduction}</p>
                                </div>
                                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Dampak Downstream</p>
                                  <p className="text-sm">{option.downstream_impact}</p>
                                </div>
                                <div className="p-3 rounded-lg" style={{ background: "var(--color-page-bg)" }}>
                                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>AI Confidence</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                                      <div className="h-full rounded-full"
                                        style={{
                                          width: `${option.confidence}%`,
                                          background: option.confidence > 75 ? "#22c55e" : option.confidence > 50 ? "#f59e0b" : "#ef4444",
                                        }} />
                                    </div>
                                    <span className="font-mono text-xs font-bold">{option.confidence}%</span>
                                  </div>
                                </div>
                              </div>

                              {!accepted && (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleAccept(option)}
                                    disabled={accepting !== null}
                                    className="btn btn-success flex-1"
                                  >
                                    {accepting === option.id ? (
                                      <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                      <CheckCircle2 size={16} />
                                    )}
                                    Terima Opsi {option.id}
                                  </button>
                                  <button className="btn btn-secondary">
                                    <XCircle size={16} />
                                    Tolak
                                  </button>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Voice Narrative */}
            {result.narrativeText && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="card p-5"
              >
                <div className="flex items-center gap-3 mb-3">
                  <Volume2 size={18} style={{ color: "var(--color-primary-500)" }} />
                  <h4 className="font-semibold text-sm">Voice Narrative (TTS)</h4>
                </div>
                <div className="p-4 rounded-lg text-sm italic leading-relaxed"
                  style={{ background: "var(--color-page-bg)", color: "var(--color-text-secondary)" }}>
                  "{result.narrativeText}"
                </div>
                <button
                  onClick={() => handleSpeak(result.narrativeText)}
                  className="btn btn-primary btn-sm mt-3"
                >
                  {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  {speaking ? "Stop" : "Dengarkan Narasi"}
                </button>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
