import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workerId = searchParams.get("workerId");
  const projectId = searchParams.get("projectId");
  const where: Record<string, unknown> = {};
  if (workerId) where.workerId = workerId;
  if (projectId) where.projectId = projectId;
  const advances = await db.workerAdvance.findMany({
    where,
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ ok: true, advances });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { workerId, projectId, amount, date, note } = body;
    if (!workerId || !amount || !date) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const advance = await db.workerAdvance.create({
      data: {
        workerId,
        projectId: projectId || null,
        amount: Number(amount),
        date: new Date(date),
        note: note || null,
      },
    });
    return NextResponse.json({ ok: true, advance });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
