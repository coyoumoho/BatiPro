"use client";

import { Wifi, WifiOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { relativeTime } from "@/lib/format";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ConnectionStatus() {
  const online = useAppStore((s) => s.online);
  const syncing = useAppStore((s) => s.syncing);
  const pendingSync = useAppStore((s) => s.pendingSync);
  const lastSync = useAppStore((s) => s.lastSync);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();

  const label = !online
    ? t("app.offline")
    : syncing
    ? t("app.syncing")
    : pendingSync > 0
    ? `${t("app.pending")} (${pendingSync})`
    : t("app.online");

  const Icon = !online ? WifiOff : syncing ? RefreshCw : pendingSync > 0 ? RefreshCw : CheckCircle2;

  const color = !online
    ? "text-destructive"
    : pendingSync > 0 || syncing
    ? "text-warning"
    : "text-success";

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md ${color} ${!online || syncing ? "bg-warning/10" : ""}`}>
            <Icon className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{label}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs space-y-0.5">
            <div>{online ? t("app.online") : t("app.offline")}</div>
            {pendingSync > 0 && <div>{t("settings.pendingItems")}: {pendingSync}</div>}
            {lastSync && <div>{t("app.lastSync")}: {relativeTime(lastSync, language)}</div>}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
