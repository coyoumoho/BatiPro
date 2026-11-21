"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { apiRequest } from "@/hooks/use-fetch";
import { Loader2, HardHat } from "lucide-react";

const SEED_FLAG_KEY = "builddesk-seeded";

/**
 * On first launch, seeds the database with realistic demo data so the
 * app shows meaningful content immediately. Subsequent launches skip.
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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <HardHat className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Preparing your construction workspace...
        </div>
      </div>
    </div>
  );
}
