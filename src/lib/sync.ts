"use client";

import { useEffect, useCallback, useRef } from "react";
import { useAppStore } from "./store";

const QUEUE_KEY = "builddesk-sync-queue";

export interface QueuedOp {
  id: string;
  url: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: string;
  createdAt: number;
}

function readQueue(): QueuedOp[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedOp[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(q: QueuedOp[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export function enqueueOp(op: Omit<QueuedOp, "id" | "createdAt">) {
  const q = readQueue();
  q.push({ ...op, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: Date.now() });
  writeQueue(q);
  useAppStore.getState().setPendingSync(q.length);
}

export function clearQueue() {
  writeQueue([]);
  useAppStore.getState().setPendingSync(0);
}

/**
 * Tracks online/offline status and replays queued operations when connectivity returns.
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
    for (const op of q) {
      try {
        const res = await fetch(op.url, {
          method: op.method,
          headers: { "Content-Type": "application/json" },
          body: op.body,
        });
        if (!res.ok) throw new Error(`sync failed ${res.status}`);
      } catch {
        remaining.push(op);
      }
    }
    writeQueue(remaining);
    setPendingSync(remaining.length);
    setLastSync(Date.now());
    setSyncing(false);
    syncingRef.current = false;
  }, [setSyncing, setPendingSync, setLastSync]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", () => {
      setOnline(true);
      flush();
    });
    window.addEventListener("offline", () => setOnline(false));
    // initial pending count
    setPendingSync(readQueue().length);
    // attempt initial flush if online
    if (navigator.onLine) {
      const t = setTimeout(flush, 1500);
      return () => {
        clearTimeout(t);
        window.removeEventListener("online", flush);
        window.removeEventListener("offline", update);
      };
    }
    return () => {
      window.removeEventListener("online", flush);
      window.removeEventListener("offline", update);
    };
  }, [setOnline, setPendingSync, flush]);

  return { flush };
}
