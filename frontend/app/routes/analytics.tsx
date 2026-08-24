import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import { BarChart3, TrendingUp, Truck, AlertTriangle, Package } from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  Area, AreaChart,
} from "recharts";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6"];

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const [otdTrend, setOtdTrend] = useState<Array<{ date: string; otdRate: number; totalShipments: number; onTime: number }>>([]);
  const [incidentFreq, setIncidentFreq] = useState<Array<{ type: string; label: string; count: number }>>([]);
  const [invDist, setInvDist] = useState<Array<{ status: string; count: number }>>([]);
  const [carrierPerf, setCarrierPerf] = useState<Array<{ id: string; name: string; onTimeRatePct: number; actualRate: number; totalShipments: number; vehicleCount: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getOTDTrend().catch(() => []),
      api.getIncidentFrequency().catch(() => []),
      api.getInventoryDistribution().catch(() => []),
      api.getCarrierPerformance().catch(() => []),
    ]).then(([otd, inc, inv, car]) => {
      setOtdTrend(otd);
      setIncidentFreq(inc);
      setInvDist(inv);
      setCarrierPerf(car);
      setLoading(false);
    });
  }, [navigate]);

  const invColors: Record<string, string> = {
    NORMAL: "#22c55e",
    CRITICAL: "#ef4444",
    OVERSTOCK: "#f59e0b",
  };

  return (
    <div className="page-enter">
      <Header title="Analytics" subtitle="Analisis performa supply chain secara mendalam" />

      <div className="p-8">
        <div className="grid grid-cols-2 gap-6">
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
