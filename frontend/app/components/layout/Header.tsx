import { useState, useEffect, useRef } from "react";
import { Bell, X, Check, CheckCheck, ChevronDown, Zap } from "lucide-react";
import { api } from "~/lib/api";
import type { Notification } from "~/types";
import { useAuth } from "~/hooks/useAuth";

const demoAccounts = [
  { name: "Budi Santoso", email: "admin@nexus.co.id", pass: "admin123", role: "ADMIN", label: "👔 Executive Admin" },
  { name: "Rini Wulandari", email: "rini@nexus.co.id", pass: "ops123", role: "OPS_MANAGER", label: "🗺️ Ops Manager" },
  { name: "Agus Prasetyo", email: "agus@nexus.co.id", pass: "warehouse123", role: "WAREHOUSE_SUPERVISOR", label: "🏭 Warehouse" },
  { name: "Joko Widodo", email: "joko@carrier.co.id", pass: "carrier123", role: "CARRIER", label: "🚛 Carrier" },
];

const roleBadgeStyle: Record<string, { bg: string; text: string }> = {
  ADMIN: { bg: "rgba(168,85,247,0.12)", text: "#c084fc" },
  OPS_MANAGER: { bg: "rgba(99,102,241,0.12)", text: "#818cf8" },
  WAREHOUSE_SUPERVISOR: { bg: "rgba(245,158,11,0.12)", text: "#fbbf24" },
  CARRIER: { bg: "rgba(34,197,94,0.12)", text: "#4ade80" },
};

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const { user } = useAuth();
  const [notifCount, setNotifCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user?.id) {
      api.getNotificationCount(user.id).then((d) => setNotifCount(d.count)).catch(() => {});
    }
  }, [user?.id]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setShowSwitcher(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function openNotifications() {
    setShowNotifs(!showNotifs);
    if (!showNotifs && user) {
      try {
        const notifs = await api.getNotifications(user.id);
        setNotifications(notifs);
      } catch {}
    }
  }

  async function markRead(id: string) {
    try {
      await api.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setNotifCount((c) => Math.max(0, c - 1));
    } catch {}
  }

  async function markAllRead() {
    if (!user) return;
    try {
      await api.markAllRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setNotifCount(0);
    } catch {}
  }

  async function handleFastRoleSwitch(account: (typeof demoAccounts)[0]) {
    setSwitching(account.role);
    try {
      const res = await api.login(account.email, account.pass);
      localStorage.setItem("nexus_token", res.accessToken);
      localStorage.setItem("nexus_user", JSON.stringify(res.user));
      // Redirect based on role
      const defaultRoutes: Record<string, string> = {
        ADMIN: "/dashboard",
        OPS_MANAGER: "/dashboard",
        WAREHOUSE_SUPERVISOR: "/inventory",
        CARRIER: "/incidents",
      };
      window.location.href = defaultRoutes[account.role] || "/dashboard";
    } catch {
      setSwitching(null);
    }
  }

  const roleBadge = roleBadgeStyle[user?.role || "ADMIN"] || roleBadgeStyle.ADMIN!;

  return (
    <header
      className="flex items-center justify-between px-8 py-4 border-b sticky top-0 z-40"
      style={{ borderColor: "var(--color-border)", background: "white" }}
    >
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Demo Role Switcher */}
        <div className="relative" ref={switcherRef}>
          <button
            onClick={() => setShowSwitcher(!showSwitcher)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all hover:shadow-sm"
            style={{
              background: roleBadge.bg,
              borderColor: roleBadge.text + "40",
              color: roleBadge.text,
            }}
            id="role-switcher-btn"
            title="Demo: Ganti persona"
          >
            <Zap size={12} />
            <span className="hidden sm:inline">Demo Persona</span>
            <ChevronDown size={12} className={`transition-transform ${showSwitcher ? "rotate-180" : ""}`} />
          </button>

          {showSwitcher && (
            <div
              className="absolute right-0 top-10 w-56 rounded-xl shadow-2xl border z-50 overflow-hidden"
              style={{ background: "#0f172a", borderColor: "rgba(255,255,255,0.1)" }}
            >
              <div className="px-3 py-2 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                  Ganti Role Demo
                </p>
              </div>
              {demoAccounts.map((acc) => {
                const bs = roleBadgeStyle[acc.role] || roleBadgeStyle.ADMIN!;
                const isActive = user?.role === acc.role;
                const isLoading = switching === acc.role;
                return (
                  <button
                    key={acc.role}
                    onClick={() => handleFastRoleSwitch(acc)}
                    disabled={isActive || !!switching}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-white/5 disabled:opacity-50"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{acc.label}</p>
                      <p className="text-[10px] font-mono" style={{ color: bs.text }}>{acc.email}</p>
                    </div>
                    {isActive && <Check size={14} style={{ color: bs.text }} />}
                    {isLoading && (
                      <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" style={{ color: bs.text }}>
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={openNotifications}
            className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
            id="notification-bell"
          >
            <Bell size={20} style={{ color: "var(--color-text-secondary)" }} />
            {notifCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold text-white"
                style={{ background: "var(--color-danger)" }}
              >
                {notifCount > 9 ? "9+" : notifCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              className="absolute right-0 top-12 w-96 max-h-[480px] overflow-y-auto rounded-xl shadow-2xl border animate-fade-in z-50"
              style={{ background: "white", borderColor: "var(--color-border)" }}
            >
              <div
                className="flex items-center justify-between px-4 py-3 border-b"
                style={{ borderColor: "var(--color-border)" }}
              >
                <h3 className="font-semibold text-sm">Notifikasi</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={markAllRead}
                    className="text-xs flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100"
                    style={{ color: "var(--color-primary-500)" }}
                  >
                    <CheckCheck size={14} /> Baca semua
                  </button>
                  <button onClick={() => setShowNotifs(false)} className="p-1 rounded hover:bg-gray-100">
                    <X size={14} />
                  </button>
                </div>
              </div>

              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center" style={{ color: "var(--color-text-muted)" }}>
                  <Bell size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Tidak ada notifikasi</p>
                </div>
              ) : (
                <div>
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`flex gap-3 px-4 py-3 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                        !n.isRead ? "bg-primary-50/30" : ""
                      }`}
                      style={{ borderColor: "#f1f5f9" }}
                      onClick={() => !n.isRead && markRead(n.id)}
                    >
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${!n.isRead ? "font-semibold" : ""}`}>{n.title}</p>
                        <p
                          className="text-xs mt-0.5 truncate"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {n.message}
                        </p>
                        <p className="text-[10px] mt-1" style={{ color: "var(--color-text-muted)" }}>
                          {new Date(n.createdAt).toLocaleString("id-ID")}
                        </p>
                      </div>
                      {!n.isRead && (
                        <div className="mt-1">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ background: "var(--color-primary-500)" }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Info */}
        {user && (
          <div
            className="flex items-center gap-3 pl-3 border-l"
            style={{ borderColor: "var(--color-border)" }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)" }}
            >
              {user.name.charAt(0)}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                {user.name}
              </p>
              <p className="text-[11px]" style={{ color: "var(--color-text-muted)" }}>
                {user.role.replace("_", " ")}
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
