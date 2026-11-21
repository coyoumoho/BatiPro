import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const materials = await db.materialPurchase.findMany({
    orderBy: { date: "desc" },
    take: 300,
  });
  return NextResponse.json({ ok: true, materials });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, item, quantity, unit, unitCost, supplier, date } = body;
    if (!projectId || !item || !supplier || quantity == null || unitCost == null) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const q = Number(quantity);
    const uc = Number(unitCost);
    const totalCost = q * uc;
    const d = date ? new Date(date) : new Date();

    const material = await db.materialPurchase.create({
      data: {
        projectId,
        item: String(item).trim(),
        quantity: q,
        unit: unit || "unit",
        unitCost: uc,
        totalCost,
        supplier: String(supplier).trim(),
        date: d,
      },
    });

    // Log price history (upsert-like: just append a row per purchase)
    await db.supplierPriceHistory.create({
      data: {
        item: String(item).trim(),
        supplier: String(supplier).trim(),
        unit: unit || "unit",
        unitCost: uc,
        date: d,
      },
    });

    return NextResponse.json({ ok: true, material });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
