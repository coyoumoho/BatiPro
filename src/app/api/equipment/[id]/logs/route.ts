import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const logs = await db.equipmentLog.findMany({
    where: { equipmentId: id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ ok: true, logs });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { type, amount, date, note, projectId } = body;
    if (!type || !amount) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const log = await db.equipmentLog.create({
      data: {
        equipmentId: id,
        projectId: projectId || null,
        type,
        amount: Number(amount),
        date: date ? new Date(date) : new Date(),
        note: note || null,
      },
    });
    // Also create a FinancialRecord so equipment costs feed into net profit calculations
    if (projectId) {
      await db.financialRecord.create({
        data: {
          projectId,
          type: "expense",
          category: `equipment_${type}`,
          amount: Number(amount),
          date: date ? new Date(date) : new Date(),
          note: note || `Equipment: ${type}`,
        },
      });
    }
    return NextResponse.json({ ok: true, log });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
