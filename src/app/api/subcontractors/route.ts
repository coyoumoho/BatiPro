import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const where = projectId ? { projectId } : {};
  const subcontractors = await db.subcontractor.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
  // Attach payments + computed balances
  const enriched = await Promise.all(
    subcontractors.map(async (s) => {
      const payments = await db.subcontractorPayment.findMany({
        where: { subcontractorId: s.id },
        orderBy: { date: "desc" },
      });
      const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0);
      const balanceDue = Math.max(0, s.agreedPrice - paidAmount);
      return { ...s, paidAmount, balanceDue, payments };
    })
  );
  return NextResponse.json({ ok: true, subcontractors: enriched });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, name, specialty, contactName, phone, email, contractScope, priceType, agreedPrice, startDate, endDate } = body;
    if (!projectId || !name || !specialty) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const sub = await db.subcontractor.create({
      data: {
        projectId,
        name: String(name).trim(),
        specialty,
        contactName: contactName || null,
        phone: phone || null,
        email: email || null,
        contractScope: contractScope || null,
        priceType: priceType || "lump_sum",
        agreedPrice: Number(agreedPrice) || 0,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
      },
    });
    return NextResponse.json({ ok: true, subcontractor: sub });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
