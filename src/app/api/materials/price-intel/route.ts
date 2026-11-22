import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/materials/price-intel
// Returns per-item price intelligence: cheapest supplier, avg, history, alerts.
export async function GET() {
  const history = await db.supplierPriceHistory.findMany({
    orderBy: { date: "desc" },
    take: 1000,
  });

  // Group by item
  const byItem = new Map<string, typeof history>();
  for (const h of history) {
    const arr = byItem.get(h.item) ?? [];
    arr.push(h);
    byItem.set(h.item, arr);
  }

  const intel = Array.from(byItem.entries()).map(([item, records]) => {
    // Group by supplier within item
    const bySupplier = new Map<string, { prices: number[]; lastDate: Date; lastCost: number }>();
    for (const r of records) {
      const entry = bySupplier.get(r.supplier);
      if (entry) {
        entry.prices.push(r.unitCost);
        if (r.date > entry.lastDate) {
          entry.lastDate = r.date;
          entry.lastCost = r.unitCost;
        }
      } else {
        bySupplier.set(r.supplier, { prices: [r.unitCost], lastDate: r.date, lastCost: r.unitCost });
      }
    }

    const supplierRows = Array.from(bySupplier.entries()).map(([supplier, e]) => {
      const avg = e.prices.reduce((s, p) => s + p, 0) / e.prices.length;
      const min = Math.min(...e.prices);
      const prev = e.prices.length > 1 ? e.prices[e.prices.length - 2] : e.lastCost;
      const diff = e.lastCost - prev;
      const pct = prev > 0 ? Math.round((diff / prev) * 100) : 0;
      return {
        supplier,
        lastCost: e.lastCost,
        avg: Math.round(avg * 100) / 100,
        min,
        prev,
        diff: Math.round(diff * 100) / 100,
        pct,
        increased: diff > 0.01,
        decreased: diff < -0.01,
        lastDate: e.lastDate,
        count: e.prices.length,
      };
    });

    // Cheapest by last cost
    const cheapest = supplierRows.reduce((a, b) => (a.lastCost <= b.lastCost ? a : b), supplierRows[0]);

    // History (chronological)
    const chronological = [...records].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(-20);

    return {
      item,
      unit: records[0]?.unit ?? "unit",
      cheapest,
      suppliers: supplierRows.sort((a, b) => a.lastCost - b.lastCost),
      history: chronological,
      hasAlert: supplierRows.some((s) => s.increased),
    };
  });

  intel.sort((a, b) => b.history.length - a.history.length);

  return NextResponse.json({ ok: true, intel });
}
