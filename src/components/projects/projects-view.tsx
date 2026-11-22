"use client";

import { useState } from "react";
import {
  Building2, Plus, MapPin, UserCircle, Calendar, HardHat, ArrowRight,
  ArrowLeft, TrendingUp, TrendingDown, Wallet, Banknote, Package,
  Wrench, Users, Loader2, ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatCurrency, formatCurrencyCompact, formatDate, toDateInputValue } from "@/lib/format";
import { toast } from "sonner";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { BudgetAlert } from "@/components/shared/budget-alert";
import { FetchError } from "@/components/shared/fetch-error";
import { EmptyState } from "@/components/dashboard/stat-card";
import { ClientProgressSection } from "@/components/client-progress/client-progress-view";

interface ProjectListItem {
  id: string;
  name: string;
  client: string;
  clientPhone: string | null;
  location: string;
  status: string;
  contractValue: number;
  budget: number;
  spent: number;
  progress: number;
  startDate: string;
  endDate: string | null;
  manager: string;
  crewSize: number;
  inflows: number;
  outflows: number;
  materialsCost: number;
  equipmentCost: number;
  workersCount: number;
  remainingBalance: number;
}

interface ProjectsResponse {
  ok: boolean;
  projects: ProjectListItem[];
}

const statusColor: Record<string, string> = {
  active: "bg-success/15 text-success border-success/30",
  on_hold: "bg-warning/15 text-warning border-warning/30",
  completed: "bg-muted text-muted-foreground border-border",
};

