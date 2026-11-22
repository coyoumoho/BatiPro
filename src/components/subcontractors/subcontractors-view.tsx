"use client";

import { useState } from "react";
import {
  Users, Plus, Phone, Mail, FileText, Wallet, TrendingDown,
  Loader2, X, Trash2, ChevronRight, CheckCircle2, Clock, ArrowLeft,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatCurrency, formatDate, toDateInputValue } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { EmptyState } from "@/components/dashboard/stat-card";

interface Subcontractor {
  id: string; projectId: string; name: string; specialty: string;
  contactName: string | null; phone: string | null; email: string | null;
  contractScope: string | null; priceType: string; agreedPrice: number;
  paidAmount: number; balanceDue: number; progress: number; status: string;
  startDate: string; endDate: string | null;
  payments: Array<{ id: string; type: string; amount: number; date: string; milestone: string | null; note: string | null }>;
}
interface ProjectsResp { ok: boolean; projects: Array<{ id: string; name: string }> }
interface SubsResp { ok: boolean; subcontractors: Subcontractor[] }

const SPECIALTIES = ["tiling", "electrical", "plumbing", "aluminum", "waterproofing", "masonry", "painting", "custom"];
const PAYMENT_TYPES = ["advance", "milestone", "final"];
const STATUSES = ["active", "completed", "on_hold"];

