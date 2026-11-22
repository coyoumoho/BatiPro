"use client";

import { AlertCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/use-i18n";

/**
 * Reusable error banner shown when a data fetch fails.
 * Renders a red-tinted card with the error message and a Retry button.
 *
 * Usage:
 *   const { data, loading, error, refetch } = useFetch("/api/...");
 *   if (error) return <FetchError error={error} onRetry={refetch} />;
 */
export function FetchError({ error, onRetry }: { error: string; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="h-6 w-6" />
      </div>
      <div>
        <p className="text-sm font-medium text-destructive">{t("fetch.error")}</p>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm break-all">{error}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
        <RotateCw className="h-3.5 w-3.5" />
        {t("fetch.retry")}
      </Button>
    </div>
  );
}
