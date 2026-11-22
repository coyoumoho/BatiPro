import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/auth/me?token=xxx
// Validates a session token and returns the current user with fresh status.
// Used by the session-sync hook to propagate admin actions (suspend/activate)
// to cached local profiles.
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");
    if (!token) return NextResponse.json({ ok: false, error: "no-token" }, { status: 400 });

    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    const id = parts[0];
    const role = parts[1];
    if (!id) return NextResponse.json({ ok: false, error: "invalid-token" }, { status: 401 });

    const user = await db.user.findUnique({ where: { id } });
    if (!user) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

    // Role consistency check
    if (user.role !== role) {
      return NextResponse.json({ ok: false, error: "role-mismatch" }, { status: 403 });
    }

    // Suspended users cannot continue their session — this response triggers
    // the client to sign out immediately.
    if (user.status === "suspended") {
      return NextResponse.json({ ok: false, error: "suspended" }, { status: 403 });
    }

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        teamRole: user.teamRole || "owner",
        status: user.status,
        licenseTier: user.licenseTier,
        company: user.company,
        token, // keep the same token
        lastValidated: Date.now(),
      },
      isAdmin: user.role === "admin",
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
