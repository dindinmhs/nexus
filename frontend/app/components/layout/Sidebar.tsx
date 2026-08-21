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
} from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Command Center" },
  { to: "/map", icon: Map, label: "Supply Chain Map" },
  { to: "/copilot", icon: BrainCircuit, label: "AI Copilot" },
  { to: "/inventory", icon: Package, label: "Inventory" },
  { to: "/incidents", icon: AlertTriangle, label: "Incidents" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/simulator", icon: FlaskConical, label: "Simulator" },
];

export function Sidebar() {
  const location = useLocation();

  function handleLogout() {
    localStorage.removeItem("nexus_token");
    localStorage.removeItem("nexus_user");
    window.location.href = "/login";
  }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[260px] flex flex-col z-50"
      style={{ background: "var(--color-sidebar-bg)" }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <img src="/logo.png" alt="NEXUS" className="h-9 w-9 object-contain" />
        <div>
          <h1 className="text-white font-bold text-lg tracking-tight">NEXUS</h1>
          <p className="text-white/40 text-[10px] font-medium tracking-widest uppercase">Supply Chain AI</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + "/");
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={() =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-primary-500/15 text-white shadow-sm"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <item.icon size={18} strokeWidth={isActive ? 2.2 : 1.8}
                style={isActive ? { color: "#818cf8" } : {}} />
              <span>{item.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full"
                  style={{ background: "#818cf8" }} />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User & Logout */}
      <div className="px-3 pb-4 border-t border-white/10 pt-4">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-white/50 hover:text-white hover:bg-white/5 transition-all w-full"
        >
          <LogOut size={18} strokeWidth={1.8} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
