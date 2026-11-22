"use client";

import { useMemo } from "react";
import { useAppStore } from "@/lib/store";
import { resolvePermissions, type ViewPermission } from "@/lib/permissions";

/**
 * Returns the effective permissions for the current user.
 * Admins get full access; standard users are limited by their teamRole.
 */
export function usePermissions(): ViewPermission & { teamRole: string; isAdmin: boolean } {
  const currentUser = useAppStore((s) => s.currentUser);
  const isAdmin = useAppStore((s) => s.isAdmin);

  return useMemo(() => {
    const teamRole = currentUser?.teamRole || "owner";
    const perm = resolvePermissions(currentUser?.role || "user", teamRole);
    return { ...perm, teamRole, isAdmin };
  }, [currentUser, isAdmin]);
}
