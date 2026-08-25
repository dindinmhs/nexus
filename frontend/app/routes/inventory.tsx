import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package, AlertTriangle, ArrowRightLeft, Trash2, Search,
  Filter, ChevronDown, BarChart3, Warehouse, BrainCircuit, Sparkles, X, Plus, Edit2, Loader2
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
  const [nodes, setNodes] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<"table" | "warehouse">("table");
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceList, setAdviceList] = useState<any[] | null>(null);

  // CRUD States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Inventory | null>(null);
  const [formData, setFormData] = useState({
    sku: "",
    productName: "",
    nodeId: "",
    currentStock: 0,
    safetyStock: 0,
  });
  const [saving, setSaving] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.getInventory().catch(() => []),
      api.getInventorySummary().catch(() => []),
      api.getNodes().catch(() => [])
    ]).then(([inv, sum, nds]) => {
      setInventory(inv);
      setSummary(sum);
      setNodes(nds.filter((n: any) => n.type === "DISTRIBUTION_CENTER" || n.type === "MANUFACTURER"));
      setLoading(false);
    });
  };

  useEffect(() => {
    const token = localStorage.getItem("nexus_token");
    if (!token) { navigate("/login"); return; }
    loadData();
  }, [navigate]);

  const handleOpenModal = (item?: Inventory) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        sku: item.sku,
        productName: item.productName,
        nodeId: item.nodeId,
        currentStock: item.currentStock,
        safetyStock: item.safetyStock,
      });
    } else {
      setEditingItem(null);
      setFormData({ sku: "", productName: "", nodeId: nodes[0]?.id || "", currentStock: 0, safetyStock: 0 });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await api.updateInventory(editingItem.id, formData);
      } else {
        await api.createInventory(formData);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      console.error("Save error", err);
      alert("Failed to save inventory.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this SKU?")) return;
    try {
      await api.deleteInventory(id);
      loadData();
    } catch (err) {
      console.error("Delete error", err);
      alert("Failed to delete inventory.");
    }
  };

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
          </div>

          <div className="flex gap-3">
            <button onClick={() => navigate("/map?mode=copilot")} className="btn flex items-center gap-2 px-5 font-bold shadow-md transition-transform hover:scale-105" style={{ background: "var(--port-blue)", color: "white", borderRadius: "999px" }}>
              <BrainCircuit size={16} /> Buka AI Copilot di Peta
            </button>
            <button onClick={() => handleOpenModal()} className="btn btn-primary text-sm flex items-center gap-2">
              <Plus size={16} /> Tambah SKU Baru
            </button>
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
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12">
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
                        <td className="text-right">
                          <button onClick={() => handleOpenModal(item)} className="p-1.5 text-gray-500 hover:text-indigo-600 rounded">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDelete(item.id)} className="p-1.5 text-gray-500 hover:text-red-600 rounded ml-1">
                            <Trash2 size={16} />
                          </button>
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

      {/* CRUD Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="modal-backdrop">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="modal-content max-w-md"
            >
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-lg font-bold">{editingItem ? "Edit SKU" : "Tambah SKU Baru"}</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>
              <form onSubmit={handleSave}>
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Gudang / Node</label>
                    <select
                      className="input w-full"
                      value={formData.nodeId}
                      onChange={(e) => setFormData({ ...formData, nodeId: e.target.value })}
                      required
                    >
                      {nodes.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">SKU Code</label>
                    <input
                      type="text"
                      className="input w-full font-mono"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      required
                      placeholder="e.g. PRD-001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
                    <input
                      type="text"
                      className="input w-full"
                      value={formData.productName}
                      onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Stok Saat Ini</label>
                      <input
                        type="number"
                        className="input w-full font-mono"
                        value={formData.currentStock}
                        onChange={(e) => setFormData({ ...formData, currentStock: parseInt(e.target.value) || 0 })}
                        required
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Safety Stock</label>
                      <input
                        type="number"
                        className="input w-full font-mono"
                        value={formData.safetyStock}
                        onChange={(e) => setFormData({ ...formData, safetyStock: parseInt(e.target.value) || 0 })}
                        required
                        min="0"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">Batal</button>
                  <button type="submit" disabled={saving} className="btn btn-primary min-w-[100px]">
                    {saving ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Simpan"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
