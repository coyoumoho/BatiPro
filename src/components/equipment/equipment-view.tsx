"use client";

import { useState } from "react";
import {
  Wrench, Plus, Loader2, CheckCircle2, X, Truck, Zap, Hammer,
  Wrench as WrenchIcon, Flame, Battery, Droplet, Container, type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatCurrency, formatDate, toDateInputValue } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { EmptyState } from "@/components/dashboard/stat-card";

interface EquipmentLog { id: string; type: string; amount: number; date: string; note: string | null }
interface Equipment {
  id: string; projectId: string | null; name: string; type: string;
  ownership: string; status: string; dailyRate: number; monthlyRate: number;
  purchaseCost: number; notes: string | null; acquiredAt: string | null;
  logs: EquipmentLog[]; totalCost: number;
}
interface ProjectsResp { ok: boolean; projects: Array<{ id: string; name: string }> }
interface EqResp { ok: boolean; equipment: Equipment[] }

const EQ_TYPES = ["mixer", "scaffold", "vibrator", "generator", "power_tool", "vehicle", "pump", "custom"];
const EQ_STATUSES = ["available", "in_use", "maintenance", "rented_out"];
const LOG_TYPES = ["rental", "maintenance", "repair", "fuel"];

// Map snake_case status to camelCase i18n keys
const STATUS_LABEL: Record<string, string> = {
  available: "eq.available",
  in_use: "eq.inUse",
  maintenance: "eq.maintenance",
  rented_out: "eq.rentedOut",
};

const typeIcon: Record<string, LucideIcon> = {
  mixer: Container, scaffold: Hammer, vibrator: Zap, generator: Battery,
  power_tool: WrenchIcon, vehicle: Truck, pump: Droplet, custom: Wrench,
};

const statusColor: Record<string, string> = {
  available: "border-success/30 bg-success/10 text-success",
  in_use: "border-primary/30 bg-primary/10 text-primary",
  maintenance: "border-warning/30 bg-warning/10 text-warning",
  rented_out: "border-chart-2/30 bg-chart-2/10 text-chart-2",
};

export function EquipmentView() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data: projectsData } = useFetch<ProjectsResp>("/api/projects");
  const { data, loading, refetch } = useFetch<EqResp>("/api/equipment");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedEq, setSelectedEq] = useState<Equipment | null>(null);
  const [filter, setFilter] = useState("all");

  const allEq = data?.equipment ?? [];
  const projects = projectsData?.projects ?? [];
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  const equipment = filter === "all" ? allEq : allEq.filter((e) => e.ownership === filter);
  const owned = allEq.filter((e) => e.ownership === "owned").length;
  const rented = allEq.filter((e) => e.ownership === "rented").length;
  const inUse = allEq.filter((e) => e.status === "in_use").length;
  const totalRentalCost = allEq.reduce((s, e) => s + e.totalCost, 0);

  if (selectedEq) {
    return <EquipmentDetail eq={selectedEq} projectName={selectedEq.projectId ? projectMap.get(selectedEq.projectId) || "—" : "—"} onBack={() => { setSelectedEq(null); refetch(); }} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <DuotoneIcon icon={<Wrench />} variant="orange" size="sm" />
            {t("eq.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("eq.subtitle")}</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> {t("eq.new")}</Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.owned")}</p><p className="text-lg font-bold mt-1">{owned}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.rented")}</p><p className="text-lg font-bold mt-1">{rented}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.inUse")}</p><p className="text-lg font-bold mt-1 text-primary">{inUse}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.totalCost")}</p><p className="text-lg font-bold mt-1 text-warning">{formatCurrency(totalRentalCost, language)}</p></CardContent></Card>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {[["all", t("task.filterAll")], ["owned", t("eq.owned")], ["rented", t("eq.rented")]].map(([v, label]) => (
          <button key={v} onClick={() => setFilter(v)} className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${filter === v ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>{label}</button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
        ) : equipment.length === 0 ? (
          <div className="col-span-full"><EmptyState message={t("task.noTasks")} /></div>
        ) : (
          equipment.map((e) => {
            const Icon = typeIcon[e.type] || Wrench;
            return (
              <button key={e.id} onClick={() => setSelectedEq(e)} className="text-start">
                <Card className="hover:shadow-md transition-shadow h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${e.ownership === "owned" ? "bg-navy/10 text-navy" : "bg-primary/10 text-primary"}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline" className={`text-[10px] ${statusColor[e.status] || ""}`}>{t(STATUS_LABEL[e.status] || "eq.available")}</Badge>
                    </div>
                    <p className="font-semibold truncate">{e.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t(`eq.type.${e.type}`)} · {t(`eq.${e.ownership}`)}</p>
                    {e.projectId && <p className="text-xs text-muted-foreground mt-0.5 truncate">{projectMap.get(e.projectId) || "—"}</p>}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t">
                      <span className="text-xs text-muted-foreground">{e.logs.length} {t("eq.logs")}</span>
                      {e.totalCost > 0 && <span className="text-xs font-semibold text-warning">{formatCurrency(e.totalCost, language)}</span>}
                    </div>
                  </CardContent>
                </Card>
              </button>
            );
          })
        )}
      </div>

      <AddEquipmentDialog open={addOpen} onOpenChange={setAddOpen} projects={projects} onSaved={() => { refetch(); setAddOpen(false); }} />
    </div>
  );
}

