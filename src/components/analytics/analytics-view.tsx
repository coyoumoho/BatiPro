"use client";

import { useMemo } from "react";
import {
  BarChart3, TrendingUp, TrendingDown, Wallet, FileCheck, AlertTriangle,
  CheckCircle2, Building2, Users, Package, Wrench, Banknote, Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, ComposedChart, Line,
} from "recharts";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch } from "@/hooks/use-fetch";
import { formatCurrency, formatCurrencyCompact, formatDate, daysUntil } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { FetchError } from "@/components/shared/fetch-error";

interface AnalyticsData {
  ok: boolean;
  portfolio: {
    totalRevenue: number; totalExpenses: number; netProfit: number; profitMargin: number;
    activeProjects: number; totalProjects: number; healthScore: number; healthStatus: string;
  };
  costDrivers: Array<{ label: string; value: number; color: string }>;
  projectBreakdown: Array<{
    id: string; name: string; client: string; status: string;
    revenue: number; expenses: number; netProfit: number; profitMargin: number; progress: number;
    costBreakdown: { materials: number; labor: number; equipment: number; subcontractors: number; misc: number };
  }>;
  upcomingMaturities: Array<{ id: string; direction: string; counterparty: string; amount: number; dueDate: string; status: string }>;
  overdueAlerts: { checks: number; tasks: number; total: number };
}

export function AnalyticsView() {
  const language = useAppStore((s) => s.language);
  const openProject = useAppStore((s) => s.openProject);
  const setView = useAppStore((s) => s.setView);
  const { t } = useI18n();
  const { data, loading, error, refetch } = useFetch<AnalyticsData>("/api/analytics");

  // Error fallback: show error banner with retry button.
  if (error && !loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <DuotoneIcon icon={<BarChart3 />} variant="navy" size="sm" />
            {t("analytics.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("analytics.subtitle")}</p>
        </div>
        <FetchError error={error} onRetry={refetch} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!data) return null;
  const { portfolio: pf, costDrivers, projectBreakdown, upcomingMaturities, overdueAlerts } = data;

  const chartData = projectBreakdown.map((p) => ({
    name: p.name.length > 12 ? p.name.slice(0, 12) + "…" : p.name,
    revenue: Math.round(p.revenue / 1000),
    expenses: Math.round(p.expenses / 1000),
    net: Math.round(p.netProfit / 1000),
    margin: p.profitMargin,
  }));

  const healthColor = pf.healthStatus === "healthy" ? "text-success" : pf.healthStatus === "warning" ? "text-warning" : "text-destructive";
  const healthBg = pf.healthStatus === "healthy" ? "bg-success/10" : pf.healthStatus === "warning" ? "bg-warning/10" : "bg-destructive/10";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
          <DuotoneIcon icon={<BarChart3 />} variant="navy" size="sm" />
          {t("analytics.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("analytics.subtitle")}</p>
      </div>

      {/* Portfolio stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t("analytics.totalRevenue")}</p>
                <p className="text-xl font-bold text-success mt-1">{formatCurrencyCompact(pf.totalRevenue, language)}</p>
              </div>
              <DuotoneIcon icon={<TrendingUp />} variant="success" size="sm" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t("analytics.totalExpenses")}</p>
                <p className="text-xl font-bold text-destructive mt-1">{formatCurrencyCompact(pf.totalExpenses, language)}</p>
              </div>
              <DuotoneIcon icon={<TrendingDown />} variant="destructive" size="sm" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t("analytics.netProfit")}</p>
                <p className={`text-xl font-bold mt-1 ${pf.netProfit >= 0 ? "text-success" : "text-destructive"}`}>{formatCurrencyCompact(pf.netProfit, language)}</p>
              </div>
              <DuotoneIcon icon={<Wallet />} variant={pf.netProfit >= 0 ? "success" : "destructive"} size="sm" />
            </div>
          </CardContent>
        </Card>
        <Card className={healthBg}>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t("analytics.healthScore")}</p>
                <p className={`text-xl font-bold mt-1 ${healthColor}`}>{pf.healthScore}/100</p>
                <p className={`text-xs ${healthColor} font-medium`}>{t(`analytics.${pf.healthStatus}`)}</p>
              </div>
              <CheckCircle2 className={`h-8 w-8 ${healthColor}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue vs Expenses chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" /> {t("analytics.revenueVsExpenses")}
          </CardTitle>
          <CardDescription>{t("analytics.byProject")} (k MAD)</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <Tooltip
                contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => `${v}k MAD`}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="revenue" name={t("analytics.totalRevenue")} fill="#10b46b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name={t("analytics.totalExpenses")} fill="#f94144" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Profit margins */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("analytics.profitMargins")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {projectBreakdown.slice(0, 6).map((p) => (
              <button key={p.id} onClick={() => openProject(p.id)} className="w-full text-start">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium truncate">{p.name}</span>
                  <span className={`font-bold ${p.profitMargin >= 0 ? "text-success" : "text-destructive"}`}>{p.profitMargin}%</span>
                </div>
                <Progress value={Math.max(0, Math.min(100, p.profitMargin))} className="h-2" />
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Cost drivers pie */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("analytics.costDrivers")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={costDrivers} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={80} label={(e) => t(`analytics.${e.label}`)}>
                  {costDrivers.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v, language)} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {costDrivers.map((c, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm" style={{ background: c.color }} />
                    {t(`analytics.${c.label}`)}
                  </span>
                  <span className="font-medium">{formatCurrencyCompact(c.value, language)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming maturities + overdue alerts */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-primary" /> {t("analytics.upcomingMaturities")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingMaturities.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">{t("misc.noResults")}</p>
            ) : (
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {upcomingMaturities.map((c) => {
                  const d = daysUntil(c.dueDate);
                  const incoming = c.direction === "incoming";
                  return (
                    <div key={c.id} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-muted/50">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-md shrink-0 ${incoming ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                        {incoming ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{c.counterparty}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(c.dueDate, language)} · {d}j</p>
                      </div>
                      <span className={`text-sm font-semibold ${incoming ? "text-success" : "text-destructive"}`}>
                        {incoming ? "+" : "−"}{formatCurrencyCompact(c.amount, language)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" /> {t("analytics.overdueAlerts")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-destructive/10 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <FileCheck className="h-4 w-4 text-destructive" /> {t("search.checks")}
              </span>
              <span className="text-2xl font-bold text-destructive">{overdueAlerts.checks}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-warning/10 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <AlertTriangle className="h-4 w-4 text-warning" /> {t("nav.tasks")}
              </span>
              <span className="text-2xl font-bold text-warning">{overdueAlerts.tasks}</span>
            </div>
            <button onClick={() => setView("checks")} className="w-full text-sm text-primary hover:underline text-center pt-2">
              {t("dash.viewAll")} →
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
