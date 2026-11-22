"use client";

import { useEffect, useCallback, useRef } from "react";
import { useAppStore } from "./store";

const QUEUE_KEY = "batipro-sync-queue-v2";
const MAX_RETRIES = 5;
const SYNC_INTERVAL = 60_000; // auto-retry every 60s when online with pending ops

export interface QueuedOp {
  id: string;
  url: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: string;
  createdAt: number;
  /** Client-side version/timestamp for optimistic concurrency conflict detection. */
  clientVersion: number;
  /** Number of sync attempts so far. */
  retries: number;
  /** Last error message (for diagnostics). */
  lastError?: string;
  /** Whether this op had a conflict that was auto-resolved. */
  conflictResolved?: boolean;
  /** Human-readable label for this op (shown in sync queue UI). */
  label?: string;
}

function readQueue(): QueuedOp[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) {
      // migrate from old queue key
      const old = localStorage.getItem("builddesk-sync-queue");
      if (old) {
        const oldQ = JSON.parse(old) as Array<{ id: string; url: string; method: "POST" | "PATCH" | "DELETE"; body?: string; createdAt: number }>;
        const migrated: QueuedOp[] = oldQ.map((op) => ({
          id: op.id, url: op.url, method: op.method, body: op.body,
          createdAt: op.createdAt, clientVersion: op.createdAt, retries: 0,
        }));
        localStorage.setItem(QUEUE_KEY, JSON.stringify(migrated));
        localStorage.removeItem("builddesk-sync-queue");
        return migrated;
      }
      return [];
    }
    return JSON.parse(raw) as QueuedOp[];
  } catch {
    return [];
  }
}

function writeQueue(q: QueuedOp[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export function enqueueOp(op: Omit<QueuedOp, "id" | "createdAt" | "clientVersion" | "retries">) {
  const q = readQueue();
  const now = Date.now();
  q.push({ ...op, id: `${now}-${Math.random().toString(36).slice(2, 8)}`, createdAt: now, clientVersion: now, retries: 0 });
  writeQueue(q);
  useAppStore.getState().setPendingSync(q.length);
}

export function clearQueue() {
  writeQueue([]);
  useAppStore.getState().setPendingSync(0);
}

/** Returns the current queue length (for status indicators). */
export function getQueueLength(): number {
  return readQueue().length;
}

/** Returns the full queue (for the sync settings panel diagnostics). */
export function getQueue(): QueuedOp[] {
  return readQueue();
}

/** Remove a single op from the queue (manual discard of a failed op). */
export function discardOp(id: string) {
  const q = readQueue().filter((op) => op.id !== id);
  writeQueue(q);
  useAppStore.getState().setPendingSync(q.length);
}

/**
 * Module-level reference to the active flush function.
 * Set by useOfflineSync on mount; allows connection-status and settings
 * to trigger a manual retry without needing the hook.
 */
let flushFn: (() => Promise<void>) | null = null;

/** Manually trigger a sync flush (used by connection-status retry button). */
export async function flushSyncQueue() {
  if (flushFn) {
    await flushFn();
  }
}

/**
 * Tracks online/offline status and replays queued operations when connectivity returns.
 * Implements conflict-safe retry with version tracking, max retry limits, and
 * auto-retry every 60s. Emits toast notifications for sync completion and conflicts.
 * Mount once at the app root.
 */
export function useOfflineSync() {
  const setOnline = useAppStore((s) => s.setOnline);
  const setSyncing = useAppStore((s) => s.setSyncing);
  const setPendingSync = useAppStore((s) => s.setPendingSync);
  const setLastSync = useAppStore((s) => s.setLastSync);
  const syncingRef = useRef(false);

  const flush = useCallback(async () => {
    if (syncingRef.current) return;
    const q = readQueue();
    if (q.length === 0) {
      setPendingSync(0);
      return;
    }
    syncingRef.current = true;
    setSyncing(true);
    const remaining: QueuedOp[] = [];
    let changed = false;
    let syncedCount = 0;
    let conflictCount = 0;
    let failedCount = 0;

    for (const op of q) {
      // Skip ops that exceeded max retries — they stay in the queue for manual retry/discard
      if (op.retries >= MAX_RETRIES) {
        remaining.push(op);
        continue;
      }
      try {
        const res = await fetch(op.url, {
          method: op.method,
          headers: {
            "Content-Type": "application/json",
            "X-Client-Version": String(op.clientVersion),
            "X-Client-Ts": new Date(op.clientVersion).toISOString(),
          },
          body: op.body,
        });
        if (!res.ok) {
          // 409 Conflict — server has a newer version. Drop the op so
          // field edits never overwrite newer changes silently.
          if (res.status === 409) {
            changed = true;
            conflictCount++;
            continue; // skip re-queueing — server version wins
          }
          throw new Error(`sync failed ${res.status}`);
        }
        changed = true;
        syncedCount++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "network error";
        remaining.push({ ...op, retries: op.retries + 1, lastError: msg });
        changed = true;
        failedCount++;
      }
    }

    if (changed) {
      writeQueue(remaining);
      setPendingSync(remaining.length);
      setLastSync(Date.now());

      // Emit toast notifications (lazy import to avoid circular deps in SSR)
      import("sonner").then(({ toast }) => {
        if (conflictCount > 0) {
          toast.warning(`Conflict resolved — ${conflictCount} item(s) kept the newer server version`, {
            description: "Your offline edit was not applied to prevent overwriting newer data.",
          });
        }
        if (syncedCount > 0 && remaining.length === 0) {
          toast.success(`All ${syncedCount} change(s) synced successfully`);
        }
        if (failedCount > 0 && remaining.length > 0) {
          toast.error(`${failedCount} item(s) failed to sync — will retry`, {
            description: `${remaining.length} pending in queue`,
          });
        }
      });
    }
    setSyncing(false);
    syncingRef.current = false;
  }, [setSyncing, setPendingSync, setLastSync]);

  useEffect(() => {
    // Register the flush function so connection-status / settings can trigger manual retry.
    flushFn = flush;
    const update = () => setOnline(navigator.onLine);
    update();
    const onOnline = () => { setOnline(true); flush(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    // initial pending count
    setPendingSync(readQueue().length);
    // attempt initial flush if online + set up auto-retry interval
    if (navigator.onLine) {
      const t = setTimeout(flush, 1500);
      const interval = setInterval(() => {
        if (navigator.onLine && getQueueLength() > 0 && !syncingRef.current) {
          flush();
        }
      }, SYNC_INTERVAL);
      return () => {
        clearTimeout(t);
        clearInterval(interval);
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        flushFn = null;
      };
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      flushFn = null;
    };
  }, [setOnline, setPendingSync, flush]);

  return { flush };
}
