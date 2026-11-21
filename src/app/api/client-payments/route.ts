import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const where = projectId ? { projectId } : {};
  const payments = await db.clientPayment.findMany({
    where,
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ ok: true, payments });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, type, amount, date, method, note, checkNoteId } = body;
    if (!projectId || !amount || !date) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const payment = await db.clientPayment.create({
      data: {
        projectId,
        type: type || "installment",
        amount: Number(amount),
        date: new Date(date),
        method: method || "cash",
        note: note || null,
        checkNoteId: checkNoteId || null,
      },
    });
    return NextResponse.json({ ok: true, payment });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
