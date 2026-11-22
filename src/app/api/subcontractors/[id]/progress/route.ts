import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {id}/progress body { progress: number, status?: string }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { progress, status } = await req.json();
    const p = Math.max(0, Math.min(100, Number(progress)));
    const data: Record<string, unknown> = { progress: p };
    if (status) data.status = status;
    if (p === 100 && !status) data.status = "completed";
    const sub = await db.subcontractor.update({ where: { id }, data });
    return NextResponse.json({ ok: true, subcontractor: sub });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