export function SubcontractorsView() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data: projectsData } = useFetch<ProjectsResp>("/api/projects");
  const { data, loading, refetch } = useFetch<SubsResp>("/api/subcontractors");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedSub, setSelectedSub] = useState<Subcontractor | null>(null);

  const subs = data?.subcontractors ?? [];
  const projects = projectsData?.projects ?? [];
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  const totalAgreed = subs.reduce((s, x) => s + x.agreedPrice, 0);
  const totalPaid = subs.reduce((s, x) => s + x.paidAmount, 0);
  const totalBalance = subs.reduce((s, x) => s + x.balanceDue, 0);

  if (selectedSub) {
    return <SubcontractorDetail sub={selectedSub} projectName={projectMap.get(selectedSub.projectId) || "—"} onBack={() => { setSelectedSub(null); refetch(); }} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <DuotoneIcon icon={<Users />} variant="orange" size="sm" />
            {t("sub.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("sub.subtitle")}</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> {t("sub.new")}</Button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.agreedPrice")}</p><p className="text-lg font-bold mt-1">{formatCurrency(totalAgreed, language)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.paid")}</p><p className="text-lg font-bold mt-1 text-success">{formatCurrency(totalPaid, language)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.balanceDue")}</p><p className="text-lg font-bold mt-1 text-warning">{formatCurrency(totalBalance, language)}</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
          ) : subs.length === 0 ? (
            <EmptyState message={t("task.noTasks")} />
          ) : (
            <ScrollArea className="max-h-[65vh]">
              <div className="divide-y">
                {subs.map((s) => (
                  <button key={s.id} onClick={() => setSelectedSub(s)} className="w-full flex items-center gap-3 p-4 hover:bg-muted/50 text-start transition-colors">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Users className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold truncate">{s.name}</span>
                        <Badge variant="outline" className="text-[10px]">{t(`sub.specialty.${s.specialty}`)}</Badge>
                        <StatusBadge status={s.status} t={t} />
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{projectMap.get(s.projectId) || "—"}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Progress value={s.progress} className="h-1.5 flex-1 max-w-[120px]" />
                        <span className="text-xs text-muted-foreground">{s.progress}%</span>
                      </div>
                    </div>
                    <div className="text-end shrink-0">
                      <p className="text-sm font-semibold">{formatCurrency(s.agreedPrice, language)}</p>
                      <p className={`text-xs ${s.balanceDue > 0 ? "text-warning" : "text-success"}`}>
                        {s.balanceDue > 0 ? `${t("sub.remainingBalance")}: ${formatCurrency(s.balanceDue, language)}` : t("sub.balancePaid")}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground rtl-flip shrink-0" />
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <AddSubcontractorDialog open={addOpen} onOpenChange={setAddOpen} projects={projects} onSaved={() => { refetch(); setAddOpen(false); }} />
    </div>
  );
}

function StatusBadge({ status, t }: { status: string; t: (k: string) => string }) {
  const map: Record<string, string> = {
    active: "border-success/30 bg-success/10 text-success",
    completed: "border-muted text-muted-foreground",
    on_hold: "border-warning/30 bg-warning/10 text-warning",
  };
  return <Badge variant="outline" className={`text-[10px] ${map[status] || ""}`}>{t(`sub.status.${status}`)}</Badge>;
}

function SubcontractorDetail({ sub, projectName, onBack }: { sub: Subcontractor; projectName: string; onBack: () => void }) {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const [payOpen, setPayOpen] = useState(false);
  const [progress, setProgress] = useState(String(sub.progress));
  const [savingProgress, setSavingProgress] = useState(false);

  const updateProgress = async () => {
    setSavingProgress(true);
    const res = await apiRequest(`/api/subcontractors/${sub.id}/progress`, "POST", { progress: Number(progress) }, { onError: () => toast.error(t("toast.error")) });
    setSavingProgress(false);
    if (res.ok) { toast.success(t("sub.updateProgress")); onBack(); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} className="h-9 w-9 shrink-0"><ArrowLeft className="h-4 w-4 rtl-flip" /></Button>
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{sub.name}</h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
            <span>{t(`sub.specialty.${sub.specialty}`)}</span>
            <span>·</span>
            <span>{projectName}</span>
            {sub.contactName && <><span>·</span><span>{sub.contactName}</span></>}
          </p>
        </div>
      </div>

      {/* Contract summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.agreedPrice")}</p><p className="text-lg font-bold mt-1">{formatCurrency(sub.agreedPrice, language)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.paid")}</p><p className="text-lg font-bold mt-1 text-success">{formatCurrency(sub.paidAmount, language)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.balanceDue")}</p><p className="text-lg font-bold mt-1 text-warning">{formatCurrency(sub.balanceDue, language)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{t("sub.progress")}</p><p className="text-lg font-bold mt-1">{sub.progress}%</p></CardContent></Card>
      </div>

      {/* Progress slider */}
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{t("sub.updateProgress")}</CardTitle></CardHeader>
        <CardContent className="flex items-center gap-3">
          <input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(e.target.value)} className="flex-1 accent-primary" />
          <span className="font-bold text-lg w-12 text-end">{progress}%</span>
          <Button size="sm" onClick={updateProgress} disabled={savingProgress}>{savingProgress ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}</Button>
        </CardContent>
      </Card>

      {sub.contractScope && (
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> {t("sub.scope")}</CardTitle></CardHeader>
          <CardContent><p className="text-sm text-muted-foreground whitespace-pre-line">{sub.contractScope}</p></CardContent>
        </Card>
      )}

      {/* Payments */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{t("sub.payments")} ({sub.payments.length})</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setPayOpen(true)} className="gap-1 h-8"><Plus className="h-3.5 w-3.5" /> {t("sub.addPayment")}</Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {sub.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">{t("misc.noResults")}</p>
          ) : (
            <div className="space-y-1">
              {sub.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2 px-2 rounded-md hover:bg-muted/50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">{t(`sub.${p.type}`)}</Badge>
                      {p.milestone && <span className="text-sm font-medium truncate">{p.milestone}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">{formatDate(p.date, language)}{p.note ? ` · ${p.note}` : ""}</p>
                  </div>
                  <span className="text-sm font-semibold text-success">{formatCurrency(p.amount, language)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AddPaymentDialog subId={sub.id} projectId={sub.projectId} open={payOpen} onOpenChange={setPayOpen} onSaved={onBack} />
    </div>
  );
}

function AddSubcontractorDialog({ open, onOpenChange, projects, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void; projects: Array<{ id: string; name: string }>; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [projectId, setProjectId] = useState("");
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("tiling");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [agreedPrice, setAgreedPrice] = useState("");
  const [scope, setScope] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!projectId || !name) return;
    setLoading(true);
    const res = await apiRequest("/api/subcontractors", "POST", {
      projectId, name, specialty, contactName, phone, agreedPrice: Number(agreedPrice) || 0, contractScope: scope, priceType: "lump_sum",
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) { toast.success(t("doc.generated")); setName(""); setContactName(""); setPhone(""); setAgreedPrice(""); setScope(""); onSaved(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("sub.new")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("sub.scope")}</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger><SelectValue placeholder={t("client.selectProject")} /></SelectTrigger>
              <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("sub.name")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Société Tiling Pro" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("sub.specialty")}</Label>
              <Select value={specialty} onValueChange={setSpecialty}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SPECIALTIES.map((s) => <SelectItem key={s} value={s}>{t(`sub.specialty.${s}`)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("sub.agreedPrice")} (MAD)</Label>
              <Input type="number" value={agreedPrice} onChange={(e) => setAgreedPrice(e.target.value)} placeholder="50000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("sub.contact")}</Label>
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="M. Rachid" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("sub.phone")}</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6XX..." />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("sub.scope")}</Label>
            <Textarea value={scope} onChange={(e) => setScope(e.target.value)} rows={2} placeholder="Carrelage 200m² + faïence 80m²..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !projectId || !name}>{loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Plus className="h-4 w-4 me-1.5" />}{t("misc.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddPaymentDialog({ subId, projectId, open, onOpenChange, onSaved }: {
  subId: string; projectId: string; open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [type, setType] = useState("milestone");
  const [amount, setAmount] = useState("");
  const [milestone, setMilestone] = useState("");
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!amount) return;
    setLoading(true);
    const res = await apiRequest(`/api/subcontractors/${subId}/payments`, "POST", { type, amount: Number(amount), date, milestone, note, projectId }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) { toast.success(t("doc.generated")); setAmount(""); setMilestone(""); setNote(""); onSaved(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{t("sub.addPayment")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("sub.paymentType")}</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PAYMENT_TYPES.map((p) => <SelectItem key={p} value={p}>{t(`sub.${p}`)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("sub.amount")}</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="15000" />
            </div>
          </div>
          {type === "milestone" && (
            <div className="space-y-1.5">
              <Label>{t("sub.milestoneName")}</Label>
              <Input value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder="Phase 1: Préparation" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>{t("sub.date")}</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("sub.note")}</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !amount}>{loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <CheckCircle2 className="h-4 w-4 me-1.5" />}{t("misc.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
