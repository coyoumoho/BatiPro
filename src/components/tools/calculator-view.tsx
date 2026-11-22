"use client";

import { useState, useMemo } from "react";
import {
  Calculator, Ruler, Box, Grid3x3, PaintBucket, Package,
  Wallet, ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch } from "@/hooks/use-fetch";
import { formatCurrency } from "@/lib/format";
import { DuotoneIcon } from "@/components/shared/duotone-icon";
import { GuideContent } from "@/components/guide/guide-content";

interface PriceIntelResp {
  ok: boolean;
  intel: Array<{ item: string; unit: string; cheapest: { supplier: string; lastCost: number } }>;
}

export function CalculatorView() {
  const tab = useAppStore((s) => s.toolsTab);
  const setTab = useAppStore((s) => s.setToolsTab);
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
          <DuotoneIcon icon={<Calculator />} variant="orange" size="sm" />
          {t("calc.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("calc.subtitle")}</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="calculator">{t("calc.title")}</TabsTrigger>
          <TabsTrigger value="guide">{t("guide.open")}</TabsTrigger>
        </TabsList>
        <TabsContent value="calculator" className="mt-4">
          <CalculatorTabs />
        </TabsContent>
        <TabsContent value="guide" className="mt-4">
          <GuideContent />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CalculatorTabs() {
  const { t } = useI18n();
  const [calcType, setCalcType] = useState("concrete");
  const { data: priceData } = useFetch<PriceIntelResp>("/api/materials/price-intel");

  // Build a price lookup: normalized item name -> cheapest cost
  const priceLookup = useMemo(() => {
    const m: Record<string, { cost: number; unit: string }> = {};
    for (const i of priceData?.intel ?? []) {
      const key = i.item.toLowerCase();
      m[key] = { cost: i.cheapest.lastCost, unit: i.unit };
    }
    return m;
  }, [priceData]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <Label className="text-sm font-medium mb-2 block">{t("calc.type")}</Label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "concrete", label: t("calc.concrete"), icon: Box },
              { id: "masonry", label: t("calc.masonry"), icon: Grid3x3 },
              { id: "tiling", label: t("calc.tiling"), icon: Package },
              { id: "painting", label: t("calc.painting"), icon: PaintBucket },
            ].map((c) => {
              const Icon = c.icon;
              const active = calcType === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setCalcType(c.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border p-3 transition-colors ${
                    active ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-medium text-center">{c.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {calcType === "concrete" && <ConcreteCalc prices={priceLookup} t={t} />}
      {calcType === "masonry" && <MasonryCalc prices={priceLookup} t={t} />}
      {calcType === "tiling" && <TilingCalc prices={priceLookup} t={t} />}
      {calcType === "painting" && <PaintingCalc prices={priceLookup} t={t} />}
    </div>
  );
}

type PriceLookup = Record<string, { cost: number; unit: string }>;
type TFunc = (k: string, vars?: Record<string, string | number>) => string;

function ResultRow({ label, value, unit, cost, t, lang }: {
  label: string; value: string | number; unit?: string; cost?: number; t: TFunc; lang: string;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b last:border-0">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Ruler className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-medium">{label}</p>
          {unit && <p className="text-xs text-muted-foreground">{unit}</p>}
        </div>
      </div>
      <div className="text-end">
        <p className="text-lg font-bold">{value}</p>
        {cost != null && <p className="text-xs text-success font-medium">{formatCurrency(cost, lang)}</p>}
      </div>
    </div>
  );
}

function ConcreteCalc({ prices, t }: { prices: PriceLookup; t: TFunc }) {
  const lang = useAppStore((s) => s.language);
  const [length, setLength] = useState("10");
  const [width, setWidth] = useState("5");
  const [thickness, setThickness] = useState("20"); // cm

  const { volume, cementBags, sandM3, gravelM3, cementCost, sandCost, gravelCost, total } = useMemo(() => {
    const L = Number(length) || 0;
    const W = Number(width) || 0;
    const T = Number(thickness) || 0;
    const vol = (L * W * T) / 100; // m³ (cm → m)
    // Dosage for Béton dosé à 350kg/m³:
    // Cement: 350 kg/m³ → 7 bags (50kg) per m³
    // Sand: 0.4 m³ per m³ concrete
    // Gravel: 0.8 m³ per m³ concrete
    const cement = Math.ceil(vol * 7);
    const sand = vol * 0.4;
    const gravel = vol * 0.8;
    const cCost = (prices["ciment"]?.cost ?? 75) * cement;
    const sCost = (prices["sable"]?.cost ?? 120) * sand;
    const gCost = (prices["gravier"]?.cost ?? 100) * gravel;
    return {
      volume: vol, cementBags: cement, sandM3: sand, gravelM3: gravel,
      cementCost: cCost, sandCost: sCost, gravelCost: gCost, total: cCost + sCost + gCost,
    };
  }, [length, width, thickness, prices]);

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Box className="h-4 w-4 text-primary" /> {t("calc.concrete")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <Label>{t("calc.length")}</Label>
              <Input type="number" value={length} onChange={(e) => setLength(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("calc.width")}</Label>
              <Input type="number" value={width} onChange={(e) => setWidth(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("calc.thickness")}</Label>
              <Input type="number" value={thickness} onChange={(e) => setThickness(e.target.value)} />
            </div>
          </div>
          <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("calc.volume")}: </span>
            <span className="font-bold">{volume.toFixed(2)} m³</span>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{t("calc.results")}</CardTitle><CardDescription>{t("calc.basedOn")}</CardDescription></CardHeader>
        <CardContent>
          <ResultRow label={t("calc.cement")} value={cementBags} unit="sacs 50kg" cost={cementCost} t={t} lang={lang} />
          <ResultRow label={t("calc.sand")} value={sandM3.toFixed(2)} unit="m³" cost={sandCost} t={t} lang={lang} />
          <ResultRow label={t("calc.gravel")} value={gravelM3.toFixed(2)} unit="m³" cost={gravelCost} t={t} lang={lang} />
          <div className="flex items-center justify-between mt-3 pt-3 border-t-2">
            <span className="font-semibold flex items-center gap-1.5"><Wallet className="h-4 w-4 text-primary" /> {t("calc.estimatedCost")}</span>
            <span className="text-xl font-bold text-primary">{formatCurrency(total, lang)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MasonryCalc({ prices, t }: { prices: PriceLookup; t: TFunc }) {
  const lang = useAppStore((s) => s.language);
  const [length, setLength] = useState("10");
  const [height, setHeight] = useState("3");
  const [wallType, setWallType] = useState("hollow");

  const { area, bricks, mortar, bricksCost, mortarCost, total } = useMemo(() => {
    const L = Number(length) || 0;
    const H = Number(height) || 0;
    const a = L * H; // m²
    // Hollow brick (brique creuse 20x20x40): ~12.5 per m²
    // Cement block (agglo 20x20x40): ~12.5 per m²
    const perM2 = wallType === "hollow" ? 12.5 : 12.5;
    const b = Math.ceil(a * perM2);
    // Mortar: ~0.025 m³ per m² of wall
    const m = a * 0.025;
    const bCost = (prices["brique"]?.cost ?? 3.5) * b;
    const mCost = (prices["mortier"]?.cost ?? 350) * m;
    return { area: a, bricks: b, mortar: m, bricksCost: bCost, mortarCost: mCost, total: bCost + mCost };
  }, [length, height, wallType, prices]);

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Grid3x3 className="h-4 w-4 text-primary" /> {t("calc.masonry")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("calc.length")}</Label>
              <Input type="number" value={length} onChange={(e) => setLength(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("calc.height")}</Label>
              <Input type="number" value={height} onChange={(e) => setHeight(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("calc.wallType")}</Label>
            <Select value={wallType} onValueChange={setWallType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="hollow">{t("calc.hollowBrick")}</SelectItem>
                <SelectItem value="block">{t("calc.cementBlock")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("calc.area")}: </span>
            <span className="font-bold">{area.toFixed(2)} m²</span>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{t("calc.results")}</CardTitle></CardHeader>
        <CardContent>
          <ResultRow label={t("calc.bricks")} value={bricks} unit={wallType === "hollow" ? "briques" : "agglos"} cost={bricksCost} t={t} lang={lang} />
          <ResultRow label={t("calc.mortar")} value={mortar.toFixed(2)} unit="m³" cost={mortarCost} t={t} lang={lang} />
          <div className="flex items-center justify-between mt-3 pt-3 border-t-2">
            <span className="font-semibold flex items-center gap-1.5"><Wallet className="h-4 w-4 text-primary" /> {t("calc.estimatedCost")}</span>
            <span className="text-xl font-bold text-primary">{formatCurrency(total, lang)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TilingCalc({ prices, t }: { prices: PriceLookup; t: TFunc }) {
  const lang = useAppStore((s) => s.language);
  const [length, setLength] = useState("5");
  const [width, setWidth] = useState("4");
  const [tileSize, setTileSize] = useState("60");

  const { area, tilesM2, boxes, adhesive, tilesCost, adhesiveCost, total } = useMemo(() => {
    const L = Number(length) || 0;
    const W = Number(width) || 0;
    const a = L * W;
    const waste = a * 1.1; // 10% waste margin
    // Boxes: typically 1 box = 1.44 m² (60x60) or ~1.0 m² (45x45)
    const boxM2 = tileSize === "60" ? 1.44 : tileSize === "45" ? 1.0 : 0.81;
    const bx = Math.ceil(waste / boxM2);
    // Adhesive: ~5kg per m² → 25kg bags → ~5 m² per bag
    const adh = Math.ceil(waste / 5);
    const tCost = (prices["carrelage"]?.cost ?? 80) * waste;
    const aCost = (prices["colle"]?.cost ?? 45) * adh;
    return { area: a, tilesM2: waste, boxes: bx, adhesive: adh, tilesCost: tCost, adhesiveCost: aCost, total: tCost + aCost };
  }, [length, width, tileSize, prices]);

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Package className="h-4 w-4 text-primary" /> {t("calc.tiling")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("calc.length")}</Label>
              <Input type="number" value={length} onChange={(e) => setLength(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("calc.width")}</Label>
              <Input type="number" value={width} onChange={(e) => setWidth(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("calc.tileSize")}</Label>
            <Select value={tileSize} onValueChange={setTileSize}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="60">60×60 cm</SelectItem>
                <SelectItem value="45">45×45 cm</SelectItem>
                <SelectItem value="30">30×30 cm</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("calc.area")}: </span>
            <span className="font-bold">{area.toFixed(2)} m²</span>
            <Badge variant="outline" className="ms-2 text-[10px]">{t("calc.wasteNote")}</Badge>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{t("calc.results")}</CardTitle></CardHeader>
        <CardContent>
          <ResultRow label={t("calc.tilesM2")} value={tilesM2.toFixed(2)} unit="m²" cost={tilesCost} t={t} lang={lang} />
          <ResultRow label={t("calc.tileBoxes")} value={boxes} unit="cartons" cost={undefined} t={t} lang={lang} />
          <ResultRow label={t("calc.adhesive")} value={adhesive} unit="sacs 25kg" cost={adhesiveCost} t={t} lang={lang} />
          <div className="flex items-center justify-between mt-3 pt-3 border-t-2">
            <span className="font-semibold flex items-center gap-1.5"><Wallet className="h-4 w-4 text-primary" /> {t("calc.estimatedCost")}</span>
            <span className="text-xl font-bold text-primary">{formatCurrency(total, lang)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PaintingCalc({ prices, t }: { prices: PriceLookup; t: TFunc }) {
  const lang = useAppStore((s) => s.language);
  const [length, setLength] = useState("10");
  const [height, setHeight] = useState("3");
  const [mode, setMode] = useState("paint"); // paint | plaster
  const [coats, setCoats] = useState("2");

  const { area, liters, bags, cost, total } = useMemo(() => {
    const L = Number(length) || 0;
    const H = Number(height) || 0;
    const a = L * H;
    const c = Number(coats) || 1;
    if (mode === "paint") {
      // Paint: ~0.1 L per m² per coat
      const l = a * c * 0.1;
      const cCost = (prices["peinture"]?.cost ?? 35) * l;
      return { area: a, liters: l, bags: 0, cost: cCost, total: cCost };
    }
    // Plaster: ~10kg per m² → 25kg bags
    const b = Math.ceil((a * c * 10) / 25);
    const pCost = (prices["plâtre"]?.cost ?? 40) * b;
    return { area: a, liters: 0, bags: b, cost: pCost, total: pCost };
  }, [length, height, mode, coats, prices]);

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><PaintBucket className="h-4 w-4 text-primary" /> {t("calc.painting")}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("calc.length")}</Label>
              <Input type="number" value={length} onChange={(e) => setLength(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("calc.height")}</Label>
              <Input type="number" value={height} onChange={(e) => setHeight(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>{t("calc.type")}</Label>
              <Select value={mode} onValueChange={setMode}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="paint">{t("calc.paintLiters")}</SelectItem>
                  <SelectItem value="plaster">{t("calc.plasterBags")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Coats / Layers</Label>
              <Input type="number" value={coats} onChange={(e) => setCoats(e.target.value)} />
            </div>
          </div>
          <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("calc.area")}: </span>
            <span className="font-bold">{area.toFixed(2)} m²</span>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{t("calc.results")}</CardTitle></CardHeader>
        <CardContent>
          {mode === "paint" ? (
            <ResultRow label={t("calc.paintLiters")} value={liters.toFixed(1)} unit="litres" cost={cost} t={t} lang={lang} />
          ) : (
            <ResultRow label={t("calc.plasterBags")} value={bags} unit="sacs 25kg" cost={cost} t={t} lang={lang} />
          )}
          <div className="flex items-center justify-between mt-3 pt-3 border-t-2">
            <span className="font-semibold flex items-center gap-1.5"><Wallet className="h-4 w-4 text-primary" /> {t("calc.estimatedCost")}</span>
            <span className="text-xl font-bold text-primary">{formatCurrency(total, lang)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Guide content is rendered in the Guide tab via GuideContent component
