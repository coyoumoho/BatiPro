import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const direction = searchParams.get("direction");
  const status = searchParams.get("status");
  const where: Record<string, unknown> = {};
  if (direction) where.direction = direction;
  if (status) where.status = status;
  const checks = await db.checkNote.findMany({
    where,
    orderBy: { dueDate: "asc" },
  });
  return NextResponse.json({ ok: true, checks });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      direction, projectId, counterparty, amount, bank, checkNumber,
      issueDate, dueDate, status, note,
    } = body;
    if (!direction || !counterparty || !amount || !dueDate) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const check = await db.checkNote.create({
      data: {
        direction,
        projectId: projectId || null,
        counterparty,
        amount: Number(amount),
        bank: bank || null,
        checkNumber: checkNumber || null,
        issueDate: issueDate ? new Date(issueDate) : new Date(),
        dueDate: new Date(dueDate),
        status: status || "pending",
        note: note || null,
      },
    });
    return NextResponse.json({ ok: true, check });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
