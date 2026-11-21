"use client";

import { useState, useEffect, useCallback } from "react";
import {
  HardHat, Users, CalendarClock, Wallet, Plus, Loader2, ChevronLeft,
  ChevronRight, Check, Clock, AlertCircle, X, TrendingUp, Banknote,
  User as UserIcon, Phone,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatCurrency, formatNumber, formatDate, toDateInputValue } from "@/lib/format";
import { toast } from "sonner";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { TRADE_PRESETS, getTradeIcon } from "@/lib/trades";
import { EmptyState } from "@/components/dashboard/stat-card";

interface Worker {
  id: string;
  name: string;
  role: string;
  trade: string | null;
  projectId: string;
  dailyRate: number;
  monthlySalary: number;
  payType: string;
  phone: string | null;
  status: string;
  hireDate: string | null;
}
interface Project { id: string; name: string; client: string; }

interface WorkersResponse { ok: boolean; workers: Worker[]; }
interface ProjectsResponse { ok: boolean; projects: Project[]; }

export function WorkforceView() {
  const workforceTab = useAppStore((s) => s.workforceTab);
  const setWorkforceTab = useAppStore((s) => s.setWorkforceTab);
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("wf.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t("wf.subtitle")}</p>
      </div>

      <Tabs value={workforceTab} onValueChange={(v) => setWorkforceTab(v as typeof workforceTab)}>
        <ScrollArea className="w-full">
          <TabsList className="inline-flex w-max">
            <TabsTrigger value="workers" className="gap-1.5"><Users className="h-4 w-4" /> {t("wf.tab.workers")}</TabsTrigger>
            <TabsTrigger value="attendance" className="gap-1.5"><CalendarClock className="h-4 w-4" /> {t("wf.tab.attendance")}</TabsTrigger>
            <TabsTrigger value="payroll" className="gap-1.5"><Wallet className="h-4 w-4" /> {t("wf.tab.payroll")}</TabsTrigger>
          </TabsList>
        </ScrollArea>

        <TabsContent value="workers" className="mt-6"><WorkersTab /></TabsContent>
        <TabsContent value="attendance" className="mt-6"><AttendanceTab /></TabsContent>
        <TabsContent value="payroll" className="mt-6"><PayrollTab /></TabsContent>
      </Tabs>
    </div>
  );
}

