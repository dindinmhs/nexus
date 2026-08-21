import { Outlet } from "react-router";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  return (
    <div className="min-h-screen" style={{ background: "var(--color-page-bg)" }}>
      <Sidebar />
      <main className="ml-[260px] min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
