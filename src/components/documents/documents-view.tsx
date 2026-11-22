"use client";

import { useState } from "react";
import {
  FileText, Plus, Printer, Download, MessageCircle, Loader2,
  FilePlus, Receipt, ClipboardList, UserCheck, Trash2, X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatCurrency, formatDate } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { EmptyState } from "@/components/dashboard/stat-card";

interface Project { id: string; name: string; client: string; location: string }
interface Worker { id: string; name: string; trade: string | null }
interface DocItem { description: string; quantity: number; unit: string; unitCost: number; amount: number }
interface GeneratedDoc {
  id: string; type: string; number: string; lang: string; createdAt: string; projectId: string | null;
}

const DOC_TYPES = [
  { value: "quote", icon: FilePlus, color: "navy" as const, labelKey: "doc.quote" },
  { value: "invoice", icon: Receipt, color: "orange" as const, labelKey: "doc.invoice" },
  { value: "site_report", icon: ClipboardList, color: "navy" as const, labelKey: "doc.siteReport" },
  { value: "payroll_slip", icon: UserCheck, color: "orange" as const, labelKey: "doc.payrollSlip" },
];

// Fallback labels for doc type keys not present in i18n
const DOC_TYPE_LABELS: Record<string, (t: (k: string) => string) => string> = {
  quote: () => "",
  invoice: () => "",
  site_report: (t) => t("doc.siteReport"),
  payroll_slip: (t) => t("doc.payrollSlip"),
};
function docTypeLabel(type: string, t: (k: string) => string): string {
  const direct = t(`doc.${type}`);
  if (direct && direct !== `doc.${type}`) return direct;
  return DOC_TYPE_LABELS[type]?.(t) ?? type;
}

