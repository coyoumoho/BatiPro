"use client";

import { CloudOff, RefreshCw, CheckCircle2, RotateCw, AlertTriangle, Ban } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { relativeTime } from "@/lib/format";
import { flushSyncQueue, getQueue } from "@/lib/sync";
import { useMounted } from "@/hooks/use-mounted";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function ConnectionStatus() {
  const online = useAppStore((s) => s.online);
  const syncing = useAppStore((s) => s.syncing);
  const pendingSync = useAppStore((s) => s.pendingSync);
  const lastSync = useAppStore((s) => s.lastSync);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const mounted = useMounted();

  // Read the full queue to detect failed ops (max retries exceeded)
  const queue = mounted ? getQueue() : [];
  const failedOps = queue.filter((op) => op.retries >= 5);
  const hasFailed = failedOps.length > 0;

  const label = !online
    ? t("sync.offline")
    : syncing
    ? t("sync.syncing")
    : hasFailed
    ? `${pendingSync} ${t("sync.failed")} (${failedOps.length})`
    : pendingSync > 0
    ? `${t("sync.pending")} (${pendingSync})`
    : t("sync.synced");

  const Icon = !online ? CloudOff : syncing ? RefreshCw : hasFailed ? AlertTriangle : pendingSync > 0 ? RefreshCw : CheckCircle2;

  const color = !online
    ? "text-destructive"
    : hasFailed
    ? "text-destructive"
    : pendingSync > 0 || syncing
    ? "text-warning"
    : "text-success";

  const handleRetry = () => {
    flushSyncQueue();
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md transition-opacity cursor-pointer hover:opacity-80",
            color,
            (!online || syncing || hasFailed) && "bg-warning/10",
            hasFailed && "bg-destructive/10"
          )}
          aria-label={label}
        >
          <Icon className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
          <span className="hidden sm:inline">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">{t("sync.queueTitle")}</span>
            <Badge variant={online ? (hasFailed ? "destructive" : pendingSync > 0 ? "secondary" : "outline") : "destructive"} className="text-[10px]">
              {label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{t("sync.queueDesc")}</p>
          <div className="space-y-1 pt-1 border-t">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{t("sync.pending")}</span>
              <span className={cn("font-medium", pendingSync > 0 ? "text-warning" : "text-success")}>
                {pendingSync} {pendingSync === 1 ? t("sync.item") : t("sync.items")}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{t("sync.lastSync")}</span>
              <span className="font-medium">{lastSync ? relativeTime(lastSync, language) : "—"}</span>
            </div>
          </div>
          {!online && (
            <div className="flex items-center gap-1.5 text-xs text-destructive bg-destructive/10 rounded-md px-2 py-1.5">
              <CloudOff className="h-3 w-3" /> {t("sync.offline")}
            </div>
          )}
          {hasFailed && (
            <div className="flex items-center gap-1.5 text-xs text-destructive bg-destructive/10 rounded-md px-2 py-1.5">
              <Ban className="h-3 w-3" /> {failedOps.length} {t("sync.failedDesc")}
            </div>
          )}
          {online && (pendingSync > 0 || hasFailed) && !syncing && (
            <Button size="sm" variant="outline" onClick={handleRetry} className="w-full gap-1.5 h-7 text-xs">
              <RotateCw className="h-3 w-3" /> {t("sync.retry")}
            </Button>
          )}
          {pendingSync === 0 && !hasFailed && (
            <div className="flex items-center gap-1.5 text-xs text-success bg-success/10 rounded-md px-2 py-1.5">
              <CheckCircle2 className="h-3 w-3" /> {t("sync.empty")}
            </div>
          )}
          {/* Show failed ops for diagnostics */}
          {hasFailed && mounted && (
            <ScrollArea className="max-h-32">
              <div className="space-y-1 pt-1 border-t">
                {failedOps.slice(0, 5).map((op) => (
                  <div key={op.id} className="flex items-start gap-1.5 text-[10px] text-muted-foreground py-0.5">
                    <AlertTriangle className="h-2.5 w-2.5 text-destructive shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-mono">{op.method}</span> {op.url.replace("/api/", "")}
                      {op.lastError && <span className="text-destructive block">↳ {op.lastError}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
