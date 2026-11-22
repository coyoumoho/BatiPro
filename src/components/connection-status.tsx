"use client";

import { Wifi, WifiOff, RefreshCw, CheckCircle2, CloudOff, RotateCw } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { relativeTime } from "@/lib/format";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function ConnectionStatus() {
  const online = useAppStore((s) => s.online);
  const syncing = useAppStore((s) => s.syncing);
  const pendingSync = useAppStore((s) => s.pendingSync);
  const lastSync = useAppStore((s) => s.lastSync);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();

  const label = !online
    ? t("sync.offline")
    : syncing
    ? t("sync.syncing")
    : pendingSync > 0
    ? `${t("sync.pending")} (${pendingSync})`
    : t("sync.synced");

  const Icon = !online ? CloudOff : syncing ? RefreshCw : pendingSync > 0 ? RefreshCw : CheckCircle2;

  const color = !online
    ? "text-destructive"
    : pendingSync > 0 || syncing
    ? "text-warning"
    : "text-success";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md ${color} ${!online || syncing ? "bg-warning/10" : ""} hover:opacity-80 transition-opacity cursor-pointer`}
          aria-label={label}
        >
          <Icon className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">{t("sync.queueTitle")}</span>
            <Badge variant={online ? (pendingSync > 0 ? "secondary" : "outline") : "destructive"} className="text-[10px]">
              {label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{t("sync.queueDesc")}</p>
          <div className="space-y-1 pt-1 border-t">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{t("sync.pending")}</span>
              <span className={`font-medium ${pendingSync > 0 ? "text-warning" : "text-success"}`}>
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
          {online && pendingSync > 0 && !syncing && (
            <Button size="sm" variant="outline" className="w-full gap-1.5 h-7 text-xs">
              <RotateCw className="h-3 w-3" /> {t("sync.retry")}
            </Button>
          )}
          {pendingSync === 0 && (
            <div className="flex items-center gap-1.5 text-xs text-success bg-success/10 rounded-md px-2 py-1.5">
              <CheckCircle2 className="h-3 w-3" /> {t("sync.empty")}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
