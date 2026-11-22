import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const allowed = ["name", "specialty", "contactName", "phone", "email", "contractScope", "priceType", "agreedPrice", "status", "progress", "startDate", "endDate"];
    const data: Record<string, unknown> = {};
    for (const k of allowed) {
      if (k in body) data[k] = body[k] === null ? null : body[k];
    }
    const sub = await db.subcontractor.update({ where: { id }, data });
    return NextResponse.json({ ok: true, subcontractor: sub });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.subcontractorPayment.deleteMany({ where: { subcontractorId: id } });
    await db.subcontractor.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