// ============ WORKERS TAB ============
function WorkersTab() {
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const { data: projectsData } = useFetch<ProjectsResponse>("/api/projects");
  const [selectedProject, setSelectedProject] = useState<string>("");
  const { data, loading } = useFetch<WorkersResponse>(`/api/workers${selectedProject ? `?projectId=${selectedProject}` : ""}`);
  const [addOpen, setAddOpen] = useState(false);
  const [presetTrade, setPresetTrade] = useState<string | null>(null);

  const workers = data?.workers ?? [];
  const projects = projectsData?.projects ?? [];

  const dailyCount = workers.filter((w) => w.payType === "daily").length;
  const monthlyCount = workers.filter((w) => w.payType === "monthly").length;

  const handlePreset = (tradeKey: string) => {
    if (projects.length === 0) {
      toast.error(t("toast.error"));
      return;
    }
    setPresetTrade(tradeKey === "custom" ? "custom" : tradeKey);
    setAddOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatMini label={t("wf.totalWorkers")} value={formatNumber(workers.length, language)} icon={<Users />} variant="navy" loading={loading} />
        <StatMini label={t("wf.dailyWorkers")} value={formatNumber(dailyCount, language)} icon={<HardHat />} variant="orange" loading={loading} />
        <StatMini label={t("wf.monthlyWorkers")} value={formatNumber(monthlyCount, language)} icon={<Banknote />} variant="success" loading={loading} />
      </div>

      {/* Quick-add trade presets */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <DuotoneIcon icon={<HardHat />} variant="orange" size="sm" />
            {t("wf.quickAdd")}
          </CardTitle>
          <CardDescription className="text-xs">{t("wf.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {TRADE_PRESETS.map((preset) => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.key}
                  onClick={() => handlePreset(preset.key)}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border p-3 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer group"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-semibold leading-tight">{t(`trade.${preset.key}`)}</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">{t(`trade.${preset.key}.desc`)}</p>
                  </div>
                </button>
              );
            })}
            <button
              onClick={() => handlePreset("custom")}
              className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed p-3 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer group"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground group-hover:bg-navy group-hover:text-navy-foreground transition-colors">
                <Plus className="h-5 w-5" />
              </div>
              <div className="text-center">
                <p className="text-xs font-semibold leading-tight">{t("wf.custom")}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">{t("trade.custom.desc")}</p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-2 items-center">
        <Select value={selectedProject || "__all__"} onValueChange={(v) => setSelectedProject(v === "__all__" ? "" : v)}>
          <SelectTrigger className="w-full sm:w-64"><SelectValue placeholder={t("misc.all")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{t("misc.all")} {t("nav.projects")}</SelectItem>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Workers list */}
      {loading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : workers.length === 0 ? (
        <Card><CardContent className="p-0"><EmptyState message={t("wf.noWorkers")} /></CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {workers.map((w) => {
            const TradeIcon = getTradeIcon(w.trade);
            return (
              <Card key={w.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-4 flex items-center gap-3">
                  <DuotoneIcon icon={<TradeIcon />} variant="orange" size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{w.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{w.trade ? t(`trade.${w.trade}`) : "—"}</p>
                    {w.phone && <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3" /> {w.phone}</p>}
                  </div>
                  <div className="text-end shrink-0">
                    <Badge variant="outline" className={w.payType === "monthly" ? "border-success/30 text-success" : "border-primary/30 text-primary"}>
                      {w.payType === "monthly" ? formatCurrency(w.monthlySalary, language) : `${formatCurrency(w.dailyRate, language)}/j`}
                    </Badge>
                    <p className="text-[10px] text-muted-foreground mt-1">{t(`wf.payType.${w.payType}`)}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AddWorkerDialog
        key={presetTrade || "none"}
        open={addOpen}
        onOpenChange={(v) => { setAddOpen(v); if (!v) setPresetTrade(null); }}
        presetTrade={presetTrade}
        projects={projects}
      />
    </div>
  );
}

function StatMini({ label, value, icon, variant, loading }: { label: string; value: string; icon: React.ReactNode; variant: "orange" | "navy" | "success" | "warning" | "destructive"; loading?: boolean }) {
  return (
    <Card>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-center gap-2.5">
          <DuotoneIcon icon={icon} variant={variant} size="sm" />
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{label}</p>
            <p className="text-lg sm:text-xl font-bold">{loading ? "—" : value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AddWorkerDialog({ open, onOpenChange, presetTrade, projects }: { open: boolean; onOpenChange: (v: boolean) => void; presetTrade: string | null; projects: Project[]; }) {
  const { t } = useI18n();
  // Initialize from the preset trade (parent remounts via key when it changes).
  const [name, setName] = useState("");
  const [trade, setTrade] = useState<string>(presetTrade || "khaddam");
  const [projectId, setProjectId] = useState<string>(projects[0]?.id || "");
  const [payType, setPayType] = useState<"daily" | "monthly">("daily");
  const preset = TRADE_PRESETS.find((p) => p.key === presetTrade);
  const [dailyRate, setDailyRate] = useState<string>(preset ? String(preset.defaultDailyRate) : "");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const reset = () => { setName(""); setPhone(""); setDailyRate(""); setMonthlySalary(""); };

  const submit = async () => {
    if (!name || !projectId) return;
    setLoading(true);
    const res = await apiRequest("/api/workers", "POST", {
      name, trade, projectId, payType,
      dailyRate: Number(dailyRate) || 0,
      monthlySalary: Number(monthlySalary) || 0,
      phone, hireDate: toDateInputValue(new Date()),
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.workerAdded"));
      reset();
      onOpenChange(false);
      setTimeout(() => window.location.reload(), 400);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HardHat className="h-5 w-5 text-primary" /> {t("wf.addWorker")}
          </DialogTitle>
          <DialogDescription>{trade !== "custom" ? t(`trade.${trade}.desc`) : t("trade.custom.desc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("wf.name")} *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("wf.namePlaceholder")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("wf.trade")}</Label>
              <Select value={trade} onValueChange={setTrade}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...TRADE_PRESETS.map((p) => p.key), "custom"].map((k) => (
                    <SelectItem key={k} value={k}>{t(`trade.${k}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("wf.project")} *</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("wf.payType")}</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPayType("daily")}
                className={cn("rounded-lg border p-2.5 text-sm font-medium transition-colors", payType === "daily" ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted/50")}
              >
                {t("wf.payType.daily")}
              </button>
              <button
                onClick={() => setPayType("monthly")}
                className={cn("rounded-lg border p-2.5 text-sm font-medium transition-colors", payType === "monthly" ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted/50")}
              >
                {t("wf.payType.monthly")}
              </button>
            </div>
          </div>
          {payType === "daily" ? (
            <div className="space-y-1.5">
              <Label>{t("wf.dailyRate")}</Label>
              <Input type="number" value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} placeholder="0" />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>{t("wf.monthlySalary")}</Label>
              <Input type="number" value={monthlySalary} onChange={(e) => setMonthlySalary(e.target.value)} placeholder="0" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>{t("wf.phone")}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6.." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>{t("wf.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !name || !projectId}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Plus className="h-4 w-4 me-1.5" />}
            {t("wf.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ ATTENDANCE TAB ============
interface AttendanceServerItem { id: string; workerId: string; status: string; overtimeHours: number; date: string; }
interface AttendanceResponse { ok: boolean; attendance: AttendanceServerItem[]; }

function AttendanceTab() {
  const { t } = useI18n();
  const { data: projectsData } = useFetch<ProjectsResponse>("/api/projects");
  const projects = projectsData?.projects ?? [];
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [date, setDate] = useState(toDateInputValue(new Date()));

  // Derived effective project: fall back to first project when none selected yet.
  const effectiveProject = selectedProject || projects[0]?.id || "";

  const shiftDay = (delta: number) => {
    const d = new Date(date);
    d.setDate(d.getDate() + delta);
    setDate(toDateInputValue(d));
  };

  if (!effectiveProject && projects.length === 0) {
    return <Card><CardContent className="p-0"><EmptyState message={t("att.selectProject")} /></CardContent></Card>;
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <Select value={effectiveProject || "__none__"} onValueChange={(v) => v !== "__none__" && setSelectedProject(v)}>
              <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder={t("att.selectProject")} /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1.5 flex-1">
              <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => shiftDay(-1)}>
                <ChevronLeft className="h-4 w-4 rtl-flip" />
              </Button>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="flex-1" />
              <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => shiftDay(1)}>
                <ChevronRight className="h-4 w-4 rtl-flip" />
              </Button>
              <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setDate(toDateInputValue(new Date()))}>{t("att.today")}</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {effectiveProject && (
        <AttendanceGrid
          key={`${effectiveProject}|${date}`}
          projectId={effectiveProject}
          date={date}
        />
      )}
    </div>
  );
}

/** Inner grid that holds local edits; remounts (via key) when project/date change. */
function AttendanceGrid({ projectId, date }: { projectId: string; date: string }) {
  const { t } = useI18n();
  const { data: workersData, loading } = useFetch<WorkersResponse>(`/api/workers?projectId=${projectId}`);
  const { data: attData } = useFetch<AttendanceResponse>(`/api/attendance?projectId=${projectId}&date=${date}`);
  const workers = workersData?.workers ?? [];
  const [localEdits, setLocalEdits] = useState<Map<string, { status: string; overtimeHours: number }>>(new Map());
  const [saving, setSaving] = useState(false);

  // Merge server attendance with local edits (pure derivation, no effect).
  const records = (() => {
    const m = new Map<string, { status: string; overtimeHours: number }>();
    for (const a of attData?.attendance ?? []) {
      m.set(a.workerId, { status: a.status, overtimeHours: a.overtimeHours });
    }
    for (const [wid, val] of localEdits) {
      m.set(wid, val);
    }
    return m;
  })();

  const setStatus = (workerId: string, status: string) => {
    setLocalEdits((prev) => {
      const m = new Map(prev);
      const existing = records.get(workerId);
      m.set(workerId, { status, overtimeHours: existing?.overtimeHours || 0 });
      return m;
    });
  };

  const setOT = (workerId: string, hours: number) => {
    setLocalEdits((prev) => {
      const m = new Map(prev);
      const existing = records.get(workerId);
      m.set(workerId, { status: existing?.status || "overtime", overtimeHours: hours });
      return m;
    });
  };

  const save = async () => {
    setSaving(true);
    const entries = Array.from(records.entries()).map(([workerId, r]) => ({
      workerId, status: r.status, overtimeHours: r.overtimeHours,
    }));
    if (entries.length === 0) { setSaving(false); return; }
    const res = await apiRequest("/api/attendance", "POST", { projectId, date, entries }, { onError: () => toast.error(t("toast.error")) });
    setSaving(false);
    if (res.ok) {
      toast.success(t("att.saved"));
      setLocalEdits(new Map());
    }
  };

  const activeWorkers = workers.filter((w) => w.status === "active");
  const summary = {
    present: Array.from(records.values()).filter((r) => r.status === "present").length,
    half: Array.from(records.values()).filter((r) => r.status === "half_day").length,
    ot: Array.from(records.values()).filter((r) => r.status === "overtime").length,
    absent: Array.from(records.values()).filter((r) => r.status === "absent").length,
  };

  return (
    <>
      {/* Summary chips */}
      <div className="grid grid-cols-4 gap-2">
        <SummaryChip label={t("att.presentCount")} value={summary.present} variant="success" icon={<Check className="h-3 w-3" />} />
        <SummaryChip label={t("att.halfCount")} value={summary.half} variant="warning" icon={<Clock className="h-3 w-3" />} />
        <SummaryChip label={t("att.otCount")} value={summary.ot} variant="orange" icon={<TrendingUp className="h-3 w-3" />} />
        <SummaryChip label={t("att.absentCount")} value={summary.absent} variant="destructive" icon={<X className="h-3 w-3" />} />
      </div>

      {/* Attendance grid */}
      {loading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : activeWorkers.length === 0 ? (
        <Card><CardContent className="p-0"><EmptyState message={t("att.noWorkers")} /></CardContent></Card>
      ) : (
        <div className="space-y-2">
          {activeWorkers.map((w) => {
            const TradeIcon = getTradeIcon(w.trade);
            const rec = records.get(w.id);
            const status = rec?.status;
            return (
              <Card key={w.id} className="overflow-hidden">
                <CardContent className="p-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <DuotoneIcon icon={<TradeIcon />} variant="orange" size="sm" />
                      <div className="min-w-0">
                        <p className="font-medium truncate text-sm">{w.name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{w.trade ? t(`trade.${w.trade}`) : "—"} · {formatCurrency(w.dailyRate, "")}/j</p>
                      </div>
                    </div>
                    {/* Status buttons */}
                    <div className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-1.5">
                      <StatusBtn active={status === "present"} onClick={() => setStatus(w.id, "present")} label={t("att.present")} icon={<Check className="h-3.5 w-3.5" />} color="success" />
                      <StatusBtn active={status === "half_day"} onClick={() => setStatus(w.id, "half_day")} label="0.5" icon={<Clock className="h-3.5 w-3.5" />} color="warning" />
                      <StatusBtn active={status === "overtime"} onClick={() => setStatus(w.id, "overtime")} label={t("att.overtime")} icon={<TrendingUp className="h-3.5 w-3.5" />} color="orange" />
                      <StatusBtn active={status === "absent"} onClick={() => setStatus(w.id, "absent")} label={t("att.absent")} icon={<X className="h-3.5 w-3.5" />} color="destructive" />
                    </div>
                    {/* OT hours */}
                    {status === "overtime" && (
                      <div className="flex items-center gap-1.5">
                        <Label className="text-xs whitespace-nowrap">{t("att.overtimeHours")}</Label>
                        <Input
                          type="number"
                          min={0}
                          max={12}
                          value={rec?.overtimeHours || 0}
                          onChange={(e) => setOT(w.id, Number(e.target.value) || 0)}
                          className="w-16 h-8 text-center"
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Save bar */}
      {activeWorkers.length > 0 && (
        <div className="sticky bottom-4 flex justify-end">
          <Button onClick={save} disabled={saving || records.size === 0} className="gap-1.5 shadow-lg">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {t("att.save")}
          </Button>
        </div>
      )}
    </>
  );
}

function SummaryChip({ label, value, variant, icon }: { label: string; value: number; variant: "success" | "warning" | "orange" | "destructive"; icon: React.ReactNode }) {
  const colorMap = {
    success: "text-success bg-success/10",
    warning: "text-warning bg-warning/10",
    orange: "text-primary bg-primary/10",
    destructive: "text-destructive bg-destructive/10",
  };
  return (
    <div className="rounded-lg border p-2.5 text-center">
      <div className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", colorMap[variant])}>
        {icon} {value}
      </div>
      <p className="text-[10px] text-muted-foreground mt-1 truncate">{label}</p>
    </div>
  );
}

function StatusBtn({ active, onClick, label, icon, color }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode; color: "success" | "warning" | "orange" | "destructive" }) {
  const activeMap = {
    success: "bg-success text-success-foreground border-success",
    warning: "bg-warning text-warning-foreground border-warning",
    orange: "bg-primary text-primary-foreground border-primary",
    destructive: "bg-destructive text-destructive-foreground border-destructive",
  };
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors min-w-[44px]",
        active ? activeMap[color] : "border-border text-muted-foreground hover:bg-muted"
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

// ============ PAYROLL TAB ============
interface PayrollRow {
  workerId: string;
  name: string;
  trade: string;
  payType: string;
  dailyRate: number;
  monthlySalary: number;
  phone: string | null;
  daysWorked: number;
  overtimeHours: number;
  earned: number;
  advances: number;
  balanceDue: number;
}
interface PayrollResponse {
  ok: boolean;
  rows: PayrollRow[];
  totals: { earned: number; advances: number; balanceDue: number; workers: number };
  period: { from: string; to: string };
}

function PayrollTab() {
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const { data: projectsData } = useFetch<ProjectsResponse>("/api/projects");
  const projects = projectsData?.projects ?? [];
  const [selectedProject, setSelectedProject] = useState<string>("");
  const now = new Date();
  const [from, setFrom] = useState(toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(toDateInputValue(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
  const [advOpen, setAdvOpen] = useState(false);
  const [advWorker, setAdvWorker] = useState<PayrollRow | null>(null);

  const url = `/api/workforce-summary?${selectedProject ? `projectId=${selectedProject}&` : ""}from=${from}&to=${to}`;
  const { data, loading } = useFetch<PayrollResponse>(url);

  const rows = data?.rows ?? [];
  const totals = data?.totals ?? { earned: 0, advances: 0, balanceDue: 0, workers: 0 };

  return (
    <div className="space-y-4">
      {/* Totals */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatMini label={t("payroll.totalOwed")} value={formatCurrency(totals.earned, language)} icon={<Wallet />} variant="navy" loading={loading} />
        <StatMini label={t("payroll.totalAdvances")} value={formatCurrency(totals.advances, language)} icon={<Banknote />} variant="warning" loading={loading} />
        <StatMini label={t("payroll.netOwed")} value={formatCurrency(totals.balanceDue, language)} icon={<TrendingUp />} variant={totals.balanceDue >= 0 ? "success" : "destructive"} loading={loading} />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <Select value={selectedProject || "__all__"} onValueChange={(v) => setSelectedProject(v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder={t("payroll.allProjects")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">{t("payroll.allProjects")}</SelectItem>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1.5 flex-1">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="flex-1" />
              <span className="text-muted-foreground text-sm">—</span>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="flex-1" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payroll table */}
      {loading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : rows.length === 0 ? (
        <Card><CardContent className="p-0"><EmptyState message={t("payroll.noData")} /></CardContent></Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ScrollArea className="max-h-[65vh]">
              <div className="relative overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="sticky top-0 bg-muted/90 backdrop-blur z-10 hover:bg-muted/90">
                      <TableHead className="min-w-[180px]">{t("payroll.worker")}</TableHead>
                      <TableHead className="min-w-[90px] hidden sm:table-cell">{t("payroll.daysWorked")}</TableHead>
                      <TableHead className="min-w-[80px] hidden sm:table-cell">{t("payroll.overtime")}</TableHead>
                      <TableHead className="text-end min-w-[120px]">{t("payroll.earned")}</TableHead>
                      <TableHead className="text-end min-w-[120px]">{t("payroll.advances")}</TableHead>
                      <TableHead className="text-end min-w-[130px]">{t("payroll.balanceDue")}</TableHead>
                      <TableHead className="text-end w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => {
                      const TradeIcon = getTradeIcon(r.trade);
                      return (
                        <TableRow key={r.workerId} hover>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <DuotoneIcon icon={<TradeIcon />} variant="orange" size="sm" />
                              <div className="min-w-0">
                                <p className="font-medium truncate text-sm">{r.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">{r.trade ? t(`trade.${r.trade}`) : "—"}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell"><span className="font-medium">{r.daysWorked}</span></TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground">{r.overtimeHours}h</TableCell>
                          <TableCell className="text-end font-medium">{formatCurrency(r.earned, language)}</TableCell>
                          <TableCell className="text-end text-warning">{formatCurrency(r.advances, language)}</TableCell>
                          <TableCell className="text-end">
                            <span className={r.balanceDue > 0 ? "text-success font-bold" : r.balanceDue < 0 ? "text-destructive font-bold" : "text-muted-foreground"}>
                              {formatCurrency(r.balanceDue, language)}
                            </span>
                            <p className="text-[10px] text-muted-foreground">
                              {r.balanceDue > 0 ? t("payroll.owes") : r.balanceDue < 0 ? t("payroll.fullyPaid") : ""}
                            </p>
                          </TableCell>
                          <TableCell className="text-end">
                            <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs" onClick={() => { setAdvWorker(r); setAdvOpen(true); }}>
                              <Plus className="h-3 w-3" /> {t("payroll.addAdvance")}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <AddAdvanceDialog open={advOpen} onOpenChange={setAdvOpen} worker={advWorker} />
    </div>
  );
}

function AddAdvanceDialog({ open, onOpenChange, worker }: { open: boolean; onOpenChange: (v: boolean) => void; worker: PayrollRow | null }) {
  const { t } = useI18n();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!worker || !amount) return;
    setLoading(true);
    const res = await apiRequest("/api/worker-advances", "POST", {
      workerId: worker.workerId,
      amount: Number(amount),
      date,
      note,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.advanceAdded"));
      setAmount(""); setNote("");
      onOpenChange(false);
      setTimeout(() => window.location.reload(), 400);
    }
  };

  if (!worker) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-warning" /> {t("payroll.addAdvance")}
          </DialogTitle>
          <DialogDescription>{worker.name} · {worker.trade ? t(`trade.${worker.trade}`) : ""}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-md bg-muted/60 px-3 py-2 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("payroll.earned")}</span>
              <span className="font-medium">{formatCurrency(worker.earned, "")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("payroll.advances")}</span>
              <span className="font-medium text-warning">{formatCurrency(worker.advances, "")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("payroll.balanceDue")}</span>
              <span className="font-bold text-success">{formatCurrency(worker.balanceDue, "")}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("payroll.advanceAmount")} *</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("payroll.advanceDate")}</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("payroll.advanceNote")}</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !amount}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : null}
            {t("payroll.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
