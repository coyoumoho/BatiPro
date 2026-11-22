"use client";

import { useState, useMemo } from "react";
import {
  ListChecks, Plus, Loader2, CheckCircle2, X, Circle, Clock,
  AlertTriangle, Calendar, User as UserIcon, Flag, Trash2, ChevronDown, ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatDate, toDateInputValue, daysUntil } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { EmptyState } from "@/components/dashboard/stat-card";

interface SiteTask {
  id: string; projectId: string; title: string; description: string | null;
  category: string; assignee: string | null; priority: string; status: string;
  dueDate: string | null; completedAt: string | null; checklist: string | null;
  createdAt: string;
}
interface ProjectsResp { ok: boolean; projects: Array<{ id: string; name: string }> }
interface TasksResp { ok: boolean; tasks: SiteTask[] }

const CATEGORIES = ["task", "inspection", "checklist", "snag"];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const STATUSES = ["pending", "in_progress", "completed", "blocked"];
const FILTERS = ["all", "pending", "in_progress", "completed"];
const FILTER_LABELS: Record<string, string> = {
  all: "task.filterAll",
  pending: "task.filterPending",
  in_progress: "task.filterActive",
  completed: "task.filterDone",
};

const priorityColor: Record<string, string> = {
  low: "text-muted-foreground",
  medium: "text-primary",
  high: "text-warning",
  urgent: "text-destructive",
};
const statusColor: Record<string, string> = {
  pending: "border-muted text-muted-foreground",
  in_progress: "border-primary/30 bg-primary/10 text-primary",
  completed: "border-success/30 bg-success/10 text-success",
  blocked: "border-destructive/30 bg-destructive/10 text-destructive",
};

