import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package, AlertTriangle, ArrowRightLeft, Trash2, Search,
  Filter, ChevronDown, BarChart3, Warehouse, BrainCircuit, Sparkles, X,
} from "lucide-react";
import { Header } from "~/components/layout/Header";
import { api } from "~/lib/api";
import { useAuth } from "~/hooks/useAuth";
import { getRoleStampTheme } from "~/lib/roleTheme";
import type { Inventory } from "~/types";

export default function InventoryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const roleStamp = getRoleStampTheme(user?.role || "WAREHOUSE_SUPERVISOR");
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [summary, setSummary] = useState<Array<{
    nodeId: string; nodeName: string; capacity: number; currentLoad: number;
    utilizationPct: number; totalItems: number; criticalCount: number;
    normalCount: number; overstockCount: number;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<"table" | "warehouse">("warehouse");
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceList, setAdviceList] = useState<any[] | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }

    Promise.all([
      api.getInventory().catch(() => []),
      api.getInventorySummary().catch(() => []),
    ]).then(([inv, sum]) => {
      setInventory(inv);
      setSummary(sum);
      setLoading(false);
    });
  }, [navigate]);

  const filtered = inventory.filter((item) => {
    if (filterStatus && item.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return item.sku.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        item.node.name.toLowerCase().includes(q);
    }
    return true;
  });

  const statusIcon: Record<string, { icon: typeof AlertTriangle; color: string }> = {
    CRITICAL: { icon: AlertTriangle, color: "var(--manifest-red)" },
    NORMAL: { icon: Package, color: "var(--yard-green)" },
    OVERSTOCK: { icon: ArrowRightLeft, color: "var(--mimeo-violet)" },
  };

  const criticalCount = inventory.filter((i) => i.status === "CRITICAL").length;
  const normalCount = inventory.filter((i) => i.status === "NORMAL").length;
  const overstockCount = inventory.filter((i) => i.status === "OVERSTOCK").length;

  return (
    <div className="page-enter">
      <Header title="Inventory Management" subtitle="Monitoring stok dan kapasitas gudang real-time" />

      <div className="p-8">
        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-5 mb-8">
          {[
            { label: "Total SKU", value: inventory.length, icon: Package, color: "#6366f1", bg: "#eef2ff" },
            { label: "Critical", value: criticalCount, icon: AlertTriangle, color: "var(--manifest-red)", bg: "#f7e3e1" },
            { label: "Normal", value: normalCount, icon: Package, color: "var(--yard-green)", bg: "#e2efe6" },
            { label: "Overstock", value: overstockCount, icon: ArrowRightLeft, color: "var(--mimeo-violet)", bg: "#ece8f1" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="card p-5 card-interactive cursor-pointer"
              onClick={() => setFilterStatus(stat.label === "Total SKU" ? "" : stat.label.toUpperCase())}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: stat.bg }}>
                  <stat.icon size={18} style={{ color: stat.color }} />
                </div>
                <span className="text-sm font-medium" style={{ color: "var(--color-text-secondary)" }}>{stat.label}</span>
              </div>
              {loading ? (
                <div className="skeleton h-8 w-16" />
              ) : (
                <p className="text-2xl font-bold font-mono">{stat.value}</p>
              )}
            </motion.div>
          ))}
        </div>

        {/* View Toggle & Filters */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex gap-2">
            <button onClick={() => setView("warehouse")}
              className={`btn btn-sm ${view === "warehouse" ? "btn-primary" : "btn-secondary"}`}>
              <Warehouse size={14} /> Warehouse View
            </button>
            <button onClick={() => setView("table")}
              className={`btn btn-sm ${view === "table" ? "btn-primary" : "btn-secondary"}`}>
              <BarChart3 size={14} /> Table View
            </button>
            <button
              onClick={async () => {
                setAdviceLoading(true);
                try {
                  const res = await api.inventoryAdvice();
                  setAdviceList(res.recommendations || []);
                } catch {
                  setAdviceList([]);
                } finally {
                  setAdviceLoading(false);
                }
              }}
              disabled={adviceLoading}
              className="btn btn-sm"
              style={{ background: roleStamp.tint, color: "white" }}
            >
              {adviceLoading ? (
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : <Sparkles size={14} />}
              AI Rebalancing Advisor
            </button>
          </div>

          <div className="flex gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--color-text-muted)" }} />
              <input
                type="text"
                placeholder="Cari SKU, produk, gudang..."
                className="input pl-9"
                style={{ width: 280 }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select className="input" style={{ width: 160 }} value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="CRITICAL">Critical</option>
              <option value="NORMAL">Normal</option>
              <option value="OVERSTOCK">Overstock</option>
            </select>
          </div>
        </div>

        {/* AI Inventory Rebalancing Recommendations */}
        <AnimatePresence>
          {adviceList && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="card p-6 mb-8 border-indigo-500/30"
              style={{ background: "var(--paper)", border: "1px solid var(--kraft-line)", borderLeft: `3px solid ${roleStamp.tint}` }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg" style={{ background: roleStamp.tintSoft, color: roleStamp.tint }}>
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm" style={{ color: "var(--color-text-primary)" }}>
                      AI Rebalancing & Stock Transfer Advice
                    </h3>
                    <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                      Rekomendasi pemindahan stok surplus antar-fasilitas untuk mencegah stockout
                    </p>
                  </div>
                </div>
                <button onClick={() => setAdviceList(null)} className="p-1 rounded hover:bg-gray-200">
                  <X size={16} />
                </button>
              </div>

              {adviceList.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Semua stok gudang dalam batas aman. Belum ada kebutuhan rebalance mendesak.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {adviceList.map((rec: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs font-bold" style={{ color: roleStamp.tint }}>{rec.sku || rec.productName}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                          {rec.urgency || "HIGH PRIORITY"}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 mb-1">{rec.recommendation || rec.action}</p>
                      <p className="text-xs text-slate-500">{rec.rationale || rec.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Warehouse View */}
        {view === "warehouse" && (
          <div className="grid grid-cols-3 gap-5">
            {summary.map((wh, i) => (
              <motion.div
                key={wh.nodeId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="card p-5"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                      style={{ background: "#eef2ff" }}>
                      <Warehouse size={18} style={{ color: "#6366f1" }} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">{wh.nodeName}</h4>
                      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{wh.totalItems} SKU</p>
                    </div>
                  </div>
                  {wh.criticalCount > 0 && (
                    <span className="badge badge-critical text-[10px]">{wh.criticalCount} Critical</span>
                  )}
                </div>

                {/* Utilization Bar */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: "var(--color-text-secondary)" }}>Utilisasi Kapasitas</span>
                    <span className="font-mono font-semibold">{wh.utilizationPct}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(wh.utilizationPct, 100)}%` }}
                      transition={{ delay: 0.3 + i * 0.1, duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{
                        background: wh.utilizationPct > 90 ? "#ef4444" :
                          wh.utilizationPct > 75 ? "#f59e0b" : "#6366f1",
                      }}
                    />
                  </div>
                </div>

                {/* Stock distribution mini-bar */}
                <div className="flex gap-1 mt-3">
                  {wh.normalCount > 0 && (
                    <div className="h-1.5 rounded-full" style={{
                      background: "#22c55e",
                      width: `${(wh.normalCount / wh.totalItems) * 100}%`,
                    }} />
                  )}
                  {wh.overstockCount > 0 && (
                    <div className="h-1.5 rounded-full" style={{
                      background: "#f59e0b",
                      width: `${(wh.overstockCount / wh.totalItems) * 100}%`,
                    }} />
                  )}
                  {wh.criticalCount > 0 && (
                    <div className="h-1.5 rounded-full" style={{
                      background: "#ef4444",
                      width: `${(wh.criticalCount / wh.totalItems) * 100}%`,
                    }} />
                  )}
                </div>
                <div className="flex gap-3 mt-2 text-[10px]" style={{ color: "var(--color-text-muted)" }}>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> Normal: {wh.normalCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" /> Over: {wh.overstockCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Critical: {wh.criticalCount}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Table View */}
        {view === "table" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="table-container"
          >
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Produk</th>
                  <th>Gudang</th>
                  <th>Stok Saat Ini</th>
                  <th>Safety Stock</th>
                  <th>Status</th>
                  <th>Level</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12">
                      <Package size={32} className="mx-auto mb-2 opacity-20" />
                      <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Tidak ada item ditemukan</p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const stockPct = item.safetyStock > 0
                      ? Math.round((item.currentStock / item.safetyStock) * 100)
                      : 100;
                    const IconComp = statusIcon[item.status]?.icon || Package;

                    return (
                      <tr key={item.id}>
                        <td className="font-mono text-xs font-semibold"
                          style={{ color: "var(--color-primary-500)" }}>{item.sku}</td>
                        <td className="text-sm font-medium">{item.productName}</td>
                        <td className="text-sm">{item.node.name}</td>
                        <td className="font-mono font-semibold">{item.currentStock.toLocaleString()}</td>
                        <td className="font-mono text-sm" style={{ color: "var(--color-text-secondary)" }}>
                          {item.safetyStock.toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={`stamp-badge ${item.status === "CRITICAL" ? "stamp-critical" : item.status === "NORMAL" ? "stamp-normal" : "stamp-overstock"}`}
                            title={item.status}
                          >
                            <IconComp size={10} />
                            {item.status}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                              <div className="h-full rounded-full" style={{
                                width: `${Math.min(stockPct, 200)}%`,
                                background: stockPct < 50 ? "#ef4444" : stockPct < 100 ? "#f59e0b" : "#22c55e",
                              }} />
                            </div>
                            <span className="text-xs font-mono">{stockPct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </motion.div>
        )}
      </div>
    </div>
  );
}