export function DocumentsView() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data: projectsData } = useFetch<{ ok: boolean; projects: Project[] }>("/api/projects");
  const { data: workersData } = useFetch<{ ok: boolean; workers: Worker[] }>("/api/workers");
  const { data: docsData, loading, refetch } = useFetch<{ ok: boolean; docs: GeneratedDoc[] }>("/api/documents/list");
  const [genOpen, setGenOpen] = useState(false);
  const [docType, setDocType] = useState("quote");

  const docs = docsData?.docs ?? [];
  const projects = projectsData?.projects ?? [];
  const workers = workersData?.workers ?? [];

  const openDoc = (id: string) => {
    window.open(`/api/documents/render?id=${id}`, "_blank");
  };

  const printDoc = (id: string) => {
    const w = window.open(`/api/documents/render?id=${id}`, "_blank");
    if (w) {
      w.onload = () => { setTimeout(() => w.print(), 500); };
    }
  };

  const shareWhatsApp = async (id: string, number: string) => {
    const url = `${window.location.origin}/api/documents/render?id=${id}`;
    const text = `${t("doc.title")} - ${number}`;
    // Try WhatsApp (works on mobile + WhatsApp Web)
    window.open(`https://wa.me/?text=${encodeURIComponent(text + "\n" + url)}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <DuotoneIcon icon={<FileText />} variant="orange" size="sm" />
            {t("doc.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("doc.subtitle")}</p>
        </div>
        <Button onClick={() => setGenOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" /> {t("doc.new")}
        </Button>
      </div>

      {/* Document type quick cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {DOC_TYPES.map((dt) => {
          const Icon = dt.icon;
          return (
            <button
              key={dt.value}
              onClick={() => { setDocType(dt.value); setGenOpen(true); }}
              className="text-start"
            >
              <Card className="hover:shadow-md transition-shadow h-full">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${dt.color === "orange" ? "bg-primary/10 text-primary" : "bg-navy/10 text-navy"}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{docTypeLabel(dt.value, t)}</p>
                    <p className="text-xs text-muted-foreground">{t("doc.generate")}</p>
                  </div>
                </CardContent>
              </Card>
            </button>
          );
        })}
      </div>

      {/* Recent documents */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("doc.recent")}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : docs.length === 0 ? (
            <EmptyState message={t("doc.noDocs")} />
          ) : (
            <ScrollArea className="max-h-[55vh]">
              <Table>
                <TableHeader>
                  <TableRow className="sticky top-0 bg-muted/90 backdrop-blur z-10 hover:bg-muted/90">
                    <TableHead className="min-w-[120px]">{t("doc.number")}</TableHead>
                    <TableHead>{t("doc.type")}</TableHead>
                    <TableHead className="hidden sm:table-cell">{t("doc.date")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("mat.project")}</TableHead>
                    <TableHead className="text-end">{t("doc.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {docs.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-mono text-xs font-medium">{d.number}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{docTypeLabel(d.type, t)}</Badge>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">{formatDate(d.createdAt, language)}</TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground text-xs">
                        {projects.find((p) => p.id === d.projectId)?.name || "—"}
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openDoc(d.id)} title={t("doc.download")}>
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => printDoc(d.id)} title={t("doc.print")}>
                            <Printer className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-success hover:text-success" onClick={() => shareWhatsApp(d.id, d.number)} title={t("doc.whatsapp")}>
                            <MessageCircle className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <GenerateDialog
        open={genOpen}
        onOpenChange={setGenOpen}
        docType={docType}
        setDocType={setDocType}
        projects={projects}
        workers={workers}
        onGenerated={() => { refetch(); setGenOpen(false); }}
      />
    </div>
  );
}

function GenerateDialog({ open, onOpenChange, docType, setDocType, projects, workers, onGenerated }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  docType: string; setDocType: (v: string) => void;
  projects: Project[]; workers: Worker[]; onGenerated: () => void;
}) {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const [projectId, setProjectId] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [items, setItems] = useState<DocItem[]>([
    { description: "", quantity: 1, unit: "unité", unitCost: 0, amount: 0 },
  ]);
  const [notes, setNotes] = useState("");
  const [weather, setWeather] = useState("");
  const [status, setStatus] = useState("unpaid");
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setProjectId(""); setWorkerId("");
    setItems([{ description: "", quantity: 1, unit: "unité", unitCost: 0, amount: 0 }]);
    setNotes(""); setWeather(""); setStatus("unpaid");
  };

  const updateItem = (i: number, field: keyof DocItem, value: string | number) => {
    setItems((prev) => prev.map((it, idx) => {
      if (idx !== i) return it;
      const updated = { ...it, [field]: value };
      updated.amount = updated.quantity * updated.unitCost;
      return updated;
    }));
  };
  const addItem = () => setItems((prev) => [...prev, { description: "", quantity: 1, unit: "unité", unitCost: 0, amount: 0 }]);
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));

  const subtotal = items.reduce((s, it) => s + it.amount, 0);

  const submit = async () => {
    if (docType === "payroll_slip" && !workerId) return;
    if ((docType === "quote" || docType === "invoice") && items.length === 0) return;
    setLoading(true);
    const res = await apiRequest("/api/documents/generate", "POST", {
      type: docType,
      projectId: projectId || null,
      workerId: workerId || null,
      lang: language,
      items: items.filter((it) => it.description || it.unitCost > 0),
      notes, weather, status,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) {
      const doc = (res.data as { doc: GeneratedDoc }).doc;
      toast.success(t("doc.generated"));
      // Auto-open the document for immediate preview
      window.open(`/api/documents/render?id=${doc.id}`, "_blank");
      reset();
      onGenerated();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" /> {t("doc.new")}
          </DialogTitle>
          <DialogDescription>{t("doc.selectType")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Type selector */}
          <div className="grid grid-cols-2 gap-2">
            {DOC_TYPES.map((dt) => {
              const Icon = dt.icon;
              const active = docType === dt.value;
              return (
                <button
                  key={dt.value}
                  onClick={() => setDocType(dt.value)}
                  className={`flex items-center gap-2 rounded-lg border p-2.5 text-start transition-colors ${active ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-xs font-medium">{docTypeLabel(dt.value, t)}</span>
                </button>
              );
            })}
          </div>

          {/* Project selector */}
          {(docType !== "payroll_slip" || projectId) && (
            <div className="space-y-1.5">
              <Label>{t("doc.selectProject")}</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue placeholder={t("misc.select")} /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Worker selector for payroll */}
          {docType === "payroll_slip" && (
            <div className="space-y-1.5">
              <Label>{t("doc.selectWorker")}</Label>
              <Select value={workerId} onValueChange={setWorkerId}>
                <SelectTrigger><SelectValue placeholder={t("misc.select")} /></SelectTrigger>
                <SelectContent>
                  {workers.map((w) => <SelectItem key={w.id} value={w.id}>{w.name} {w.trade ? `(${w.trade})` : ""}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Items for quote/invoice */}
          {(docType === "quote" || docType === "invoice") && (
            <div className="space-y-1.5">
              <Label>{t("doc.items")}</Label>
              <div className="space-y-1.5">
                {items.map((it, i) => (
                  <div key={i} className="grid grid-cols-12 gap-1 items-center">
                    <Input
                      className="col-span-5 h-8 text-xs"
                      value={it.description}
                      onChange={(e) => updateItem(i, "description", e.target.value)}
                      placeholder={t("doc.description")}
                    />
                    <Input
                      className="col-span-2 h-8 text-xs text-end"
                      type="number"
                      value={it.quantity}
                      onChange={(e) => updateItem(i, "quantity", Number(e.target.value))}
                    />
                    <Input
                      className="col-span-3 h-8 text-xs text-end"
                      type="number"
                      value={it.unitCost}
                      onChange={(e) => updateItem(i, "unitCost", Number(e.target.value))}
                      placeholder="MAD"
                    />
                    <span className="col-span-1 text-xs text-end font-medium">{it.amount.toFixed(0)}</span>
                    {items.length > 1 && (
                      <Button size="icon" variant="ghost" className="col-span-1 h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeItem(i)}>
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <Button size="sm" variant="ghost" onClick={addItem} className="gap-1 text-xs h-7">
                <Plus className="h-3 w-3" /> {t("doc.addItem")}
              </Button>
              {subtotal > 0 && (
                <div className="flex justify-between rounded-md bg-muted/50 px-3 py-1.5 text-sm">
                  <span className="text-muted-foreground">{t("doc.subtotal")}</span>
                  <span className="font-semibold">{formatCurrency(subtotal, language)}</span>
                </div>
              )}
            </div>
          )}

          {/* Status for invoice */}
          {docType === "invoice" && (
            <div className="space-y-1.5">
              <Label>{t("doc.status")}</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unpaid">{t("doc.unpaid")}</SelectItem>
                  <SelectItem value="partial">{t("doc.partial")}</SelectItem>
                  <SelectItem value="paid">{t("doc.paid")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Notes for site report / invoice */}
          {(docType === "site_report" || docType === "invoice") && (
            <div className="space-y-1.5">
              <Label>{docType === "site_report" ? t("doc.workSummary") : t("doc.notes")}</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>
          )}

          {/* Weather for site report */}
          {docType === "site_report" && (
            <div className="space-y-1.5">
              <Label>{t("doc.weather")}</Label>
              <Input value={weather} onChange={(e) => setWeather(e.target.value)} placeholder="Ensoleillé, 24°C" />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || (docType === "payroll_slip" && !workerId)}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <FileText className="h-4 w-4 me-1.5" />}
            {t("doc.generate")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
