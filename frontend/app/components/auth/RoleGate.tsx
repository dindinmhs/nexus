// RoleGate — Render children hanya jika user memiliki role yang diizinkan
import React from "react";
import type { UserRole } from "~/types";

interface RoleGateProps {
  allowedRoles: UserRole[];
  userRole?: UserRole | string | null;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGate({ allowedRoles, userRole, children, fallback = null }: RoleGateProps) {
  if (!userRole || !allowedRoles.includes(userRole as UserRole)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
