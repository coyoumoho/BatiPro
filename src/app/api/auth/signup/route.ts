import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Standard user sign-up. Creates a new trial user account with a hashed password.
export async function POST(req: NextRequest) {
  try {
    const { name, email, password, company } = await req.json();
    if (!name || !email || !password) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ ok: false, error: "weak-password" }, { status: 400 });
    }
    const normEmail = String(email).trim().toLowerCase();
    const existing = await db.user.findFirst({ where: { email: normEmail } });
    if (existing) {
      return NextResponse.json({ ok: false, error: "exists" }, { status: 409 });
    }

    const crypto = await import("crypto");
    const hash = crypto.createHash("sha256").update(String(password)).digest("hex");

    const trialEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const user = await db.user.create({
      data: {
        email: normEmail,
        name: String(name).trim(),
        company: company || null,
        role: "user",
        status: "active",
        licenseTier: "trial",
        trialEndsAt: trialEnd,
        expiresAt: trialEnd,
        avatar: `pw:${hash}`,
      },
    });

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
