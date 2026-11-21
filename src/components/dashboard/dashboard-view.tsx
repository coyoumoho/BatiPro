"use client";

import { useEffect, useState } from "react";
import {
  Building2, Users, Package, Wallet, TrendingUp, TrendingDown,
  MapPin, UserCircle, Calendar, HardHat, ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch } from "@/hooks/use-fetch";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { StatCard, EmptyState } from "./stat-card";

interface DashboardData {
  ok: boolean;
  stats: {
    activeProjects: number;
    totalCrew: number;
    materialSpend: number;
    budgetUtilization: number;
    projectsInProgress: number;
    totalBudget: number;
    totalSpent: number;
    income: number;
    expense: number;
    netProfit: number;
  };
  projects: Array<{
    id: string; name: string; client: string; location: string; status: string;
    budget: number; spent: number; progress: number; startDate: string;
    endDate: string | null; manager: string; crewSize: number;
  }>;
  crewByRole: Array<{ role: string; count: number }>;
  recentMaterials: Array<{
    id: string; item: string; quantity: number; unit: string;
    unitCost: number; totalCost: number; supplier: string;
    date: string; projectName: string;
  }>;
  financeSummary: { income: number; expense: number; net: number };
}

const statusColor: Record<string, string> = {
  active: "bg-success/15 text-success border-success/30",
  on_hold: "bg-warning/15 text-warning border-warning/30",
  completed: "bg-muted text-muted-foreground border-border",
};

