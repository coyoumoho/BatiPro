"use client";

import { useState, useRef, useCallback } from "react";
import {
  ScanLine, Camera, Upload, Loader2, Check, X, Plus, Trash2,
  FileText, AlertCircle,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useI18n } from "@/hooks/use-i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { formatCurrency } from "@/lib/format";

interface OcrItem {
  item: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost?: number;
}

interface ScanResult {
  ok: boolean;
  supplier?: string | null;
  date?: string | null;
  total?: number | null;
  items: OcrItem[];
  error?: string;
}

export function OcrScanner({ open, onOpenChange, projects, onSaved }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projects: Array<{ id: string; name: string }>;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [imageData, setImageData] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [items, setItems] = useState<OcrItem[]>([]);
  const [supplier, setSupplier] = useState("");
  const [projectId, setProjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setImageData(null);
    setResult(null);
    setItems([]);
    setSupplier("");
  };

  const handleFile = useCallback(async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setImageData(dataUrl);
      setScanning(true);
      try {
        const res = await apiRequest("/api/ocr/scan", "POST", { image: dataUrl });
        setScanning(false);
        if (res.ok && res.data) {
          const r = res.data as ScanResult;
          if (r.items.length === 0) {
            toast.error(t("ocr.noItems"));
          }
          setResult(r);
          setItems(r.items.map((it) => ({ ...it, totalCost: it.totalCost ?? it.quantity * it.unitCost })));
          if (r.supplier) setSupplier(r.supplier);
        } else {
          toast.error(t("ocr.error"));
        }
      } catch {
        setScanning(false);
        toast.error(t("ocr.error"));
      }
    };
    reader.readAsDataURL(file);
  }, [t]);

  const onCamera = () => cameraInputRef.current?.click();
  const onUpload = () => fileInputRef.current?.click();

  const updateItem = (i: number, field: keyof OcrItem, value: string | number) => {
    setItems((prev) => prev.map((it, idx) => idx === i ? { ...it, [field]: value } : it));
  };
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));
  const addItem = () => setItems((prev) => [...prev, { item: "", quantity: 1, unit: "sac", unitCost: 0, totalCost: 0 }]);

  const total = items.reduce((s, it) => s + (it.quantity * it.unitCost), 0);

  const save = async () => {
    if (!projectId || items.length === 0) return;
    setSaving(true);
    let okCount = 0;
    for (const it of items) {
      if (!it.item.trim() || it.quantity <= 0) continue;
      const res = await apiRequest("/api/materials", "POST", {
        projectId,
        item: it.item,
        supplier: supplier || "—",
        quantity: Number(it.quantity),
        unit: it.unit,
        unitCost: Number(it.unitCost),
        date: result?.date || new Date().toISOString(),
      });
      if (res.ok) okCount++;
    }
    setSaving(false);
    if (okCount > 0) {
      toast.success(`${okCount} ${t("doc.generated")}`);
      reset();
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-primary" /> {t("ocr.title")}
          </DialogTitle>
          <DialogDescription>{t("ocr.subtitle")}</DialogDescription>
        </DialogHeader>

        {/* Step 1: Capture */}
        {!imageData && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={onCamera} className="flex-col h-24 gap-2">
                <Camera className="h-6 w-6 text-primary" />
                <span className="text-xs">{t("ocr.capture")}</span>
              </Button>
              <Button variant="outline" onClick={onUpload} className="flex-col h-24 gap-2">
                <Upload className="h-6 w-6 text-primary" />
                <span className="text-xs">{t("ocr.upload")}</span>
              </Button>
            </div>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            <p className="text-xs text-muted-foreground text-center">{t("ocr.hint")}</p>
          </div>
        )}

        {/* Step 2: Scanning */}
        {imageData && scanning && (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <div className="relative">
              <img src={imageData} alt="invoice" className="max-h-48 rounded-md opacity-50" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{t("ocr.scanning")}</p>
          </div>
        )}

        {/* Step 3: Preview & confirm */}
        {imageData && !scanning && result && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <img src={imageData} alt="invoice" className="h-16 w-16 object-cover rounded border" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <FileText className="h-3 w-3" /> {t("ocr.preview")}
                </div>
                <Button size="sm" variant="ghost" onClick={reset} className="h-6 text-xs gap-1">
                  <X className="h-3 w-3" /> {t("ocr.retaken")}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("ocr.supplier")}</Label>
              <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>{t("ocr.selectProject")}</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger><SelectValue placeholder={t("misc.select")} /></SelectTrigger>
                <SelectContent>
                  {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("ocr.items")} ({items.length})</Label>
              <div className="space-y-1.5 max-h-52 overflow-y-auto pe-1">
                {items.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2 flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" /> {t("ocr.noItems")}
                  </p>
                ) : items.map((it, i) => (
                  <div key={i} className="grid grid-cols-12 gap-1 items-center">
                    <Input
                      className="col-span-5 h-8 text-xs"
                      value={it.item}
                      onChange={(e) => updateItem(i, "item", e.target.value)}
                      placeholder="Ciment"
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
                    <span className="col-span-1 text-xs text-end font-medium">{(it.quantity * it.unitCost).toFixed(0)}</span>
                    <Button size="icon" variant="ghost" className="col-span-1 h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeItem(i)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button size="sm" variant="ghost" onClick={addItem} className="gap-1 text-xs h-7">
                <Plus className="h-3 w-3" /> {t("ocr.addRow")}
              </Button>
            </div>

            {total > 0 && (
              <div className="flex justify-between rounded-md bg-primary/5 px-3 py-2 text-sm">
                <span className="text-muted-foreground">{t("ocr.totalDetected")}</span>
                <span className="font-bold text-primary">{formatCurrency(total, "fr")}</span>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("misc.cancel")}</Button>
          {imageData && !scanning && (
            <Button onClick={save} disabled={saving || !projectId || items.length === 0}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Check className="h-4 w-4 me-1.5" />}
              {t("ocr.confirmSave")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