export function TasksView() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data: projectsData } = useFetch<ProjectsResp>("/api/projects");
  const [projectId, setProjectId] = useState("");
  const [filter, setFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);

  const query = projectId ? `?projectId=${projectId}${filter !== "all" ? `&status=${filter}` : ""}` : `${filter !== "all" ? `?status=${filter}` : ""}`;
  const { data, loading, refetch } = useFetch<TasksResp>(`/api/site-tasks${query}`);
  const tasks = data?.tasks ?? [];
  const projects = projectsData?.projects ?? [];

  const stats = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter((t2) => t2.status === "pending").length,
    active: tasks.filter((t2) => t2.status === "in_progress").length,
    done: tasks.filter((t2) => t2.status === "completed").length,
  }), [tasks]);

  const toggleStatus = async (task: SiteTask) => {
    const newStatus = task.status === "completed" ? "pending" : "completed";
    const res = await apiRequest(`/api/site-tasks/${task.id}`, "PATCH", { status: newStatus }, { onError: () => toast.error(t("toast.error")) });
    if (res.ok) { refetch(); toast.success(newStatus === "completed" ? t("task.markComplete") : t("task.markPending")); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <DuotoneIcon icon={<ListChecks />} variant="orange" size="sm" />
            {t("task.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("task.subtitle")}</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> {t("task.new")}</Button>
      </div>

      {/* Project + filter bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={projectId || "all"} onValueChange={(v) => setProjectId(v === "all" ? "" : v)}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder={t("client.selectProject")} /></SelectTrigger>
          <SelectContent><SelectItem value="all">{t("task.filterAll")}</SelectItem>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex gap-1 overflow-x-auto">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn("px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors", filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}>
              {t(FILTER_LABELS[f])}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <Card><CardContent className="p-3 sm:p-4"><p className="text-xs text-muted-foreground">{t("task.filterAll")}</p><p className="text-lg font-bold mt-1">{stats.total}</p></CardContent></Card>
        <Card><CardContent className="p-3 sm:p-4"><p className="text-xs text-muted-foreground">{t("task.st.pending")}</p><p className="text-lg font-bold mt-1 text-muted-foreground">{stats.pending}</p></CardContent></Card>
        <Card><CardContent className="p-3 sm:p-4"><p className="text-xs text-muted-foreground">{t("task.st.in_progress")}</p><p className="text-lg font-bold mt-1 text-primary">{stats.active}</p></CardContent></Card>
        <Card><CardContent className="p-3 sm:p-4"><p className="text-xs text-muted-foreground">{t("task.st.completed")}</p><p className="text-lg font-bold mt-1 text-success">{stats.done}</p></CardContent></Card>
      </div>

      {/* Task list */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : tasks.length === 0 ? (
            <EmptyState message={t("task.noTasks")} />
          ) : (
            <ScrollArea className="max-h-[60vh]">
              <div className="divide-y">
                {tasks.map((task) => {
                  const overdue = task.dueDate && task.status !== "completed" && daysUntil(task.dueDate) < 0;
                  const dueSoon = task.dueDate && task.status !== "completed" && daysUntil(task.dueDate) >= 0 && daysUntil(task.dueDate) <= 3;
                  return (
                    <div key={task.id} className="flex items-start gap-3 p-4 hover:bg-muted/30 transition-colors">
                      <button onClick={() => toggleStatus(task)} className="mt-0.5 shrink-0" aria-label={t("task.markComplete")}>
                        {task.status === "completed" ? <CheckCircle2 className="h-5 w-5 text-success" /> : <Circle className="h-5 w-5 text-muted-foreground hover:text-primary" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn("font-medium", task.status === "completed" && "line-through text-muted-foreground")}>{task.title}</span>
                          <Badge variant="outline" className={cn("text-[10px]", statusColor[task.status])}>{t(`task.st.${task.status}`)}</Badge>
                          <Badge variant="outline" className="text-[10px] capitalize">{t(`task.cat.${task.category}`)}</Badge>
                          <Flag className={cn("h-3 w-3", priorityColor[task.priority])} />
                        </div>
                        {task.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>}
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          {task.assignee && <span className="flex items-center gap-1"><UserIcon className="h-3 w-3" /> {task.assignee}</span>}
                          {task.dueDate && (
                            <span className={cn("flex items-center gap-1", overdue && "text-destructive font-medium", dueSoon && "text-warning")}>
                              <Calendar className="h-3 w-3" /> {formatDate(task.dueDate, language)}
                              {overdue && ` · ${t("task.overdue")}`}
                              {dueSoon && ` · ${t("task.dueSoon")}`}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0" onClick={async () => { await apiRequest(`/api/site-tasks/${task.id}`, "DELETE"); refetch(); toast.success(t("toast.userDeleted")); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <AddTaskDialog open={addOpen} onOpenChange={setAddOpen} projects={projects} defaultProjectId={projectId} onSaved={() => { refetch(); setAddOpen(false); }} />
    </div>
  );
}

function AddTaskDialog({ open, onOpenChange, projects, defaultProjectId, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void; projects: Array<{ id: string; name: string }>; defaultProjectId: string; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("task");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [checklist, setChecklist] = useState<string[]>([]);
  const [checklistInput, setChecklistInput] = useState("");
  const [loading, setLoading] = useState(false);

  const addChecklistItem = () => {
    if (!checklistInput.trim()) return;
    setChecklist([...checklist, checklistInput.trim()]);
    setChecklistInput("");
  };

  const submit = async () => {
    if (!projectId || !title) return;
    setLoading(true);
    const res = await apiRequest("/api/site-tasks", "POST", {
      projectId, title, description, category, assignee, priority, dueDate,
      checklist: checklist.length > 0 ? checklist.map((label) => ({ label, done: false })) : null,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) { toast.success(t("doc.generated")); setTitle(""); setDescription(""); setAssignee(""); setDueDate(""); setChecklist([]); onSaved(); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("task.new")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("client.selectProject")}</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger><SelectValue placeholder={t("client.selectProject")} /></SelectTrigger>
              <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>{t("task.taskTitle")}</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Inspection fondations" /></div>
          <div className="space-y-1.5"><Label>{t("task.description")}</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5"><Label>{t("task.category")}</Label><Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{t(`task.cat.${c}`)}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>{t("task.priority")}</Label><Select value={priority} onValueChange={setPriority}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{t(`task.prio.${p}`)}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5"><Label>{t("task.assignee")}</Label><Input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="M. Karim" /></div>
            <div className="space-y-1.5"><Label>{t("task.dueDate")}</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
          </div>
          {/* Checklist items */}
          <div className="space-y-1.5">
            <Label>{t("task.checklist")}</Label>
            <div className="flex gap-2">
              <Input value={checklistInput} onChange={(e) => setChecklistInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChecklistItem(); } }} placeholder={t("task.addItem")} />
              <Button type="button" size="icon" onClick={addChecklistItem}><Plus className="h-4 w-4" /></Button>
            </div>
            {checklist.length > 0 && (
              <div className="space-y-1 mt-2">
                {checklist.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm py-1">
                    <Checkbox checked={false} disabled />
                    <span className="flex-1">{item}</span>
                    <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => setChecklist(checklist.filter((_, idx) => idx !== i))}><X className="h-3 w-3" /></Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !projectId || !title}>{loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Plus className="h-4 w-4 me-1.5" />}{t("misc.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
