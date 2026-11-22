"use client";

import { useEffect, useRef } from "react";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

const REVALIDATE_INTERVAL = 5 * 60 * 1000; // 5 minutes

/**
 * Session sync hook — enforces the hybrid auth architecture.
 *
 * 1. On mount (and every 5 min when online), validates the cached session token
 *    against `/api/auth/me`. If the server says the user is suspended, signs
 *    out immediately so the admin's suspend action propagates.
 * 2. Offline enforcement: every access checks the cached `currentUser.status`
 *    field. If it's "suspended" (from a prior online sync), access is blocked
 *    locally — even with no connectivity.
 *
 * Mount once at the app root (inside the authenticated area).
 */
export function useSessionSync() {
  const currentUser = useAppStore((s) => s.currentUser);
  const online = useAppStore((s) => s.online);
  const signOut = useAppStore((s) => s.signOut);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const validatingRef = useRef(false);

  // Online re-validation: when online, validate the token against the server
  // to pick up status changes (e.g., admin just suspended this user).
  useEffect(() => {
    if (!currentUser || !online) return;
    const token = currentUser.token;
    if (!token) return;

    const validate = async () => {
      if (validatingRef.current) return;
      validatingRef.current = true;
      try {
        const res = await fetch(`/api/auth/me?token=${encodeURIComponent(token)}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          // Server rejected the session.
          if (json.error === "suspended") {
            // Update cached status to "suspended" — the page.tsx render check
            // will show the SuspendedScreen (access blocked locally).
            updateUserProfile({ status: "suspended", lastValidated: Date.now() });
            toast.error("Your account has been suspended");
          } else {
            // Other errors (notfound, role-mismatch) — sign out completely.
            signOut();
          }
        } else if (json.user) {
          // Update the cached profile with fresh status from the server.
          updateUserProfile({
            status: json.user.status,
            name: json.user.name,
            licenseTier: json.user.licenseTier,
            company: json.user.company,
            lastValidated: Date.now(),
          });
        }
      } catch {
        // Network failure — keep the cached session (offline-first).
        // The cached status check in page.tsx still protects us.
      } finally {
        validatingRef.current = false;
      }
    };

    // Validate immediately on mount, then every REVALIDATE_INTERVAL.
    validate();
    const interval = setInterval(validate, REVALIDATE_INTERVAL);
    return () => clearInterval(interval);
  }, [currentUser, online, signOut, updateUserProfile]);
}