export function DashboardView() {
  const tab = useAppStore((s) => s.tab);
  const setTab = useAppStore((s) => s.setTab);
  const language = useAppStore((s) => s.language);
  const setView = useAppStore((s) => s.setView);
  const { t } = useI18n();
  const { data, loading } = useFetch<DashboardData>("/api/dashboard");

  const stats = data?.stats;
  const projects = data?.projects ?? [];
  const recentMaterials = data?.recentMaterials ?? [];
  const crewByRole = data?.crewByRole ?? [];
  const finance = data?.financeSummary ?? { income: 0, expense: 0, net: 0 };

  const hasData = projects.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("dash.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("dash.subtitle")}</p>
      </div>

      {!hasData && !loading ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState message={t("dash.noData")} />
            <div className="flex justify-center pb-6">
              <Button onClick={() => setView("settings")}>{t("settings.restoreSample")}</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="w-full">
          <ScrollArea className="w-full">
            <TabsList className="inline-flex w-max">
              <TabsTrigger value="overview">{t("nav.dashboard")}</TabsTrigger>
              <TabsTrigger value="projects">{t("nav.projects")} ({projects.length})</TabsTrigger>
              <TabsTrigger value="crew">{t("nav.crew")}</TabsTrigger>
              <TabsTrigger value="materials">{t("nav.materials")}</TabsTrigger>
              <TabsTrigger value="finances">{t("nav.finances")}</TabsTrigger>
            </TabsList>
          </ScrollArea>

          <TabsContent value="overview" className="mt-6 space-y-6">
            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <StatCard
                label={t("dash.activeProjects")}
                value={loading ? "" : formatNumber(stats?.activeProjects ?? 0, language)}
                hint={`${stats?.projectsInProgress ?? 0} ${t("dash.projectsInProgress")}`}
                icon={<Building2 className="h-5 w-5" />}
                accent="primary"
                loading={loading}
              />
              <StatCard
                label={t("dash.totalCrew")}
                value={loading ? "" : formatNumber(stats?.totalCrew ?? 0, language)}
                hint={t("dash.crewByRole")}
                icon={<Users className="h-5 w-5" />}
                accent="chart"
                loading={loading}
              />
              <StatCard
                label={t("dash.materialSpend")}
                value={loading ? "" : formatCurrency(stats?.materialSpend ?? 0, language)}
                hint={t("dash.budgetUsed")}
                icon={<Package className="h-5 w-5" />}
                accent="warning"
                loading={loading}
              />
              <StatCard
                label={t("dash.budgetUtilization")}
                value={loading ? "" : `${stats?.budgetUtilization ?? 0}%`}
                hint={`${formatCurrency(stats?.totalSpent ?? 0, language)} / ${formatCurrency(stats?.totalBudget ?? 0, language)}`}
                icon={<Wallet className="h-5 w-5" />}
                accent="success"
                loading={loading}
              />
            </div>

            <div className="grid lg:grid-cols-3 gap-4">
              {/* Recent materials */}
              <Card className="lg:col-span-2">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{t("dash.recentMaterials")}</CardTitle>
                    <Button variant="ghost" size="sm" className="gap-1 text-xs h-7" onClick={() => setTab("materials")}>
                      {t("dash.viewAll")} <ArrowRight className="h-3 w-3 rtl-flip" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {loading ? (
                    <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
                  ) : recentMaterials.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">{t("misc.noResults")}</p>
                  ) : (
                    <div className="space-y-1">
                      {recentMaterials.map((m) => (
                        <div key={m.id} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-muted/50 transition-colors">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-warning/10 text-warning">
                            <Package className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{m.item}</p>
                            <p className="text-xs text-muted-foreground truncate">{m.projectName} · {m.supplier}</p>
                          </div>
                          <div className="text-end shrink-0">
                            <p className="text-sm font-semibold">{formatCurrency(m.totalCost, language)}</p>
                            <p className="text-xs text-muted-foreground">{formatNumber(m.quantity, language)} {m.unit}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Finance summary */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{t("dash.financialSummary")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-success/10 text-success">
                        <TrendingUp className="h-4 w-4" />
                      </div>
                      <span className="text-sm text-muted-foreground">{t("dash.income")}</span>
                    </div>
                    <span className="text-sm font-semibold text-success">{formatCurrency(finance.income, language)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-destructive/10 text-destructive">
                        <TrendingDown className="h-4 w-4" />
                      </div>
                      <span className="text-sm text-muted-foreground">{t("dash.expense")}</span>
                    </div>
                    <span className="text-sm font-semibold text-destructive">{formatCurrency(finance.expense, language)}</span>
                  </div>
                  <div className="h-px bg-border" />
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{t("dash.netProfit")}</span>
                    <span className={`text-base font-bold ${finance.net >= 0 ? "text-success" : "text-destructive"}`}>
                      {formatCurrency(finance.net, language)}
                    </span>
                  </div>
                  {/* budget utilization bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("dash.budgetUtilization")}</span>
                      <span className="font-medium">{stats?.budgetUtilization ?? 0}%</span>
                    </div>
                    <Progress value={stats?.budgetUtilization ?? 0} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Crew by role */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("dash.crewByRole")}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {loading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : crewByRole.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">{t("misc.noResults")}</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {crewByRole.map((c) => (
                      <div key={c.role} className="flex flex-col items-center justify-center rounded-lg border bg-card p-3 text-center">
                        <span className="text-2xl font-bold text-primary">{c.count}</span>
                        <span className="text-xs text-muted-foreground mt-0.5 capitalize">{t(`crew.role.${c.role}`)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="projects" className="mt-6">
            <ProjectsGrid projects={projects} loading={loading} />
          </TabsContent>

          <TabsContent value="crew" className="mt-6">
            <CrewSection loading={loading} />
          </TabsContent>

          <TabsContent value="materials" className="mt-6">
            <MaterialsSection loading={loading} />
          </TabsContent>

          <TabsContent value="finances" className="mt-6">
            <FinancesSection loading={loading} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function ProjectsGrid({ projects, loading }: { projects: DashboardData["projects"]; loading: boolean }) {
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 w-full" />)}
      </div>
    );
  }
  if (projects.length === 0) return <EmptyState message={t("misc.noResults")} />;

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {projects.map((p) => (
        <Card key={p.id} className="overflow-hidden flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="text-base leading-tight">{p.name}</CardTitle>
                <CardDescription className="mt-1 flex items-center gap-1 text-xs">
                  <UserCircle className="h-3 w-3" /> {p.client}
                </CardDescription>
              </div>
              <Badge variant="outline" className={`capitalize ${statusColor[p.status]}`}>
                {t(`proj.status.${p.status}`)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 flex-1 flex flex-col">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="h-3 w-3" /> {p.location}
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <HardHat className="h-3 w-3" /> {p.manager} · {p.crewSize} {t("nav.crew")}
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="h-3 w-3" /> {formatDate(p.startDate, language)}
                {p.endDate && <> → {formatDate(p.endDate, language)}</>}
              </div>
            </div>
            <div className="space-y-1.5 mt-auto">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{t("dash.budgetUsed")}</span>
                <span className="font-medium">{formatCurrency(p.spent, language)} / {formatCurrency(p.budget, language)}</span>
              </div>
              <Progress value={p.budget > 0 ? (p.spent / p.budget) * 100 : 0} className="h-2" />
              <div className="flex justify-between text-xs pt-1">
                <span className="text-muted-foreground">{t("proj.progress")}</span>
                <span className="font-bold text-primary">{p.progress}%</span>
              </div>
              <Progress value={p.progress} className="h-2" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

interface CrewItem {
  id: string; name: string; role: string; dailyRate: number; phone: string | null; status: string;
}

function CrewSection({ loading }: { loading: boolean }) {
  const { data, loading: l2 } = useFetch<{ ok: boolean; crew: CrewItem[] }>("/api/crew");
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const crew = data?.crew ?? [];
  const isLoading = loading || l2;

  if (isLoading) {
    return <Card><CardContent className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</CardContent></Card>;
  }
  if (crew.length === 0) return <EmptyState message={t("misc.noResults")} />;

  return (
    <Card>
      <CardContent className="p-0">
        <ScrollArea className="max-h-[70vh]">
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur z-10">
                <tr className="text-start">
                  <th className="text-start font-medium text-muted-foreground px-4 py-3">{t("admin.col.user")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3">{t("crew.role")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3 hidden sm:table-cell">{t("crew.phone")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3">{t("crew.dailyRate")}</th>
                </tr>
              </thead>
              <tbody>
                {crew.map((c) => (
                  <tr key={c.id} className="border-t hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                          {c.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                        </div>
                        <span className="font-medium">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="capitalize">{t(`crew.role.${c.role}`)}</Badge>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{c.phone || "—"}</td>
                    <td className="px-4 py-3 text-end font-semibold">{formatCurrency(c.dailyRate, language)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

interface MaterialItem {
  id: string; item: string; quantity: number; unit: string; unitCost: number;
  totalCost: number; supplier: string; date: string; projectId: string;
}

function MaterialsSection({ loading }: { loading: boolean }) {
  const { data, loading: l2 } = useFetch<{ ok: boolean; materials: MaterialItem[] }>("/api/materials");
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const materials = data?.materials ?? [];
  const isLoading = loading || l2;
  const [projectMap, setProjectMap] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/projects").then((r) => r.json()).then((j) => {
      const m: Record<string, string> = {};
      (j.projects as { id: string; name: string }[]).forEach((p) => (m[p.id] = p.name));
      setProjectMap(m);
    }).catch(() => {});
  }, []);

  if (isLoading) {
    return <Card><CardContent className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</CardContent></Card>;
  }
  if (materials.length === 0) return <EmptyState message={t("misc.noResults")} />;

  return (
    <Card>
      <CardContent className="p-0">
        <ScrollArea className="max-h-[70vh]">
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur z-10">
                <tr>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3">{t("mat.item")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3 hidden md:table-cell">{t("mat.project")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3 hidden sm:table-cell">{t("mat.supplier")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3">{t("mat.quantity")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3 hidden sm:table-cell">{t("mat.unitCost")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3">{t("mat.totalCost")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3 hidden lg:table-cell">{t("mat.date")}</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr key={m.id} className="border-t hover:bg-muted/40">
                    <td className="px-4 py-3 font-medium">{m.item}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{projectMap[m.projectId] || "—"}</td>
                    <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{m.supplier}</td>
                    <td className="px-4 py-3 text-end">{formatNumber(m.quantity, language)} {m.unit}</td>
                    <td className="px-4 py-3 text-end hidden sm:table-cell text-muted-foreground">{formatCurrency(m.unitCost, language)}</td>
                    <td className="px-4 py-3 text-end font-semibold">{formatCurrency(m.totalCost, language)}</td>
                    <td className="px-4 py-3 text-end hidden lg:table-cell text-muted-foreground">{formatDate(m.date, language)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

interface FinanceItem {
  id: string; type: string; category: string; amount: number; date: string; note: string | null; projectId: string;
}

function FinancesSection({ loading }: { loading: boolean }) {
  const { data, loading: l2 } = useFetch<{ ok: boolean; finances: FinanceItem[] }>("/api/finances");
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const finances = data?.finances ?? [];
  const isLoading = loading || l2;
  const [projectMap, setProjectMap] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/projects").then((r) => r.json()).then((j) => {
      const m: Record<string, string> = {};
      (j.projects as { id: string; name: string }[]).forEach((p) => (m[p.id] = p.name));
      setProjectMap(m);
    }).catch(() => {});
  }, []);

  if (isLoading) {
    return <Card><CardContent className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</CardContent></Card>;
  }
  if (finances.length === 0) return <EmptyState message={t("misc.noResults")} />;

  const totalIncome = finances.filter((f) => f.type === "income").reduce((s, f) => s + f.amount, 0);
  const totalExpense = finances.filter((f) => f.type === "expense").reduce((s, f) => s + f.amount, 0);

  return (
    <Card>
      <CardContent className="p-0">
        <div className="grid grid-cols-3 gap-3 p-4 border-b bg-muted/30">
          <div>
            <p className="text-xs text-muted-foreground">{t("dash.income")}</p>
            <p className="text-lg font-bold text-success">{formatCurrency(totalIncome, language)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t("dash.expense")}</p>
            <p className="text-lg font-bold text-destructive">{formatCurrency(totalExpense, language)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t("dash.netProfit")}</p>
            <p className={`text-lg font-bold ${totalIncome - totalExpense >= 0 ? "text-success" : "text-destructive"}`}>
              {formatCurrency(totalIncome - totalExpense, language)}
            </p>
          </div>
        </div>
        <ScrollArea className="max-h-[60vh]">
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur z-10">
                <tr>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3">{t("fin.type")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3">{t("fin.category")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3 hidden md:table-cell">{t("mat.project")}</th>
                  <th className="text-start font-medium text-muted-foreground px-4 py-3 hidden lg:table-cell">{t("fin.note")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3">{t("fin.amount")}</th>
                  <th className="text-end font-medium text-muted-foreground px-4 py-3 hidden sm:table-cell">{t("mat.date")}</th>
                </tr>
              </thead>
              <tbody>
                {finances.map((f) => (
                  <tr key={f.id} className="border-t hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={f.type === "income" ? "bg-success/10 text-success border-success/30" : "bg-destructive/10 text-destructive border-destructive/30"}>
                        {t(`fin.type.${f.type}`)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">{f.category}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{projectMap[f.projectId] || "—"}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{f.note || "—"}</td>
                    <td className={`px-4 py-3 text-end font-semibold ${f.type === "income" ? "text-success" : "text-destructive"}`}>
                      {f.type === "income" ? "+" : "−"}{formatCurrency(f.amount, language)}
                    </td>
                    <td className="px-4 py-3 text-end hidden sm:table-cell text-muted-foreground">{formatDate(f.date, language)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
