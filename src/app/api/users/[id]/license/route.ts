import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {id}/license  body { tier: "trial" | "monthly" | "annual" | "lifetime" }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { tier } = await req.json();
    const valid = ["trial", "monthly", "annual", "lifetime"];
    if (!valid.includes(tier)) {
      return NextResponse.json({ ok: false, error: "invalid-tier" }, { status: 400 });
    }
    const existing = await db.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

    const now = new Date();
    let trialEndsAt: Date | null = null;
    let expiresAt: Date | null = null;
    if (tier === "trial") {
      const base = existing.trialEndsAt && existing.trialEndsAt.getTime() > now.getTime() ? existing.trialEndsAt : now;
      trialEndsAt = new Date(base.getTime() + 14 * 24 * 60 * 60 * 1000);
      expiresAt = trialEndsAt;
    } else if (tier === "monthly") {
      expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    } else if (tier === "annual") {
      expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    }
    // lifetime: both null

    const user = await db.user.update({
      where: { id },
      data: {
        licenseTier: tier,
        trialEndsAt,
        expiresAt,
        status: existing.status === "suspended" ? "active" : existing.status,
      },
    });
    return NextResponse.json({ ok: true, user });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
