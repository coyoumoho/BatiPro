import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {id}/trial  body { days: number }
// Adds days to trialEndsAt (and expiresAt). If none exists, starts from now.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { days } = await req.json();
    const n = Number(days);
    if (!Number.isFinite(n) || n <= 0) {
      return NextResponse.json({ ok: false, error: "invalid-days" }, { status: 400 });
    }
    const existing = await db.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

    const base = existing.trialEndsAt && existing.trialEndsAt.getTime() > Date.now()
      ? existing.trialEndsAt
      : new Date();
    const newDate = new Date(base.getTime() + n * 24 * 60 * 60 * 1000);

    const user = await db.user.update({
      where: { id },
      data: {
        trialEndsAt: newDate,
        expiresAt: newDate,
        licenseTier: "trial",
        status: "active",
      },
    });
    return NextResponse.json({ ok: true, user });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
