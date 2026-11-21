"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Plus,
  FileCheck,
  MoreHorizontal,
  Trash2,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import {
  formatCurrency,
  formatDate,
  toDateInputValue,
  daysUntil,
} from "@/lib/format";
import { cn } from "@/lib/utils";

/* --------------------------------- Types --------------------------------- */

type CheckDirection = "incoming" | "outgoing";
type CheckStatus = "pending" | "cleared" | "bounced" | "cancelled";

interface CheckNote {
  id: string;
  direction: CheckDirection;
  projectId: string | null;
  counterparty: string;
  amount: number;
  bank: string | null;
  checkNumber: string | null;
  issueDate: string;
  dueDate: string;
  status: CheckStatus;
  note: string | null;
  createdAt: string;
}

interface Project {
  id: string;
  name: string;
  client: string;
}

interface ChecksResponse {
  ok: boolean;
  checks: CheckNote[];
}

interface ProjectsResponse {
  ok: boolean;
  projects: Project[];
}

/* ----------------------------- Form state type ---------------------------- */

interface CheckFormState {
  direction: CheckDirection;
  counterparty: string;
  projectId: string;
  amount: string;
  bank: string;
  checkNumber: string;
  issueDate: string;
  dueDate: string;
  note: string;
}

const EMPTY_FORM: CheckFormState = {
  direction: "incoming",
  counterparty: "",
  projectId: "",
  amount: "",
  bank: "",
  checkNumber: "",
  issueDate: toDateInputValue(new Date()),
  dueDate: "",
  note: "",
};

/* ------------------------------ Status colors ----------------------------- */

const STATUS_BADGE: Record<CheckStatus, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  cleared: "bg-success/15 text-success border-success/30",
  bounced: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

const DIRECTION_BADGE: Record<CheckDirection, string> = {
  incoming: "bg-success/15 text-success border-success/30",
  outgoing: "bg-destructive/15 text-destructive border-destructive/30",
};

/* ----------------------------- Helper: due badge -------------------------- */

interface DueBadge {
  text: string;
  className: string;
}

function getDueBadge(
  check: CheckNote,
  t: (k: string, v?: Record<string, string | number>) => string
): DueBadge {
  // Cleared or cancelled checks have no urgency.
  if (check.status === "cleared" || check.status === "cancelled") {
    return {
      text: t(`check.status.${check.status}`),
      className: "bg-muted text-muted-foreground border-border",
    };
  }
  const d = daysUntil(check.dueDate);
  if (d < 0) {
    return {
      text: t("check.overdue", { days: Math.abs(d) }),
      className: "bg-destructive/15 text-destructive border-destructive/30",
    };
  }
  if (d === 0) {
    return {
      text: t("check.dueToday"),
      className: "bg-success/15 text-success border-success/30",
    };
  }
  if (d <= 7) {
    return {
      text: t("check.dueIn", { days: d }),
      className: "bg-warning/15 text-warning border-warning/30",
    };
  }
  return {
    text: t("check.dueIn", { days: d }),
    className: "bg-muted text-muted-foreground border-border",
  };
}

/* ================================ Main view =============================== */

