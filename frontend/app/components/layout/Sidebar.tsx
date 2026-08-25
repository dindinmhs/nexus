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
import { getRoleStampTheme } from "~/lib/roleTheme";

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
    to: "/map?mode=copilot",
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
    to: "/map?mode=simulator",
    icon: FlaskConical,
    label: "What-If Simulator",
    allowedRoles: ["ADMIN", "OPS_MANAGER"],
  },
];

const roleBadgeConfig: Record<string, { icon: React.ElementType }> = {
  ADMIN: { icon: ShieldCheck },
  OPS_MANAGER: { icon: BrainCircuit },
  WAREHOUSE_SUPERVISOR: { icon: Building2 },
  CARRIER: { icon: Truck },
};

export function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();

  const userRole = user?.role || "OPS_MANAGER";
  const visibleNavs = allNavItems.filter((nav) => nav.allowedRoles.includes(userRole));
  const roleBadge = roleBadgeConfig[userRole] || roleBadgeConfig.OPS_MANAGER!;
  const roleStamp = getRoleStampTheme(userRole);
  const RoleIcon = roleBadge.icon;

  return (
    <aside
      className="fixed left-0 top-0 bottom-0 w-[264px] flex flex-col z-50 border-r"
      style={{ background: "var(--paper)", borderColor: "var(--kraft-line)" }}
    >
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b" style={{ borderColor: "var(--kraft-line)" }}>
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl" style={{ background: "var(--ink)" }}>
          <img src="/logo.png" alt="NEXUS" className="h-6 w-6 object-contain" />
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-tight flex items-center gap-1.5" style={{ color: "var(--ink)", fontFamily: "var(--font-display)" }}>
            NEXUS
            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono" style={{ background: "var(--kraft-line)", color: "var(--ink)" }}>
              v2.0
            </span>
          </h1>
          <p className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: "#6B7169" }}>
            Supply Chain AI
          </p>
        </div>
      </div>

      {/* Active Persona Chip */}
      <div className="px-4 py-3">
        <div
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg"
          style={{ background: roleStamp.tintSoft, borderBottom: "2px dashed rgba(30,36,34,0.18)" }}
        >
          <RoleIcon size={16} style={{ color: roleStamp.tint }} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate" style={{ color: "var(--ink)" }}>{user?.name || "User"}</p>
            <p className="text-[10px] font-mono tracking-wide" style={{ color: roleStamp.tint }}>
              {roleStamp.label}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 py-2 px-3 space-y-1.5 overflow-y-auto">
        {visibleNavs.map((item) => {
          const itemPath = item.to.split("?")[0];
          const itemSearch = item.to.includes("?") ? "?" + item.to.split("?")[1] : "";
          const isActive = item.to.includes("?")
            ? location.pathname === itemPath && location.search === itemSearch
            : location.pathname === item.to || location.pathname.startsWith(item.to + "/");
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 group relative"
              style={{
                background: isActive ? roleStamp.tintSoft : "transparent",
                color: isActive ? "var(--ink)" : "#5B6159",
              }}
            >
              <item.icon
                size={18}
                strokeWidth={isActive ? 2.2 : 1.8}
                style={{ color: isActive ? roleStamp.tint : "#8A8F86" }}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span
                  className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: roleStamp.tintSoft, color: roleStamp.tint }}
                >
                  {item.badge}
                </span>
              )}
              {isActive && (
                <div className="w-1 h-4 rounded-full" style={{ background: roleStamp.tint }} />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t" style={{ borderColor: "var(--kraft-line)" }}>
        <button
          onClick={logout}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors w-full"
          style={{ color: "var(--manifest-red)", background: "transparent", border: "1px solid rgba(178,58,47,0.25)" }}
        >
          <LogOut size={15} />
          <span>Keluar Sesi</span>
        </button>
      </div>
    </aside>
  );
}
