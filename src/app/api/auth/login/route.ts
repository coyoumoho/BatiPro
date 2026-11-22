import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Standard user login. Validates email + password against stored users.
// Detects Super Admin credentials and returns "use-admin-portal" so the client
// can automatically retry via /api/admin/login.
const SUPER_ADMIN_EMAIL = "Touilebabdelmounim74@gmail.com";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const normEmail = String(email).trim().toLowerCase();

    // Early detection: if the email matches the hardcoded Super Admin email,
    // redirect to the admin login flow — even before the account exists in the DB.
    if (normEmail === SUPER_ADMIN_EMAIL.toLowerCase()) {
      return NextResponse.json({ ok: false, error: "use-admin-portal" }, { status: 403 });
    }

    const user = await db.user.findFirst({ where: { email: normEmail } });
    if (!user) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 401 });
    }
    // Reject suspended users
    if (user.status === "suspended") {
      return NextResponse.json({ ok: false, error: "suspended" }, { status: 403 });
    }
    // Reject admins from the standard login — they must use the Admin portal.
    if (user.role === "admin") {
      return NextResponse.json({ ok: false, error: "use-admin-portal" }, { status: 403 });
    }

    // Password check: compare sha256 hash stored in avatar field (repurposed for demo)
    // If no password hash stored, reject (user must sign up first).
    const crypto = await import("crypto");
    const hash = crypto.createHash("sha256").update(String(password)).digest("hex");
    if (user.avatar !== `pw:${hash}`) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 401 });
    }

    const token = Buffer.from(`${user.id}:${user.role}:${Date.now()}`).toString("base64");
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
        token,
        lastValidated: Date.now(),
      },
      isAdmin: false,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
