"use client";

import {
  Building2, Users, Wallet, FileCheck, TrendingUp, TrendingDown,
  ArrowRight, AlertTriangle, CheckCircle2, Banknote, ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch } from "@/hooks/use-fetch";
import { formatCurrency, formatCurrencyCompact, formatDate, daysUntil } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { EmptyState } from "@/components/dashboard/stat-card";
import { FetchError } from "@/components/shared/fetch-error";

interface DashboardData {
  ok: boolean;
  stats: {
    activeProjects: number;
    totalWorkers: number;
    totalContractValue: number;
    totalInflows: number;
    totalOutflows: number;
    netProfit: number;
    profitMargin: number;
    upcomingChecks: number;
    overdueChecks: number;
    projectsInProgress: number;
  };
  dueChecks: Array<{ id: string; direction: string; counterparty: string; amount: number; dueDate: string; status: string }>;
  topProjects: Array<{ id: string; name: string; client: string; status: string; inflow: number; outflow: number; netProfit: number; progress: number }>;
}

export function DashboardView() {
  const language = useAppStore((s) => s.language);
  const setView = useAppStore((s) => s.setView);
  const openProject = useAppStore((s) => s.openProject);
  const { t } = useI18n();
  const { data, loading, error, refetch } = useFetch<DashboardData>("/api/dashboard-summary");

  // Error fallback: show error banner with retry button.
  if (error && !loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("dash.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("dash.subtitle")}</p>
        </div>
        <FetchError error={error} onRetry={refetch} />
      </div>
    );
  }

  const stats = data?.stats;
  const dueChecks = data?.dueChecks ?? [];
  const topProjects = data?.topProjects ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("dash.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("dash.subtitle")}</p>
      </div>

      {/* Main stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label={t("dash.activeProjects")}
          value={loading ? "" : String(stats?.activeProjects ?? 0)}
          hint={`${stats?.projectsInProgress ?? 0} ${t("dash.projectsInProgress")}`}
          icon={<Building2 />}
          accent="navy"
          loading={loading}
          onClick={() => setView("projects")}
        />
        <StatCard
          label={t("dash.totalWorkers")}
          value={loading ? "" : String(stats?.totalWorkers ?? 0)}
          hint={t("nav.workforce")}
          icon={<Users />}
          accent="orange"
          loading={loading}
          onClick={() => setView("workforce")}
        />
        <StatCard
          label={t("dash.netProfit")}
          value={loading ? "" : formatCurrencyCompact(stats?.netProfit ?? 0, language)}
          hint={`${t("dash.profitMargin")}: ${stats?.profitMargin ?? 0}%`}
          icon={<Wallet />}
          accent={stats && stats.netProfit >= 0 ? "success" : "destructive"}
          loading={loading}
        />
        <StatCard
          label={t("dash.upcomingChecks")}
          value={loading ? "" : String(stats?.upcomingChecks ?? 0)}
          hint={`${stats?.overdueChecks ?? 0} ${t("check.overdue", { days: 0 }).replace(" 0d", "").replace(" 0ي", "")}`}
          icon={<FileCheck />}
          accent={stats && stats.overdueChecks > 0 ? "destructive" : "warning"}
          loading={loading}
          onClick={() => setView("checks")}
        />
      </div>

      {/* Net Profit hero card */}
      <Card className="overflow-hidden">
        <CardContent className="p-4 sm:p-6">
          <div className="grid sm:grid-cols-3 gap-4 sm:gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <DuotoneIcon icon={<TrendingUp />} variant="success" size="sm" />
                <span className="text-xs font-medium text-muted-foreground">{t("dash.totalInflows")}</span>
              </div>
              <p className="text-2xl font-bold text-success">{loading ? "—" : formatCurrency(stats?.totalInflows ?? 0, language)}</p>
              <p className="text-xs text-muted-foreground">{t("dash.contractValue")}: {loading ? "—" : formatCurrencyCompact(stats?.totalContractValue ?? 0, language)}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <DuotoneIcon icon={<TrendingDown />} variant="destructive" size="sm" />
                <span className="text-xs font-medium text-muted-foreground">{t("dash.totalOutflows")}</span>
              </div>
              <p className="text-2xl font-bold text-destructive">{loading ? "—" : formatCurrency(stats?.totalOutflows ?? 0, language)}</p>
              <p className="text-xs text-muted-foreground">{t("dash.budgetHealth")}</p>
            </div>
            <div className="space-y-1 sm:border-s sm:ps-6">
              <div className="flex items-center gap-2">
                <DuotoneIcon icon={<Wallet />} variant={stats && stats.netProfit >= 0 ? "success" : "destructive"} size="sm" />
                <span className="text-xs font-medium text-muted-foreground">{t("dash.netProfitCard")}</span>
              </div>
              <p className={`text-2xl font-bold ${stats && stats.netProfit >= 0 ? "text-success" : "text-destructive"}`}>
                {loading ? "—" : formatCurrency(stats?.netProfit ?? 0, language)}
              </p>
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{t("dash.profitMargin")}</span>
                  <span className="font-bold">{stats?.profitMargin ?? 0}%</span>
                </div>
                <Progress value={Math.max(0, Math.min(100, stats?.profitMargin ?? 0))} className="h-2" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Due date alerts */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <DuotoneIcon icon={<AlertTriangle />} variant={dueChecks.some((c) => daysUntil(c.dueDate) < 0) ? "destructive" : "warning"} size="sm" />
                {t("dash.dueAlerts")}
              </CardTitle>
              <Button variant="ghost" size="sm" className="gap-1 text-xs h-7" onClick={() => setView("checks")}>
                {t("dash.viewAll")} <ArrowRight className="h-3 w-3 rtl-flip" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : dueChecks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-success mb-2" />
                <p className="text-sm text-muted-foreground">{t("dash.noChecksDue")}</p>
              </div>
            ) : (
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {dueChecks.map((c) => {
                  const d = daysUntil(c.dueDate);
                  const overdue = d < 0;
                  const incoming = c.direction === "incoming";
                  return (
                    <div key={c.id} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-muted/50">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-md shrink-0 ${incoming ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                        {incoming ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{c.counterparty}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(c.dueDate, language)}</p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className={`text-sm font-semibold ${incoming ? "text-success" : "text-destructive"}`}>
                          {incoming ? "+" : "−"}{formatCurrencyCompact(c.amount, language)}
                        </p>
                        <Badge variant="outline" className={`text-[10px] mt-0.5 ${overdue ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-warning/30 bg-warning/10 text-warning"}`}>
                          {overdue ? t("check.overdue", { days: Math.abs(d) }) : d === 0 ? t("check.dueToday") : t("check.dueIn", { days: d })}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top projects by net profit */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <DuotoneIcon icon={<Building2 />} variant="navy" size="sm" />
                {t("dash.topProjects")}
              </CardTitle>
              <Button variant="ghost" size="sm" className="gap-1 text-xs h-7" onClick={() => setView("projects")}>
                {t("dash.viewAll")} <ArrowRight className="h-3 w-3 rtl-flip" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : topProjects.length === 0 ? (
              <EmptyState message={t("dash.noData")} />
            ) : (
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {topProjects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => openProject(p.id)}
                    className="w-full flex items-center gap-3 py-2 px-2 rounded-md hover:bg-muted/50 text-start"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-navy/10 text-navy shrink-0">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{p.client} · {p.progress}%</p>
                    </div>
                    <div className="text-end shrink-0">
                      <p className={`text-sm font-bold ${p.netProfit >= 0 ? "text-success" : "text-destructive"}`}>
                        {formatCurrencyCompact(p.netProfit, language)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{t("proj.netProfit")}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground rtl-flip shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: React.ReactNode;
  accent?: "orange" | "navy" | "success" | "warning" | "destructive";
  loading?: boolean;
  onClick?: () => void;
}

const accentMap = {
  orange: "bg-primary/10 text-primary",
  navy: "bg-navy/10 text-navy",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/10 text-destructive",
};

function StatCard({ label, value, hint, icon, accent = "orange", loading, onClick }: StatCardProps) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={`text-start ${onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}`}
    >
      <Card className="overflow-hidden h-full">
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
              {loading ? (
                <Skeleton className="h-7 w-24 mt-2" />
              ) : (
                <p className="text-2xl font-bold tracking-tight mt-1.5 truncate">{value}</p>
              )}
              {hint && !loading && <p className="text-xs text-muted-foreground mt-1 truncate">{hint}</p>}
            </div>
            {icon && (
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accentMap[accent]}`}>
                {icon}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Comp>
  );
}
