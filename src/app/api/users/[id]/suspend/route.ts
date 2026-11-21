import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {id}/suspend  body { suspend: boolean }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { suspend } = await req.json();
    const existing = await db.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });
    const user = await db.user.update({
      where: { id },
      data: { status: suspend ? "suspended" : "active" },
    });
    return NextResponse.json({ ok: true, user });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
