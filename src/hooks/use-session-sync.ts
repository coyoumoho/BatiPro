"use client";

import { useEffect, useRef } from "react";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

const REVALIDATE_INTERVAL = 5 * 60 * 1000; // 5 minutes

/**
 * Session sync hook — enforces the hybrid auth architecture.
 *
 * 1. On mount (and every 5 min when online), validates the cached session token
 *    against `/api/auth/me`. If the server says the user is suspended, updates
 *    the cached status so the SuspendedScreen renders.
 * 2. Offline enforcement: every access checks the cached `currentUser.status`
 *    field. If it's "suspended" (from a prior online sync), access is blocked
 *    locally — even with no connectivity.
 *
 * CRITICAL: Network errors (fetch failures) do NOT sign out the user — this
 * preserves valid offline sessions. Only explicit server rejections
 * (notfound, role-mismatch) trigger a signOut.
 */
export function useSessionSync() {
  const currentUser = useAppStore((s) => s.currentUser);
  const online = useAppStore((s) => s.online);
  const signOut = useAppStore((s) => s.signOut);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const validatingRef = useRef(false);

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
          if (json.error === "suspended") {
            // Update cached status — page.tsx will show SuspendedScreen.
            updateUserProfile({ status: "suspended", lastValidated: Date.now() });
            toast.error("Your account has been suspended");
          } else if (json.error === "notfound" || json.error === "role-mismatch") {
            // Only sign out for explicit "user doesn't exist" or "role changed" errors.
            signOut();
          }
          // For other errors (e.g., "invalid-token"), keep the cached session
          // — the user might be offline or the server might be temporarily down.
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
        // Do NOT sign out — the user may be on a job site with no signal.
      } finally {
        validatingRef.current = false;
      }
    };

    // Validate after a short delay (avoids race with initial hydration).
    const timeout = setTimeout(validate, 2000);
    const interval = setInterval(validate, REVALIDATE_INTERVAL);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [currentUser, online, signOut, updateUserProfile]);
}
