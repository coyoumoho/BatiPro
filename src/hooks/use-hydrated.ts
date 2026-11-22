"use client";

import { useSyncExternalStore } from "react";
import { useAppStore } from "@/lib/store";

/**
 * Rehydrates the Zustand persist store on mount and returns `true` once complete.
 *
 * The store uses `skipHydration: true`, so on first client render it has default
 * values (currentUser=null, view="login"). This hook calls `rehydrate()` once
 * and uses `useSyncExternalStore` to avoid setState-in-effect lint errors.
 *
 * Before hydration completes, components should render a shell that matches the
 * SSR output (login screen) to prevent hydration mismatches.
 */
let hydrated = false;
const listeners = new Set<() => void>();

function rehydrate() {
  if (hydrated) return;
  try {
    useAppStore.persist.rehydrate();
  } catch {
    // localStorage may be unavailable (SSR, privacy mode) — ignore.
  }
  hydrated = true;
  listeners.forEach((l) => l());
}

// Trigger rehydration immediately on module load (client only).
if (typeof window !== "undefined") {
  rehydrate();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot() {
  return hydrated;
}

function getServerSnapshot() {
  return false;
}

export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
