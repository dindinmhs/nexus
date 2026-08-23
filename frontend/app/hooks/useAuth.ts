// useAuth — hook untuk mendapatkan user yang sedang login dari localStorage
import { useState, useEffect } from "react";
import type { User } from "~/types";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("nexus_user");
      if (raw) {
        setUser(JSON.parse(raw) as User);
      }
    } catch {
      // ignore parse errors
    }
    setLoaded(true);
  }, []);

  const isAdmin = user?.role === "ADMIN";
  const isOpsManager = user?.role === "OPS_MANAGER";
  const isWarehouseSupervisor = user?.role === "WAREHOUSE_SUPERVISOR";
  const isCarrier = user?.role === "CARRIER";
  const isGlobalViewer = isAdmin || isOpsManager;
  const canTriggerAI = isAdmin || isOpsManager;
  const canSeeFinancials = isAdmin || isOpsManager;

  function logout() {
    localStorage.removeItem("nexus_token");
    localStorage.removeItem("nexus_user");
    window.location.href = "/login";
  }

  return {
    user,
    loaded,
    isAdmin,
    isOpsManager,
    isWarehouseSupervisor,
    isCarrier,
    isGlobalViewer,
    canTriggerAI,
    canSeeFinancials,
    logout,
  };
}
