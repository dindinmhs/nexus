import { Outlet, useNavigate } from "react-router";
import { useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { useAuth } from "~/hooks/useAuth";

// Halaman default per role setelah login
const defaultRoutes: Record<string, string> = {
  ADMIN: "/dashboard",
  OPS_MANAGER: "/dashboard",
  WAREHOUSE_SUPERVISOR: "/inventory",
  CARRIER: "/incidents",
};

// Route yang diizinkan per role
const allowedRoutes: Record<string, string[]> = {
  ADMIN: ["/dashboard", "/map", "/copilot", "/incidents", "/analytics", "/simulator", "/inventory"],
  OPS_MANAGER: ["/dashboard", "/map", "/copilot", "/incidents", "/simulator", "/inventory"],
  WAREHOUSE_SUPERVISOR: ["/inventory", "/map", "/incidents"],
  CARRIER: ["/map", "/incidents"],
};

export function AppLayout() {
  const navigate = useNavigate();
  const { user, loaded } = useAuth();

  useEffect(() => {
    if (!loaded) return;

    const token = localStorage.getItem("nexus_token");
    if (!token || !user) {
      navigate("/login");
      return;
    }

    // Redirect jika user mencoba akses route yang tidak diizinkan
    const role = user.role;
    const currentPath = window.location.pathname;
    const allowed = allowedRoutes[role] || [];
    const isAllowed = allowed.some((r) => currentPath === r || currentPath.startsWith(r + "/"));

    if (!isAllowed) {
      navigate(defaultRoutes[role] || "/login");
    }
  }, [loaded, user, navigate]);

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--color-page-bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-indigo-500" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-slate-400">Memuat sesi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--color-page-bg)" }}>
      <Sidebar />
      <main className="ml-[264px] min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
