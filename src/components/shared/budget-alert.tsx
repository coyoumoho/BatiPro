"use client";

import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

interface BudgetAlertProps {
  utilizedPct: number;
  over: boolean;
  className?: string;
}

export function BudgetAlert({ utilizedPct, over, className }: BudgetAlertProps) {
  const { t } = useI18n();
  const pct = Math.max(0, Math.min(100, utilizedPct));
  const level = over ? "over" : pct >= 90 ? "critical" : pct >= 70 ? "warning" : "ok";
  const message = over
    ? t("proj.budgetAlert.over")
    : level === "critical"
    ? t("proj.budgetAlert.critical", { pct })
    : level === "warning"
    ? t("proj.budgetAlert.warning", { pct })
    : t("proj.budgetAlert.ok", { pct });
  const Icon = over || level === "critical" ? AlertTriangle : level === "warning" ? TrendingUp : CheckCircle2;
  const color =
    over || level === "critical"
      ? "text-destructive"
      : level === "warning"
      ? "text-warning"
      : "text-success";
  const barColor =
    over || level === "critical"
      ? "[&_[role=progressbar]]:bg-destructive"
      : level === "warning"
      ? "[&_[role=progressbar]]:bg-warning"
      : "[&_[role=progressbar]]:bg-success";

  return (
    <div className={cn("rounded-lg border p-3", className)}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t("proj.budgetUsed")}</span>
        <span className={cn("text-xs font-bold flex items-center gap-1", color)}>
          <Icon className="h-3.5 w-3.5" /> {pct}%
        </span>
      </div>
      <Progress value={pct} className={cn("h-2", barColor)} />
      <p className={cn("text-xs mt-2", color)}>{message}</p>
    </div>
  );
}
