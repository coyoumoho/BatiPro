import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const where = projectId ? { projectId } : {};
  const equipment = await db.equipment.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
  // Attach logs + total cost
  const enriched = await Promise.all(
    equipment.map(async (e) => {
      const logs = await db.equipmentLog.findMany({
        where: { equipmentId: e.id },
        orderBy: { date: "desc" },
      });
      const totalCost = logs.reduce((s, l) => s + l.amount, 0);
      return { ...e, logs, totalCost };
    })
  );
  return NextResponse.json({ ok: true, equipment: enriched });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, type, ownership, status, dailyRate, monthlyRate, purchaseCost, projectId, notes, acquiredAt } = body;
    if (!name || !type) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const eq = await db.equipment.create({
      data: {
        name: String(name).trim(),
        type,
        ownership: ownership || "owned",
        status: status || "available",
        dailyRate: Number(dailyRate) || 0,
        monthlyRate: Number(monthlyRate) || 0,
        purchaseCost: Number(purchaseCost) || 0,
        projectId: projectId || null,
        notes: notes || null,
        acquiredAt: acquiredAt ? new Date(acquiredAt) : null,
      },
    });
    return NextResponse.json({ ok: true, equipment: eq });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
