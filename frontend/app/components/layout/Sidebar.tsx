import { NavLink, useLocation } from "react-router";
import {
  LayoutDashboard,
  Map,
  BrainCircuit,
  Package,
  AlertTriangle,
  BarChart3,
  FlaskConical,
  LogOut,
  Truck,
  Building2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "~/hooks/useAuth";

interface NavConfig {
  to: string;
  icon: React.ElementType;
  label: string;
  badge?: string;
  allowedRoles: string[];
}

const allNavItems: NavConfig[] = [
  {
    to: "/dashboard",
    icon: LayoutDashboard,
    label: "Command Center",
    allowedRoles: ["ADMIN", "OPS_MANAGER"],
  },
  {
    to: "/map",
    icon: Map,
    label: "Supply Chain Map",
    allowedRoles: ["ADMIN", "OPS_MANAGER", "WAREHOUSE_SUPERVISOR", "CARRIER"],
  },
  {
    to: "/copilot",
    icon: BrainCircuit,
    label: "AI Copilot",
    badge: "Multi-Agent",
    allowedRoles: ["ADMIN", "OPS_MANAGER"],
  },
  {
    to: "/inventory",
    icon: Package,
    label: "Inventory Hub",
    allowedRoles: ["ADMIN", "OPS_MANAGER", "WAREHOUSE_SUPERVISOR"],
  },
  {
    to: "/incidents",
    icon: AlertTriangle,
    label: "Incidents",
    allowedRoles: ["ADMIN", "OPS_MANAGER", "WAREHOUSE_SUPERVISOR", "CARRIER"],
  },
  {
    to: "/analytics",
    icon: BarChart3,
    label: "Analytics",
    allowedRoles: ["ADMIN", "OPS_MANAGER"],
  },
  {
    to: "/simulator",
    icon: FlaskConical,
    label: "What-If Simulator",
    allowedRoles: ["ADMIN", "OPS_MANAGER"],
  },
];

const roleBadgeConfig: Record<string, { label: string; bg: string; text: string; icon: React.ElementType }> = {
  ADMIN: { label: "Executive Admin", bg: "rgba(168, 85, 247, 0.15)", text: "#c084fc", icon: ShieldCheck },
  OPS_MANAGER: { label: "Ops Manager", bg: "rgba(99, 102, 241, 0.15)", text: "#818cf8", icon: BrainCircuit },
  WAREHOUSE_SUPERVISOR: { label: "Supervisor", bg: "rgba(245, 158, 11, 0.15)", text: "#fbbf24", icon: Building2 },
  CARRIER: { label: "Carrier Partner", bg: "rgba(34, 197, 94, 0.15)", text: "#4ade80", icon: Truck },
};

export function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();

  const userRole = user?.role || "OPS_MANAGER";
  const visibleNavs = allNavItems.filter((nav) => nav.allowedRoles.includes(userRole));
  const roleBadge = roleBadgeConfig[userRole] || roleBadgeConfig.OPS_MANAGER!;
  const RoleIcon = roleBadge.icon;

  return (
    <aside
      className="fixed left-0 top-0 bottom-0 w-[264px] flex flex-col z-50 shadow-2xl border-r border-white/5"
      style={{ background: "linear-gradient(180deg, #0b0f19 0%, #0f172a 100%)" }}
    >
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
          <img src="/logo.png" alt="NEXUS" className="h-6 w-6 object-contain" onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }} />
          <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse" />
        </div>
        <div>
          <h1 className="text-white font-bold text-lg tracking-tight flex items-center gap-1.5">
            NEXUS{" "}
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
              v2.0
            </span>
          </h1>
          <p className="text-slate-400 text-[10px] font-semibold tracking-wider uppercase">
            Supply Chain AI
          </p>
        </div>
      </div>

      {/* Active Persona Chip */}
      <div className="px-4 py-3 border-b border-white/5">
        <div
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-white/5"
          style={{ background: roleBadge.bg }}
        >
          <RoleIcon size={16} style={{ color: roleBadge.text }} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate text-white">{user?.name || "User"}</p>
            <p className="text-[10px] font-mono tracking-wide" style={{ color: roleBadge.text }}>
              {roleBadge.label}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto">
        {visibleNavs.map((item) => {
          const isActive =
            location.pathname === item.to ||
            location.pathname.startsWith(item.to + "/");
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${
                isActive
                  ? "bg-indigo-600/20 text-white border border-indigo-500/30 shadow-inner"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <item.icon
                size={18}
                strokeWidth={isActive ? 2.2 : 1.8}
                className={`transition-colors ${
                  isActive ? "text-indigo-400" : "text-slate-400 group-hover:text-white"
                }`}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/20">
                  {item.badge}
                </span>
              )}
              {isActive && (
                <div className="w-1.5 h-4 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-white/10">
        <button
          onClick={logout}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-300/80 hover:text-rose-200 hover:bg-rose-500/10 border border-rose-500/10 transition-all w-full"
        >
          <LogOut size={15} />
          <span>Keluar Sesi</span>
        </button>
      </div>
    </aside>
  );
}
