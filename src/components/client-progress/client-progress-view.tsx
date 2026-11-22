"use client";

import { useState } from "react";
import {
  Share2, MessageCircle, Download, Loader2, CheckCircle2,
  TrendingUp, Clock, AlertTriangle, Building2, MapPin, Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";

// Map snake_case schedule status to camelCase i18n keys
const SCHEDULE_LABEL: Record<string, string> = {
  on_track: "client.onTrack",
  slight_delay: "client.slightDelay",
  delayed: "client.delayed",
};

interface ClientProgress {
  ok: boolean;
  project: { name: string; client: string; location: string; startDate: string; endDate: string | null };
  summary: { overallProgress: number; taskCompletionRate: number; tasksCompleted: number; tasksPending: number; scheduleStatus: string };
  milestones: Array<{ name: string; specialty: string; progress: number; status: string }>;
  recentCompleted: Array<{ title: string; category: string; completedAt: string | null }>;
  upcoming: Array<{ title: string; priority: string; dueDate: string | null }>;
  recentMaterials: Array<{ item: string; quantity: number; unit: string; supplier: string; date: string }>;
  paymentsReceived: number;
  lastPaymentDate: string | null;
}

const scheduleIcon: Record<string, typeof CheckCircle2> = {
  on_track: CheckCircle2,
  slight_delay: Clock,
  delayed: AlertTriangle,
};
const scheduleColor: Record<string, string> = {
  on_track: "text-success",
  slight_delay: "text-warning",
  delayed: "text-destructive",
};

export function ClientProgressView({ projectId }: { projectId: string }) {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data, loading } = useFetch<ClientProgress>(`/api/client-progress?projectId=${projectId}`);
  const [generating, setGenerating] = useState(false);

  const shareWhatsApp = () => {
    if (!data) return;
    const p = data.project;
    const s = data.summary;
    const text = `*${p.name}*\n${t("client.client")}: ${p.client}\n${t("client.location")}: ${p.location}\n\n${t("client.overallProgress")}: ${s.overallProgress}%\n${t("client.tasksCompleted")}: ${s.tasksCompleted}\n${t("client.tasksPending")}: ${s.tasksPending}\n\n_${t("client.summary")}: BatiPro_`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    toast.success(t("client.shared"));
  };

  const exportPDF = async () => {
    setGenerating(true);
    const res = await apiRequest("/api/documents/generate", "POST", {
      type: "site_report",
      projectId,
      lang: language,
      notes: buildClientSummary(data, t, language),
    }, { onError: () => toast.error(t("toast.error")) });
    setGenerating(false);
    if (res.ok) {
      const doc = (res.data as { doc: { id: string } }).doc;
      toast.success(t("client.generated"));
      window.open(`/api/documents/render?id=${doc.id}`, "_blank");
    }
  };

  if (loading) {
    return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>;
  }
  if (!data) return <p className="text-sm text-muted-foreground">{t("client.noData")}</p>;

  const SIcon = scheduleIcon[data.summary.scheduleStatus] || CheckCircle2;

  return (
    <div className="space-y-4">
      {/* Header with actions */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold flex items-center gap-2"><Share2 className="h-4 w-4 text-primary" /> {t("client.title")}</h3>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={shareWhatsApp} className="gap-1.5 text-success border-success/30 hover:bg-success/5"><MessageCircle className="h-3.5 w-3.5" /> {t("client.whatsapp")}</Button>
          <Button size="sm" variant="outline" onClick={exportPDF} disabled={generating} className="gap-1.5">{generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} {t("client.pdf")}</Button>
        </div>
      </div>

      {/* Project info */}
      <Card className="bg-muted/30">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /><span className="font-medium">{data.project.name}</span></div>
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" />{data.project.location}</div>
            <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" />{formatDate(data.project.startDate, language)}{data.project.endDate && ` → ${formatDate(data.project.endDate, language)}`}</div>
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" />{data.project.client}</div>
          </div>
        </CardContent>
      </Card>

      {/* Overall progress + schedule */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-2">{t("client.overallProgress")}</p>
            <div className="flex items-center gap-3">
              <Progress value={data.summary.overallProgress} className="h-3 flex-1" />
              <span className="text-2xl font-bold text-primary">{data.summary.overallProgress}%</span>
            </div>
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>{t("client.tasksCompleted")}: {data.summary.tasksCompleted}</span>
              <span>{t("client.tasksPending")}: {data.summary.tasksPending}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-2">{t("client.scheduleStatus")}</p>
            <div className="flex items-center gap-2">
              <SIcon className={`h-6 w-6 ${scheduleColor[data.summary.scheduleStatus]}`} />
              <span className="text-lg font-bold">{t(SCHEDULE_LABEL[data.summary.scheduleStatus] || "client.onTrack")}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{t("client.paymentsReceived")}: {data.paymentsReceived}{data.lastPaymentDate && ` · ${formatDate(data.lastPaymentDate, language)}`}</p>
          </CardContent>
        </Card>
      </div>

      {/* Subcontractor milestones */}
      {data.milestones.length > 0 && (
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm">{t("client.milestones")}</CardTitle></CardHeader>
          <CardContent className="pt-0 space-y-2">
            {data.milestones.map((m, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-sm flex-1 truncate">{m.name}</span>
                <Badge variant="outline" className="text-[10px]">{t(`sub.specialty.${m.specialty}`)}</Badge>
                <Progress value={m.progress} className="h-1.5 w-20" />
                <span className="text-xs font-medium w-8 text-end">{m.progress}%</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent + upcoming work */}
      <div className="grid sm:grid-cols-2 gap-4">
        {data.recentCompleted.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> {t("client.recentWork")}</CardTitle></CardHeader>
            <CardContent className="pt-0 space-y-1">
              {data.recentCompleted.map((w, i) => (
                <div key={i} className="flex items-center gap-2 text-sm py-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                  <span className="flex-1 truncate">{w.title}</span>
                  {w.completedAt && <span className="text-xs text-muted-foreground">{formatDate(w.completedAt, language)}</span>}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
        {data.upcoming.length > 0 && (
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> {t("client.upcomingWork")}</CardTitle></CardHeader>
            <CardContent className="pt-0 space-y-1">
              {data.upcoming.map((w, i) => (
                <div key={i} className="flex items-center gap-2 text-sm py-1">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="flex-1 truncate">{w.title}</span>
                  {w.dueDate && <span className="text-xs text-muted-foreground">{formatDate(w.dueDate, language)}</span>}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground pt-2">
        {t("client.generated")} · {t("app.name")}
      </p>
    </div>
  );
}

function buildClientSummary(data: ClientProgress | null, t: (k: string) => string, lang: string): string {
  if (!data) return "";
  const lines = [
    `${t("client.overallProgress")}: ${data.summary.overallProgress}%`,
    `${t("client.tasksCompleted")}: ${data.summary.tasksCompleted}`,
    `${t("client.tasksPending")}: ${data.summary.tasksPending}`,
    `${t("client.scheduleStatus")}: ${t(SCHEDULE_LABEL[data.summary.scheduleStatus] || "client.onTrack")}`,
    "",
    t("client.recentWork") + ":",
    ...data.recentCompleted.map((w) => `  ✓ ${w.title}`),
    "",
    t("client.upcomingWork") + ":",
    ...data.upcoming.map((w) => `  • ${w.title}`),
  ];
  return lines.join("\n");
}

/** Standalone client progress dialog used in project detail */
export function ClientProgressSection({ projectId }: { projectId: string }) {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2"><Share2 className="h-4 w-4 text-primary" /> {t("client.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <ClientProgressView projectId={projectId} />
      </CardContent>
    </Card>
  );
}
