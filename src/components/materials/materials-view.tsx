"use client";

import { useState, useRef, useMemo } from "react";
import {
  Package, Plus, TrendingDown, TrendingUp, Trophy, AlertTriangle,
  Loader2, ScanLine, X, Trash2, History, Tag, MapPin,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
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
import { formatCurrency, formatDate, toDateInputValue } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { EmptyState } from "@/components/dashboard/stat-card";
import { OcrScanner } from "@/components/ocr/ocr-scanner";

interface MaterialPurchase {
  id: string; projectId: string; item: string; quantity: number; unit: string;
  unitCost: number; totalCost: number; supplier: string; date: string;
}
interface ProjectsResp { ok: boolean; projects: Array<{ id: string; name: string }> }
interface MaterialsResp { ok: boolean; materials: MaterialPurchase[] }
interface PriceIntelResp {
  ok: boolean;
  intel: Array<{
    item: string; unit: string;
    cheapest: { supplier: string; lastCost: number };
    suppliers: Array<{ supplier: string; lastCost: number; avg: number; min: number; prev: number; diff: number; pct: number; increased: boolean; decreased: boolean; count: number; lastDate: string }>;
    history: Array<{ supplier: string; unitCost: number; date: string }>;
    hasAlert: boolean;
  }>;
}

export function MaterialsView() {
  const tab = useAppStore((s) => s.materialsTab);
  const setTab = useAppStore((s) => s.setMaterialsTab);
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
          <DuotoneIcon icon={<Package />} variant="orange" size="sm" />
          {t("mat.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("mat.subtitle")}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="purchases">{t("nav.materials")}</TabsTrigger>
          <TabsTrigger value="price-intel">{t("mat.priceIntel")}</TabsTrigger>
        </TabsList>
        <TabsContent value="purchases" className="mt-4">
          <PurchasesTab />
        </TabsContent>
        <TabsContent value="price-intel" className="mt-4">
          <PriceIntelTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PurchasesTab() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data: projectsData } = useFetch<ProjectsResp>("/api/projects");
  const { data, loading, refetch } = useFetch<MaterialsResp>("/api/materials");
  const [addOpen, setAddOpen] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);

  // Derive project name lookup from the fetched projects (no setState-in-effect needed)
  const projectMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const p of projectsData?.projects ?? []) m[p.id] = p.name;
    return m;
  }, [projectsData]);

  const materials = data?.materials ?? [];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button onClick={() => setAddOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> {t("mat.new")}</Button>
        <Button variant="outline" onClick={() => setOcrOpen(true)} className="gap-1.5">
          <ScanLine className="h-4 w-4 text-primary" /> {t("mat.scanInvoice")}
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : materials.length === 0 ? (
            <EmptyState message={t("misc.noResults")} />
          ) : (
            <ScrollArea className="max-h-[65vh]">
              <Table>
                <TableHeader>
                  <TableRow className="sticky top-0 bg-muted/90 backdrop-blur z-10 hover:bg-muted/90">
                    <TableHead className="min-w-[160px]">{t("mat.item")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("mat.supplier")}</TableHead>
                    <TableHead className="hidden sm:table-cell">{t("mat.project")}</TableHead>
                    <TableHead className="text-end">{t("mat.quantity")}</TableHead>
                    <TableHead className="text-end hidden sm:table-cell">{t("mat.unitCost")}</TableHead>
                    <TableHead className="text-end">{t("mat.total")}</TableHead>
                    <TableHead className="text-end hidden lg:table-cell">{t("mat.date")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {materials.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.item}</TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">{m.supplier}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{projectMap[m.projectId] || "—"}</TableCell>
                      <TableCell className="text-end">{m.quantity} {m.unit}</TableCell>
                      <TableCell className="text-end hidden sm:table-cell text-muted-foreground">{formatCurrency(m.unitCost, language)}</TableCell>
                      <TableCell className="text-end font-semibold">{formatCurrency(m.totalCost, language)}</TableCell>
                      <TableCell className="text-end hidden lg:table-cell text-muted-foreground">{formatDate(m.date, language)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <AddMaterialDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        projects={projectsData?.projects ?? []}
        onSaved={() => { refetch(); setAddOpen(false); }}
      />
      <OcrScanner
        open={ocrOpen}
        onOpenChange={setOcrOpen}
        projects={projectsData?.projects ?? []}
        onSaved={() => { refetch(); setOcrOpen(false); }}
      />
    </div>
  );
}

function AddMaterialDialog({ open, onOpenChange, projects, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  projects: Array<{ id: string; name: string }>; onSaved: () => void;
}) {
  const { t } = useI18n();
  const [projectId, setProjectId] = useState("");
  const [item, setItem] = useState("");
  const [supplier, setSupplier] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("sac");
  const [unitCost, setUnitCost] = useState("");
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!projectId || !item || !supplier || !quantity || !unitCost) return;
    setLoading(true);
    const res = await apiRequest("/api/materials", "POST", {
      projectId, item, supplier, quantity: Number(quantity), unit, unitCost: Number(unitCost), date,
    }, { onError: () => toast.error(t("toast.error")) });
    setLoading(false);
    if (res.ok) {
      toast.success(t("doc.generated"));
      setItem(""); setSupplier(""); setQuantity(""); setUnitCost("");
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{t("mat.new")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("mat.project")}</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger><SelectValue placeholder={t("misc.select")} /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("mat.item")}</Label>
            <Input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Ciment CPJ 45" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("mat.supplier")}</Label>
              <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Droguerie Atlas" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("mat.date")}</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <Label>{t("mat.quantity")}</Label>
              <Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("mat.unit")}</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sac">sac</SelectItem>
                  <SelectItem value="m3">m³</SelectItem>
                  <SelectItem value="m2">m²</SelectItem>
                  <SelectItem value="litre">litre</SelectItem>
                  <SelectItem value="kg">kg</SelectItem>
                  <SelectItem value="piece">pièce</SelectItem>
                  <SelectItem value="ton">tonne</SelectItem>
                  <SelectItem value="rouleau">rouleau</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("mat.unitCost")} (MAD)</Label>
              <Input type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          <Button onClick={submit} disabled={loading || !projectId || !item || !supplier || !quantity || !unitCost}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Plus className="h-4 w-4 me-1.5" />}
            {t("misc.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PriceIntelTab() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const { data, loading } = useFetch<PriceIntelResp>("/api/materials/price-intel");
  const intel = data?.intel ?? [];

  if (loading) {
    return <div className="grid sm:grid-cols-2 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}</div>;
  }
  if (intel.length === 0) return <EmptyState message={t("mat.noHistory")} />;

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {intel.map((row) => (
        <Card key={row.item} className={row.hasAlert ? "border-warning/40" : ""}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" />
                  {row.item}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">{t("mat.cheapestAt", { supplier: row.cheapest.supplier })}</p>
              </div>
              {row.hasAlert && (
                <Badge variant="outline" className="border-warning/40 bg-warning/10 text-warning gap-1">
                  <AlertTriangle className="h-3 w-3" /> {t("mat.priceAlert")}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            <div className="flex items-center justify-between rounded-md bg-success/10 px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs text-success font-medium">
                <Trophy className="h-3.5 w-3.5" /> {t("mat.bestPrice")}
              </span>
              <span className="font-bold text-success">{formatCurrency(row.cheapest.lastCost, language)}</span>
            </div>
            <div className="space-y-1">
              {row.suppliers.map((s) => (
                <div key={s.supplier} className="flex items-center justify-between text-sm py-1">
                  <div className="min-w-0">
                    <span className="font-medium truncate">{s.supplier}</span>
                    <span className="text-xs text-muted-foreground ms-1.5">· {s.count}×</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {s.increased && (
                      <span className="flex items-center gap-0.5 text-xs text-destructive">
                        <TrendingUp className="h-3 w-3" /> +{s.pct}%
                      </span>
                    )}
                    {s.decreased && (
                      <span className="flex items-center gap-0.5 text-xs text-success">
                        <TrendingDown className="h-3 w-3" /> {s.pct}%
                      </span>
                    )}
                    <span className={`font-semibold ${s.lastCost === row.cheapest.lastCost ? "text-success" : ""}`}>
                      {formatCurrency(s.lastCost, language)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {row.history.length > 1 && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                  <History className="h-3 w-3" /> {t("mat.priceHistory")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(row.history[0].unitCost, language)} → {formatCurrency(row.history[row.history.length - 1].unitCost, language)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