export function ChecksView() {
  const { t, language } = useI18n();

  const {
    data: checksData,
    loading: checksLoading,
    refetch: refetchChecks,
  } = useFetch<ChecksResponse>("/api/checks");
  const { data: projectsData } = useFetch<ProjectsResponse>("/api/projects");

  const checks = checksData?.checks ?? [];
  const projects = projectsData?.projects ?? [];

  const projectMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const p of projects) m[p.id] = p.name;
    return m;
  }, [projects]);

  /* --------------------------- Filters (client) --------------------------- */
  const [dirFilter, setDirFilter] = useState<"all" | CheckDirection>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | CheckStatus>("all");

  const filteredChecks = useMemo(() => {
    return checks.filter((c) => {
      if (dirFilter !== "all" && c.direction !== dirFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      return true;
    });
  }, [checks, dirFilter, statusFilter]);

  /* ------------------------------ Aggregates ------------------------------ */
  const totals = useMemo(() => {
    let incoming = 0;
    let outgoing = 0;
    for (const c of checks) {
      if (c.direction === "incoming") incoming += c.amount;
      else outgoing += c.amount;
    }
    return { incoming, outgoing };
  }, [checks]);

  const alerts = useMemo(() => {
    return checks
      .filter((c) => c.status === "pending")
      .filter((c) => daysUntil(c.dueDate) <= 7)
      .sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate))
      .slice(0, 6);
  }, [checks]);

  const upcomingCount = alerts.length;

  /* ------------------------------ Add dialog ------------------------------ */
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<CheckFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const update = (k: keyof CheckFormState, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const resetForm = () => setForm({ ...EMPTY_FORM, issueDate: toDateInputValue(new Date()) });

  const handleSubmit = async () => {
    if (!form.counterparty.trim()) {
      toast.error(t("toast.error"));
      return;
    }
    const amountNum = Number(form.amount);
    if (!form.amount || isNaN(amountNum) || amountNum <= 0) {
      toast.error(t("toast.error"));
      return;
    }
    if (!form.dueDate) {
      toast.error(t("toast.error"));
      return;
    }
    setSubmitting(true);
    const body = {
      direction: form.direction,
      projectId: form.projectId || undefined,
      counterparty: form.counterparty.trim(),
      amount: amountNum,
      bank: form.bank.trim() || undefined,
      checkNumber: form.checkNumber.trim() || undefined,
      issueDate: form.issueDate || undefined,
      dueDate: form.dueDate,
      status: "pending" as CheckStatus,
      note: form.note.trim() || undefined,
    };
    await apiRequest("/api/checks", "POST", body, {
      onSuccess: () => {
        toast.success(t("toast.checkAdded"));
        refetchChecks();
        setAddOpen(false);
        resetForm();
      },
      onError: () => toast.error(t("toast.error")),
    });
    setSubmitting(false);
  };

  /* ------------------------------ Mark cleared ---------------------------- */
  const handleMarkCleared = async (id: string) => {
    await apiRequest(`/api/checks/${id}`, "PATCH", { status: "cleared" }, {
      onSuccess: () => {
        toast.success(t("toast.checkCleared"));
        refetchChecks();
      },
      onError: () => toast.error(t("toast.error")),
    });
  };

  /* ------------------------------- Delete --------------------------------- */
  const [deleteTarget, setDeleteTarget] = useState<CheckNote | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    await apiRequest(`/api/checks/${deleteTarget.id}`, "DELETE", undefined, {
      onSuccess: () => {
        toast.success(t("toast.checkDeleted"));
        refetchChecks();
        setDeleteTarget(null);
      },
      onError: () => toast.error(t("toast.error")),
    });
    setDeleting(false);
  };

  /* -------------------------------- Render -------------------------------- */
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <DuotoneIcon
            icon={<FileCheck className="h-5 w-5" />}
            variant="orange"
            size="md"
          />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t("check.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("check.subtitle")}</p>
          </div>
        </div>

        <Dialog
          open={addOpen}
          onOpenChange={(o) => {
            setAddOpen(o);
            if (!o) resetForm();
          }}
        >
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4 rtl-flip" />
              {t("check.new")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5 text-primary" />
                {t("check.new")}
              </DialogTitle>
              <DialogDescription>{t("check.subtitle")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Direction radio (segmented) */}
              <div className="space-y-1.5">
                <Label>{t("check.direction")}</Label>
                <div
                  className="grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-label={t("check.direction")}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.direction === "incoming"}
                    onClick={() => update("direction", "incoming")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                      form.direction === "incoming"
                        ? "border-success bg-success/15 text-success"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <ArrowDownLeft className="h-4 w-4 rtl-flip" />
                    {t("check.incoming")}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.direction === "outgoing"}
                    onClick={() => update("direction", "outgoing")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                      form.direction === "outgoing"
                        ? "border-destructive bg-destructive/15 text-destructive"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <ArrowUpRight className="h-4 w-4 rtl-flip" />
                    {t("check.outgoing")}
                  </button>
                </div>
              </div>

              {/* Counterparty */}
              <div className="space-y-1.5">
                <Label htmlFor="chk-counterparty">{t("check.counterparty")}</Label>
                <Input
                  id="chk-counterparty"
                  value={form.counterparty}
                  onChange={(e) => update("counterparty", e.target.value)}
                  placeholder={t("check.counterpartyPlaceholder")}
                />
              </div>

              {/* Project + Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="chk-project">{t("check.project")}</Label>
                  <Select
                    value={form.projectId}
                    onValueChange={(v) => update("projectId", v === "__none__" ? "" : v)}
                  >
                    <SelectTrigger id="chk-project" className="w-full">
                      <SelectValue placeholder={t("misc.select")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">{t("misc.none")}</SelectItem>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="chk-amount">{t("check.amount")} (MAD)</Label>
                  <Input
                    id="chk-amount"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => update("amount", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Bank + Check Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="chk-bank">{t("check.bank")}</Label>
                  <Input
                    id="chk-bank"
                    value={form.bank}
                    onChange={(e) => update("bank", e.target.value)}
                    placeholder={t("check.bankPlaceholder")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="chk-number">{t("check.number")}</Label>
                  <Input
                    id="chk-number"
                    value={form.checkNumber}
                    onChange={(e) => update("checkNumber", e.target.value)}
                    placeholder={t("check.numberPlaceholder")}
                  />
                </div>
              </div>

              {/* Issue + Due date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="chk-issue">{t("check.issueDate")}</Label>
                  <Input
                    id="chk-issue"
                    type="date"
                    value={form.issueDate}
                    onChange={(e) => update("issueDate", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="chk-due">{t("check.dueDate")} *</Label>
                  <Input
                    id="chk-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => update("dueDate", e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Note */}
              <div className="space-y-1.5">
                <Label htmlFor="chk-note">{t("check.note")}</Label>
                <Textarea
                  id="chk-note"
                  rows={3}
                  value={form.note}
                  onChange={(e) => update("note", e.target.value)}
                  placeholder={t("check.note")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setAddOpen(false);
                  resetForm();
                }}
                disabled={submitting}
              >
                {t("check.cancel")}
              </Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? t("misc.loading") : t("check.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatTile
          loading={checksLoading}
          icon={<ArrowDownLeft className="h-5 w-5 rtl-flip" />}
          variant="success"
          label={t("check.totalIncoming")}
          value={formatCurrency(totals.incoming, language)}
        />
        <StatTile
          loading={checksLoading}
          icon={<ArrowUpRight className="h-5 w-5 rtl-flip" />}
          variant="destructive"
          label={t("check.totalOutgoing")}
          value={formatCurrency(totals.outgoing, language)}
        />
        <StatTile
          loading={checksLoading}
          icon={<AlertTriangle className="h-5 w-5" />}
          variant="warning"
          label={t("check.upcomingAlerts")}
          value={String(upcomingCount)}
        />
      </div>

      {/* Due date alerts */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4 text-primary" />
            {t("check.upcomingAlerts")}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {checksLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex items-center gap-3 py-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
              <span className="text-sm text-muted-foreground">
                {t("check.noOverdue")}
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              {alerts.map((c) => {
                const badge = getDueBadge(c, t);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-lg border bg-card/50 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                          c.direction === "incoming"
                            ? "bg-success/10 text-success"
                            : "bg-destructive/10 text-destructive"
                        )}
                      >
                        {c.direction === "incoming" ? (
                          <ArrowDownLeft className="h-4 w-4 rtl-flip" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4 rtl-flip" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {c.counterparty}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(c.dueDate, language)}
                          {c.bank ? ` · ${c.bank}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-semibold">
                        {formatCurrency(c.amount, language)}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn("whitespace-nowrap", badge.className)}
                      >
                        {badge.text}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All checks: filters + table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">{t("check.allChecks")}</CardTitle>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select
                value={dirFilter}
                onValueChange={(v) => setDirFilter(v as typeof dirFilter)}
              >
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder={t("check.direction")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("misc.all")}</SelectItem>
                  <SelectItem value="incoming">{t("check.incoming")}</SelectItem>
                  <SelectItem value="outgoing">{t("check.outgoing")}</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
              >
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder={t("check.status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("misc.all")}</SelectItem>
                  <SelectItem value="pending">
                    {t("check.status.pending")}
                  </SelectItem>
                  <SelectItem value="cleared">
                    {t("check.status.cleared")}
                  </SelectItem>
                  <SelectItem value="bounced">
                    {t("check.status.bounced")}
                  </SelectItem>
                  <SelectItem value="cancelled">
                    {t("check.status.cancelled")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {checksLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredChecks.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <FileCheck className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                {checks.length === 0 ? t("check.noChecks") : t("misc.noResults")}
              </p>
              {checks.length === 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 gap-1.5"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className="h-4 w-4 rtl-flip" />
                  {t("check.new")}
                </Button>
              )}
            </div>
          ) : (
            <ScrollArea className="max-h-[65vh]">
              <div className="relative overflow-x-auto">
                <Table className="min-w-[860px]">
                  <TableHeader className="sticky top-0 z-10 bg-muted/80 backdrop-blur">
                    <TableRow>
                      <TableHead className="text-start">
                        {t("check.direction")}
                      </TableHead>
                      <TableHead className="text-start">
                        {t("check.counterparty")}
                      </TableHead>
                      <TableHead className="text-start">
                        {t("check.project")}
                      </TableHead>
                      <TableHead className="text-end">{t("check.amount")}</TableHead>
                      <TableHead className="text-start">{t("check.bank")}</TableHead>
                      <TableHead className="text-start">
                        {t("check.dueDate")}
                      </TableHead>
                      <TableHead className="text-start">{t("misc.days")}</TableHead>
                      <TableHead className="text-start">{t("check.status")}</TableHead>
                      <TableHead className="text-end">{""}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredChecks.map((c) => {
                      const badge = getDueBadge(c, t);
                      const isIncoming = c.direction === "incoming";
                      return (
                        <TableRow key={c.id} className="hover:bg-muted/40">
                          {/* Direction */}
                          <TableCell className="ps-4">
                            <Badge
                              variant="outline"
                              className={cn(
                                "gap-1 whitespace-nowrap",
                                DIRECTION_BADGE[c.direction]
                              )}
                            >
                              {isIncoming ? (
                                <ArrowDownLeft className="h-3 w-3 rtl-flip" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3 rtl-flip" />
                              )}
                              {t(`check.${c.direction}`)}
                            </Badge>
                          </TableCell>
                          {/* Counterparty */}
                          <TableCell className="text-start">
                            <div className="flex flex-col">
                              <span className="font-medium">{c.counterparty}</span>
                              {c.checkNumber && (
                                <span className="text-xs text-muted-foreground">
                                  #{c.checkNumber}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          {/* Project */}
                          <TableCell className="text-start text-muted-foreground">
                            {c.projectId ? projectMap[c.projectId] ?? "—" : "—"}
                          </TableCell>
                          {/* Amount */}
                          <TableCell
                            className={cn(
                              "text-end font-semibold whitespace-nowrap pe-4",
                              isIncoming ? "text-success" : "text-destructive"
                            )}
                          >
                            {isIncoming ? "+" : "−"}
                            {formatCurrency(c.amount, language)}
                          </TableCell>
                          {/* Bank */}
                          <TableCell className="text-start text-muted-foreground">
                            {c.bank ?? "—"}
                          </TableCell>
                          {/* Due date */}
                          <TableCell className="text-start whitespace-nowrap">
                            {formatDate(c.dueDate, language)}
                          </TableCell>
                          {/* Days-until badge */}
                          <TableCell className="text-start">
                            <Badge
                              variant="outline"
                              className={cn("whitespace-nowrap", badge.className)}
                            >
                              {badge.text}
                            </Badge>
                          </TableCell>
                          {/* Status */}
                          <TableCell className="text-start">
                            <Badge
                              variant="outline"
                              className={cn(
                                "whitespace-nowrap",
                                STATUS_BADGE[c.status]
                              )}
                            >
                              {c.status === "cleared" && (
                                <CheckCircle className="h-3 w-3" />
                              )}
                              {t(`check.status.${c.status}`)}
                            </Badge>
                          </TableCell>
                          {/* Actions */}
                          <TableCell className="pe-2 text-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  aria-label="Actions"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {c.status !== "cleared" && (
                                  <DropdownMenuItem
                                    onClick={() => handleMarkCleared(c.id)}
                                    className="gap-2"
                                  >
                                    <CheckCircle2 className="h-4 w-4 text-success" />
                                    {t("check.markCleared")}
                                  </DropdownMenuItem>
                                )}
                                {c.status !== "cleared" && (
                                  <DropdownMenuSeparator />
                                )}
                                <DropdownMenuItem
                                  onClick={() => setDeleteTarget(c)}
                                  className="gap-2 text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  {t("check.delete")}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              {t("check.delete")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `${t("check.deleteWarning")}\n${deleteTarget.counterparty} · ${formatCurrency(
                    deleteTarget.amount,
                    language
                  )}`
                : t("check.deleteWarning")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              {t("check.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? t("misc.loading") : t("check.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ------------------------------ Stat tile -------------------------------- */

interface StatTileProps {
  loading: boolean;
  icon: React.ReactNode;
  variant: "orange" | "navy" | "success" | "warning" | "destructive";
  label: string;
  value: string;
}

function StatTile({ loading, icon, variant, label, value }: StatTileProps) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <DuotoneIcon icon={icon} variant={variant} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-1 h-6 w-24" />
          ) : (
            <p className="truncate text-lg font-bold sm:text-xl">{value}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
