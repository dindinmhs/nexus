import type { UserRole } from "~/types";

export interface RoleStampTheme {
  label: string;
  tint: string;
  tintSoft: string;
}

export const roleStampConfig: Record<UserRole, RoleStampTheme> = {
  ADMIN: {
    label: "Otorisasi Eksekutif",
    tint: "#1B4B66",
    tintSoft: "rgba(27, 75, 102, 0.08)",
  },
  OPS_MANAGER: {
    label: "Menara Kendali",
    tint: "#D98C2B",
    tintSoft: "rgba(217, 140, 43, 0.10)",
  },
  WAREHOUSE_SUPERVISOR: {
    label: "Lantai Gudang",
    tint: "#3F7A52",
    tintSoft: "rgba(63, 122, 82, 0.10)",
  },
  CARRIER: {
    label: "Mitra Armada",
    tint: "#E2622B",
    tintSoft: "rgba(226, 98, 43, 0.10)",
  },
};

export function getRoleStampTheme(role?: UserRole | string | null): RoleStampTheme {
  if (!role) {
    return roleStampConfig.OPS_MANAGER;
  }

  if (role in roleStampConfig) {
    return roleStampConfig[role as UserRole];
  }

  return roleStampConfig.OPS_MANAGER;
}