function EquipmentDetail({ eq, projectName, onBack }: { eq: Equipment; projectName: string; onBack: () => void }) {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const [logOpen, setLogOpen] = useState(false);
  const [status, setStatus] = useState(eq.status);
  const [savingStatus, setSavingStatus] = useState(false);

  const updateStatus = async (newStatus: string) => {
    setSavingStatus(true);
    const res = await apiRequest(`/api/equipment/${eq.id}`, "PATCH", { status: newStatus }, { onError: () => toast.error(t("toast.error")) });
    setSavingStatus(false);
    if (res.ok) { setStatus(newStatus); toast.success(t("doc.generated")); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} className="h-9 w-9 shrink-0">←</Button>
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{eq.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t(`eq.type.${eq.type}`)} · {t(`eq.${eq.ownership}`)} · {projectName}</p>
        </div>
      </div>

      {/* Status quick toggle */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">{t("eq.status")}</p>
          <div className="flex gap-2 flex-wrap">
            {EQ_STATUSES.map((s) => (
              <button key={s} onClick={() => updateStatus(s)} disabled={savingStatus} className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${status === s ? statusColor[s] : "border-border text-muted-foreground hover:bg-muted/50"}`}>
                {t(STATUS_LABEL[s] || "eq.available")}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Details */}
      <div className="grid sm:grid-cols-3 gap-3">
        {eq.ownership === "rented" && <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.dailyRate")}</p><p className="text-lg font-bold mt-1">{formatCurrency(eq.dailyRate, language)}</p></CardContent></Card>}
        {eq.ownership === "rented" && eq.monthlyRate > 0 && <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.monthlyRate")}</p><p className="text-lg font-bold mt-1">{formatCurrency(eq.monthlyRate, language)}</p></CardContent></Card>}
        {eq.ownership === "owned" && eq.purchaseCost > 0 && <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("eq.purchaseCost")}</p><p className="text-lg font-bold mt-1">{formatCurrency(eq.purchaseCost, language)}</p></CardContent></Card>}
      </div>

      {eq.notes && <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground mb-1">{t("eq.notes")}</p><p className="text-sm">{eq.notes}</p></CardContent></Card>}

      {/* Logs */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{t("eq.logs")} ({eq.logs.length})</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setLogOpen(true)} className="gap-1 h-8"><Plus className="h-3.5 w-3.5" /> {t("eq.addLog")}</Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {eq.logs.length === 0 ? <p className="text-sm text-muted-foreground py-4 text-center">{t("misc.noResults")}</p> : (
            <div className="space-y-1">
              {eq.logs.map((l) => (
                <div key={l.id} className="flex items-center justify-between py-2 px-2 rounded-md hover:bg-muted/50">
                  <div><Badge variant="outline" className="text-[10px]">{t(`eq.${l.type}`)}</Badge><span className="text-xs text-muted-foreground ms-2">{formatDate(l.date, language)}</span>{l.note && <p className="text-xs text-muted-foreground mt-0.5">{l.note}</p>}</div>
                  <span className="text-sm font-semibold text-warning">{formatCurrency(l.amount, language)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AddLogDialog eqId={eq.id} projectId={eq.projectId} open={logOpen} onOpenChange={setLogOpen} onSaved={onBack} />
    </div>
  );
}

function AddEquipmentDialog({ open, onOpenChange, projects, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void; projects: Array<{ id: string; name: string }>; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [type, setType] = useState("mixer");
  const [ownership, setOwnership] = useState("owned");
  const [projectId, setProjectId] = useState("");
  const [dailyRate, setDailyRate] = useState("");
  const [monthlyRate, setMonthlyRate] = useState("");
  const [purchaseCost, setPurchaseCost] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name) return;
    setLoading(true);
    const res = await apiRequest("/api/equipment", "POST", {
      name, type, ownership, projectId: projectId || null,
      dailyRate: Number(dailyRate) || 0, monthlyRate: Number(monthlyRate) || 0, purchaseCost: Number(purchaseCost) || 0, notes,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) { toast.success(t("doc.generated")); setName(""); setDailyRate(""); setMonthlyRate(""); setPurchaseCost(""); setNotes(""); onSaved(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("eq.new")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>{t("eq.name")}</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Bétonnière Electric 350L" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5"><Label>{t("eq.type")}</Label><Select value={type} onValueChange={setType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{EQ_TYPES.map((t2) => <SelectItem key={t2} value={t2}>{t(`eq.type.${t2}`)}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>{t("eq.ownership")}</Label><Select value={ownership} onValueChange={setOwnership}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="owned">{t("eq.owned")}</SelectItem><SelectItem value="rented">{t("eq.rented")}</SelectItem></SelectContent></Select></div>
          </div>
          <div className="space-y-1.5"><Label>{t("eq.project")}</Label><Select value={projectId || "none"} onValueChange={(v) => setProjectId(v === "none" ? "" : v)}><SelectTrigger><SelectValue placeholder={t("eq.noProject")} /></SelectTrigger><SelectContent><SelectItem value="none">{t("eq.noProject")}</SelectItem>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
          {ownership === "rented" ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5"><Label>{t("eq.dailyRate")}</Label><Input type="number" value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} placeholder="200" /></div>
              <div className="space-y-1.5"><Label>{t("eq.monthlyRate")}</Label><Input type="number" value={monthlyRate} onChange={(e) => setMonthlyRate(e.target.value)} placeholder="4000" /></div>
            </div>
          ) : (
            <div className="space-y-1.5"><Label>{t("eq.purchaseCost")}</Label><Input type="number" value={purchaseCost} onChange={(e) => setPurchaseCost(e.target.value)} placeholder="12000" /></div>
          )}
          <div className="space-y-1.5"><Label>{t("eq.notes")}</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !name}>{loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Plus className="h-4 w-4 me-1.5" />}{t("misc.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddLogDialog({ eqId, projectId, open, onOpenChange, onSaved }: {
  eqId: string; projectId: string | null; open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [type, setType] = useState("rental");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!amount) return;
    setLoading(true);
    const res = await apiRequest(`/api/equipment/${eqId}/logs`, "POST", { type, amount: Number(amount), date, note, projectId }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) { toast.success(t("doc.generated")); setAmount(""); setNote(""); onSaved(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{t("eq.addLog")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5"><Label>{t("eq.logType")}</Label><Select value={type} onValueChange={setType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{LOG_TYPES.map((l) => <SelectItem key={l} value={l}>{t(`eq.${l}`)}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>{t("sub.amount")}</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="500" /></div>
          </div>
          <div className="space-y-1.5"><Label>{t("sub.date")}</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>{t("sub.note")}</Label><Input value={note} onChange={(e) => setNote(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !amount}>{loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <CheckCircle2 className="h-4 w-4 me-1.5" />}{t("misc.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