export function ProjectsView() {
  const openProject = useAppStore((s) => s.openProject);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const { data, loading } = useFetch<ProjectsResponse>("/api/projects");
  const [createOpen, setCreateOpen] = useState(false);

  const projects = data?.projects ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("proj.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("proj.subtitle")}</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5 self-start sm:self-auto">
          <Plus className="h-4 w-4" /> {t("proj.new")}
        </Button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
        </div>
      ) : projects.length === 0 ? (
        <Card><CardContent className="p-0">
          <EmptyState message={t("proj.noProjects")} />
          <div className="flex justify-center pb-6">
            <Button onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> {t("proj.new")}</Button>
          </div>
        </CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => {
            const netProfit = p.inflows - p.outflows;
            const budgetPct = p.budget > 0 ? Math.round((p.outflows / p.budget) * 100) : 0;
            const budgetOver = p.outflows > p.budget;
            return (
              <Card key={p.id} className="overflow-hidden flex flex-col hover:shadow-md transition-shadow cursor-pointer" onClick={() => openProject(p.id)}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex items-start gap-2.5">
                      <DuotoneIcon icon={<Building2 />} variant="navy" size="sm" />
                      <div className="min-w-0">
                        <CardTitle className="text-base leading-tight">{p.name}</CardTitle>
                        <CardDescription className="mt-1 flex items-center gap-1 text-xs">
                          <UserCircle className="h-3 w-3" /> {p.client}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="outline" className={statusColor[p.status]}>
                      {t(`proj.status.${p.status}`)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-0 flex-1 flex flex-col">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {p.location}
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <HardHat className="h-3 w-3" /> {p.manager || "—"} · {p.workersCount} {t("proj.crewSize")}
                    </div>
                  </div>

                  <div className="rounded-lg bg-muted/50 p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{t("proj.netProfit")}</span>
                      <span className={`font-bold text-sm ${netProfit >= 0 ? "text-success" : "text-destructive"}`}>
                        {formatCurrencyCompact(netProfit, language)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{t("proj.clientBalance")}</span>
                      <span className="font-medium">{formatCurrencyCompact(p.remainingBalance, language)}</span>
                    </div>
                  </div>

                  <BudgetAlert utilizedPct={budgetPct} over={budgetOver} />

                  <div className="space-y-1.5 mt-auto pt-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{t("proj.progress")}</span>
                      <span className="font-bold text-primary">{p.progress}%</span>
                    </div>
                    <Progress value={p.progress} className="h-2" />
                  </div>

                  <Button variant="ghost" size="sm" className="w-full gap-1 text-xs h-8 mt-1">
                    {t("proj.openDetail")} <ChevronRight className="h-3.5 w-3.5 rtl-flip" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

function CreateProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [location, setLocation] = useState("");
  const [manager, setManager] = useState("");
  const [contractValue, setContractValue] = useState("");
  const [budget, setBudget] = useState("");
  const [startDate, setStartDate] = useState(toDateInputValue(new Date()));
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setName(""); setClient(""); setClientPhone(""); setClientEmail("");
    setLocation(""); setManager(""); setContractValue(""); setBudget("");
    setStartDate(toDateInputValue(new Date())); setEndDate(""); setDescription("");
  };

  const submit = async () => {
    if (!name || !client || !location) return;
    setLoading(true);
    const res = await apiRequest("/api/projects", "POST", {
      name, client, clientPhone, clientEmail, location, manager,
      contractValue: Number(contractValue) || 0,
      budget: Number(budget) || 0,
      startDate, endDate: endDate || null, description,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.projectCreated"));
      reset();
      onOpenChange(false);
      setTimeout(() => window.location.reload(), 400);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("proj.new")}</DialogTitle>
          <DialogDescription>{t("proj.subtitle")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="p-name">{t("proj.name")} *</Label>
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("proj.namePlaceholder")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-client">{t("proj.client")} *</Label>
              <Input id="p-client" value={client} onChange={(e) => setClient(e.target.value)} placeholder={t("proj.clientPlaceholder")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-phone">{t("proj.clientPhone")}</Label>
              <Input id="p-phone" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="+212 6.." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-loc">{t("proj.location")} *</Label>
              <Input id="p-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("proj.locationPlaceholder")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-mgr">{t("proj.manager")}</Label>
              <Input id="p-mgr" value={manager} onChange={(e) => setManager(e.target.value)} placeholder={t("proj.managerPlaceholder")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-cv">{t("proj.contractValue")} (MAD)</Label>
              <Input id="p-cv" type="number" value={contractValue} onChange={(e) => setContractValue(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-bg">{t("proj.budget")} (MAD)</Label>
              <Input id="p-bg" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-sd">{t("proj.startDate")}</Label>
              <Input id="p-sd" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-ed">{t("proj.endDate")}</Label>
              <Input id="p-ed" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">{t("settings.dataManagement")}</Label>
            <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>{t("proj.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !name || !client || !location}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Plus className="h-4 w-4 me-1.5" />}
            {t("proj.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ProjectDetail {
  ok: boolean;
  project: ProjectListItem;
  workers: Array<{ id: string; name: string; trade: string | null; dailyRate: number; payType: string; phone: string | null }>;
  payments: Array<{ id: string; type: string; amount: number; date: string; method: string; note: string | null }>;
  materials: Array<{ id: string; item: string; quantity: number; unit: string; totalCost: number; supplier: string; date: string }>;
  finances: Array<{ id: string; type: string; category: string; amount: number; date: string; note: string | null }>;
  advances: Array<{ id: string; amount: number; date: string; note: string | null }>;
  checks: Array<{ id: string; direction: string; counterparty: string; amount: number; dueDate: string; status: string }>;
  summary: {
    inflows: number;
    materialsCost: number;
    laborCost: number;
    miscExpenses: number;
    equipmentCost: number;
    subcontractorCost: number;
    totalAdvances: number;
    totalOutflows: number;
    netProfit: number;
    remainingBalance: number;
    profitMargin: number;
    budgetUtilization: number;
    budgetOver: boolean;
    contractValue: number;
    budget: number;
  };
}

export function ProjectDetailView({ projectId }: { projectId: string }) {
  const closeProject = useAppStore((s) => s.closeProject);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const { data, loading, error, refetch } = useFetch<ProjectDetail>(`/api/projects/${projectId}`);
  const [payOpen, setPayOpen] = useState(false);

  // Error fallback: show error banner with retry button.
  if (error && !loading && !data) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={closeProject} className="h-9 w-9 shrink-0">
            <ArrowLeft className="h-4 w-4 rtl-flip" />
          </Button>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight pt-1">{t("proj.title")}</h1>
        </div>
        <FetchError error={error} onRetry={refetch} />
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { project, summary, payments, materials } = data;
  const netProfit = summary.netProfit;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={closeProject} className="h-9 w-9 shrink-0">
          <ArrowLeft className="h-4 w-4 rtl-flip" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{project.name}</h1>
            <Badge variant="outline" className={statusColor[project.status]}>{t(`proj.status.${project.status}`)}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1"><UserCircle className="h-3.5 w-3.5" /> {project.client}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {project.location}</span>
            {project.endDate && <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {formatDate(project.endDate, language)}</span>}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">{t("proj.contractValue")}</p>
                <p className="text-xl font-bold mt-1">{formatCurrency(summary.contractValue, language)}</p>
              </div>
              <DuotoneIcon icon={<Banknote />} variant="navy" size="sm" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">{t("proj.detail.paymentsReceived")}</p>
                <p className="text-xl font-bold mt-1 text-success">{formatCurrency(summary.inflows, language)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("proj.detail.remainingBalance")}: {formatCurrency(summary.remainingBalance, language)}</p>
              </div>
              <DuotoneIcon icon={<TrendingUp />} variant="success" size="sm" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">{t("proj.detail.outflow.total")}</p>
                <p className="text-xl font-bold mt-1 text-destructive">{formatCurrency(summary.totalOutflows, language)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("proj.budgetUsed")}: {summary.budgetUtilization}%</p>
              </div>
              <DuotoneIcon icon={<TrendingDown />} variant="destructive" size="sm" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">{t("proj.detail.netProfit")}</p>
                <p className={`text-xl font-bold mt-1 ${netProfit >= 0 ? "text-success" : "text-destructive"}`}>{formatCurrency(netProfit, language)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("proj.detail.profitMargin")}: {summary.profitMargin}%</p>
              </div>
              <DuotoneIcon icon={<Wallet />} variant={netProfit >= 0 ? "success" : "destructive"} size="sm" />
            </div>
          </CardContent>
        </Card>
      </div>

      <BudgetAlert utilizedPct={summary.budgetUtilization} over={summary.budgetOver} />

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <DuotoneIcon icon={<TrendingUp />} variant="success" size="sm" />
                {t("proj.detail.clientPayments")}
              </CardTitle>
              <Button size="sm" variant="outline" className="gap-1 h-8" onClick={() => setPayOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> {t("proj.detail.addPayment")}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">{t("proj.detail.noPayments")}</p>
            ) : (
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2 px-2 rounded-md hover:bg-muted/50">
                    <div className="min-w-0">
                      <p className="text-sm font-medium capitalize">{t(`pay.type.${p.type}`)}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(p.date, language)} · {t(`pay.method.${p.method}`)}</p>
                    </div>
                    <span className="text-sm font-semibold text-success">+{formatCurrency(p.amount, language)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <DuotoneIcon icon={<TrendingDown />} variant="destructive" size="sm" />
              {t("proj.detail.outflows")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <OutflowRow icon={<Package />} label={t("proj.detail.outflow.materials")} amount={summary.materialsCost} total={summary.totalOutflows} language={language} />
            <OutflowRow icon={<HardHat />} label={t("proj.detail.outflow.labor")} amount={summary.laborCost} total={summary.totalOutflows} language={language} />
            <OutflowRow icon={<Wrench />} label={t("proj.detail.outflow.equipment")} amount={summary.equipmentCost} total={summary.totalOutflows} language={language} />
            {summary.subcontractorCost > 0 && (
              <OutflowRow icon={<Users />} label={t("proj.detail.outflow.subcontractors")} amount={summary.subcontractorCost} total={summary.totalOutflows} language={language} />
            )}
            {summary.miscExpenses > 0 && (
              <OutflowRow icon={<Wallet />} label={t("proj.detail.outflow.misc")} amount={summary.miscExpenses} total={summary.totalOutflows} language={language} />
            )}
            <div className="h-px bg-border" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t("proj.detail.outflow.total")}</span>
              <span className="text-base font-bold text-destructive">{formatCurrency(summary.totalOutflows, language)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t">
              <span className="text-sm font-semibold flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-primary" /> {t("proj.detail.netProfit")}
              </span>
              <span className={`text-base font-bold ${netProfit >= 0 ? "text-success" : "text-destructive"}`}>{formatCurrency(netProfit, language)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <DuotoneIcon icon={<Users />} variant="navy" size="sm" />
              {t("proj.crewSize")} ({data.workers.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {data.workers.map((w) => (
                <div key={w.id} className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">
                      {w.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{w.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{w.trade ? t(`trade.${w.trade}`) : "—"}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatCurrency(w.dailyRate, language)}/j</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <DuotoneIcon icon={<Package />} variant="warning" size="sm" />
              {t("dash.recentMaterials")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {materials.slice(0, 8).map((m) => (
                <div key={m.id} className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{m.item}</p>
                    <p className="text-xs text-muted-foreground truncate">{m.supplier}</p>
                  </div>
                  <span className="text-sm font-semibold">{formatCurrency(m.totalCost, language)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <ClientProgressSection projectId={projectId} />

      <AddPaymentDialog projectId={projectId} open={payOpen} onOpenChange={setPayOpen} />
    </div>
  );
}

function OutflowRow({ icon, label, amount, total, language }: { icon: React.ReactNode; label: string; amount: number; total: number; language: string }) {
  const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-muted-foreground">
          <span className="text-primary">{icon}</span>
          {label}
        </span>
        <span className="font-medium">{formatCurrency(amount, language)}</span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}

function AddPaymentDialog({ projectId, open, onOpenChange }: { projectId: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const [type, setType] = useState("installment");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!amount || !date) return;
    setLoading(true);
    const res = await apiRequest("/api/client-payments", "POST", {
      projectId, type, amount: Number(amount), date, method, note,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.paymentAdded"));
      setAmount(""); setNote("");
      onOpenChange(false);
      setTimeout(() => window.location.reload(), 400);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("proj.detail.addPayment")}</DialogTitle>
          <DialogDescription>{t("proj.detail.clientPayments")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("pay.type")}</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="advance">{t("pay.type.advance")}</SelectItem>
                  <SelectItem value="installment">{t("pay.type.installment")}</SelectItem>
                  <SelectItem value="final">{t("pay.type.final")}</SelectItem>
                  <SelectItem value="other">{t("pay.type.other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("pay.method")}</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{t("pay.method.cash")}</SelectItem>
                  <SelectItem value="check">{t("pay.method.check")}</SelectItem>
                  <SelectItem value="transfer">{t("pay.method.transfer")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("pay.amount")} (MAD) *</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("pay.date")} *</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("pay.note")}</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !amount}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : null}
            {t("pay.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
