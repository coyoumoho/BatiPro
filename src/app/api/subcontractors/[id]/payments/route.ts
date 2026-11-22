import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payments = await db.subcontractorPayment.findMany({
    where: { subcontractorId: id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ ok: true, payments });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { type, amount, date, milestone, note, projectId } = body;
    if (!type || !amount || !projectId) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const payment = await db.subcontractorPayment.create({
      data: {
        subcontractorId: id,
        projectId,
        type,
        amount: Number(amount),
        date: date ? new Date(date) : new Date(),
        milestone: milestone || null,
        note: note || null,
      },
    });
    // Update paidAmount on the subcontractor
    const allPayments = await db.subcontractorPayment.findMany({ where: { subcontractorId: id } });
    const totalPaid = allPayments.reduce((s, p) => s + p.amount, 0);
    await db.subcontractor.update({ where: { id }, data: { paidAmount: totalPaid } });
    return NextResponse.json({ ok: true, payment, paidAmount: totalPaid });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
