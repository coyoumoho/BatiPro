import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/support/request
// Stores a support/customization request. Offline-first: returns OK even on failure
// because the client also handles the optimistic case.
export async function POST(req: NextRequest) {
  try {
    const { name, email, message, lang } = await req.json();
    if (!name || !message) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    // Store as an AppSetting so it persists and can be reviewed later.
    await db.appSetting.create({
      data: {
        key: `support-${Date.now()}`,
        value: JSON.stringify({ name, email, message, lang, createdAt: new Date().toISOString() }),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
