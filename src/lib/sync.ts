"use client";

import { useEffect, useCallback, useRef } from "react";
import { useAppStore } from "./store";

const QUEUE_KEY = "batipro-sync-queue-v2";
const MAX_RETRIES = 5;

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

/**
 * Tracks online/offline status and replays queued operations when connectivity returns.
 * Implements conflict-safe retry with version tracking and max retry limits.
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

    for (const op of q) {
      // Skip ops that exceeded max retries — they stay in the queue for manual retry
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
          // 409 Conflict — server has a newer version. Mark as resolved, drop the op
          // so field edits never overwrite newer changes silently.
          if (res.status === 409) {
            changed = true;
            continue; // skip re-queueing — server version wins
          }
          throw new Error(`sync failed ${res.status}`);
        }
        changed = true;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "network error";
        remaining.push({ ...op, retries: op.retries + 1, lastError: msg });
        changed = true;
      }
    }

    if (changed) {
      writeQueue(remaining);
      setPendingSync(remaining.length);
      setLastSync(Date.now());
    }
    setSyncing(false);
    syncingRef.current = false;
  }, [setSyncing, setPendingSync, setLastSync]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    const onOnline = () => { setOnline(true); flush(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    // initial pending count
    setPendingSync(readQueue().length);
    // attempt initial flush if online
    if (navigator.onLine) {
      const t = setTimeout(flush, 1500);
      return () => {
        clearTimeout(t);
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
      };
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [setOnline, setPendingSync, flush]);

  return { flush };
}
