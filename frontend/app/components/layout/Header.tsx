import { useState, useEffect, useRef } from "react";
import { Bell, X, Check, CheckCheck } from "lucide-react";
import { api } from "~/lib/api";
import type { Notification } from "~/types";

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const [notifCount, setNotifCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [user, setUser] = useState<{ id: string; name: string; role: string } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("nexus_user");
      if (stored) {
        const u = JSON.parse(stored);
        setUser(u);
        api.getNotificationCount(u.id).then((d) => setNotifCount(d.count)).catch(() => {});
      }
    } catch {}
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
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

  const roleLabels: Record<string, string> = {
    ADMIN: "Administrator",
    OPS_MANAGER: "Operations Manager",
    WAREHOUSE_SUPERVISOR: "Warehouse Supervisor",
    CARRIER: "Carrier Partner",
  };

  return (
    <header className="flex items-center justify-between px-8 py-4 border-b"
      style={{ borderColor: "var(--color-border)", background: "white" }}>
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>{title}</h2>
        {subtitle && <p className="text-sm mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={openNotifications}
            className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
            id="notification-bell"
          >
            <Bell size={20} style={{ color: "var(--color-text-secondary)" }} />
            {notifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold text-white"
                style={{ background: "var(--color-danger)" }}>
                {notifCount > 9 ? "9+" : notifCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifs && (
            <div className="absolute right-0 top-12 w-96 max-h-[480px] overflow-y-auto rounded-xl shadow-2xl border animate-fade-in z-50"
              style={{ background: "white", borderColor: "var(--color-border)" }}>
              <div className="flex items-center justify-between px-4 py-3 border-b"
                style={{ borderColor: "var(--color-border)" }}>
                <h3 className="font-semibold text-sm">Notifikasi</h3>
                <div className="flex items-center gap-2">
                  <button onClick={markAllRead}
                    className="text-xs flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100"
                    style={{ color: "var(--color-primary-500)" }}>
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
                        <p className="text-xs mt-0.5 truncate" style={{ color: "var(--color-text-secondary)" }}>
                          {n.message}
                        </p>
                        <p className="text-[10px] mt-1" style={{ color: "var(--color-text-muted)" }}>
                          {new Date(n.createdAt).toLocaleString("id-ID")}
                        </p>
                      </div>
                      {!n.isRead && (
                        <div className="mt-1">
                          <div className="w-2 h-2 rounded-full" style={{ background: "var(--color-primary-500)" }} />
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
          <div className="flex items-center gap-3 pl-4 border-l" style={{ borderColor: "var(--color-border)" }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)" }}>
              {user.name.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>{user.name}</p>
              <p className="text-[11px]" style={{ color: "var(--color-text-muted)" }}>{roleLabels[user.role] || user.role}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
