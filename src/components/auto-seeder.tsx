"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { apiRequest } from "@/hooks/use-fetch";
import { Loader2, HardHat } from "lucide-react";

const SEED_FLAG_KEY = "batipro-seeded";

/**
 * On first launch, seeds the database with realistic demo data so the
 * app shows meaningful content immediately. Subsequent launches skip.
 *
 * The seeding overlay is non-blocking — it renders as a small toast-like
 * notification at the bottom of the screen instead of a full-screen overlay
 * that could freeze the UI if the API is slow.
 */
export function AutoSeeder() {
  const [seeding, setSeeding] = useState(false);
  const online = useAppStore((s) => s.online);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (typeof window === "undefined") return;
      const already = localStorage.getItem(SEED_FLAG_KEY);
      if (already) return;
      if (!navigator.onLine) return;
      setSeeding(true);
      try {
        // check status first
        const sres = await fetch("/api/demo/status", { cache: "no-store" });
        const sjson = await sres.json();
        if (cancelled) return;
        if (!sjson.hasDemoData) {
          await apiRequest("/api/demo/seed", "POST", {});
        }
        localStorage.setItem(SEED_FLAG_KEY, "1");
      } catch {
        // ignore - will retry next launch
      } finally {
        if (!cancelled) setSeeding(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [online]);

  if (!seeding) return null;
  return (
    <div className="fixed bottom-4 end-4 z-50 flex items-center gap-2.5 rounded-lg bg-card border border-border shadow-lg px-4 py-3 text-sm">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
        <HardHat className="h-4 w-4" />
      </div>
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>Preparing workspace…</span>
      </div>
    </div>
  );
}
