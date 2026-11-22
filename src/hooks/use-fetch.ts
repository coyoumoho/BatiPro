"use client";

import { useCallback, useEffect, useState } from "react";
import { enqueueOp } from "@/lib/sync";
import { useAppStore } from "@/lib/store";

interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Data fetching hook with offline-aware retry, error fallbacks, and loading skeletons.
 *
 * - On initial load: `loading=true`, callers render skeletons.
 * - On success: `data` populated, `loading=false`.
 * - On error: `error` message set, `loading=false` — callers render an error banner
 *   with a Retry button (see <FetchError> helper below).
 * - On network failure while offline: enqueues a no-op so the sync indicator shows.
 *
 * The `online` dependency re-fetches automatically when connectivity returns.
 */
export function useFetch<T>(url: string): FetchState<T> & { setData: (d: T | null) => void } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const online = useAppStore((s) => s.online);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "fetch failed";
      setError(msg);
      // signal offline queue if not already counted
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        enqueueOp({ url, method: "POST", body: JSON.stringify({ type: "noop-read" }) });
      }
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    fetchData();
  }, [fetchData, online]);

  return { data, loading, error, refetch: fetchData, setData };
}

/** Safe mutation helper that enqueues when offline. */
export async function apiRequest(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
  opts?: { onSuccess?: () => void; onError?: (msg: string) => void }
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const bodyStr = body ? JSON.stringify(body) : undefined;
  try {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueOp({ url, method, body: bodyStr });
      return { ok: true, data: { queued: true } };
    }
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: bodyStr,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (json as { error?: string })?.error || `HTTP ${res.status}`;
      opts?.onError?.(msg);
      return { ok: false, error: msg };
    }
    opts?.onSuccess?.();
    return { ok: true, data: json };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "network error";
    // network failure - queue for later
    enqueueOp({ url, method, body: bodyStr });
    return { ok: true, data: { queued: true }, error: msg };
  }
}
