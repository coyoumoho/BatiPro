import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Hardcoded Super Admin credentials — unconditional full-access permissions.
const SUPER_ADMIN_EMAIL = "Touilebabdelmounim74@gmail.com";
const SUPER_ADMIN_PASSWORD = "Shwikik74!";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const normEmail = String(email).trim();

    // Strictly validate against the hardcoded Super Admin credentials.
    if (normEmail.toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase() || password !== SUPER_ADMIN_PASSWORD) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 401 });
    }

    // Ensure the Super Admin account exists in the database (idempotent upsert).
    const admin = await db.user.upsert({
      where: { email: SUPER_ADMIN_EMAIL },
      update: { role: "admin", status: "active", licenseTier: "lifetime", name: "Super Administrateur" },
      create: {
        email: SUPER_ADMIN_EMAIL,
        name: "Super Administrateur",
        role: "admin",
        status: "active",
        licenseTier: "lifetime",
        company: "BatiPro HQ",
        phone: "+212 661 000 001",
      },
    });

    // Issue a session token (signed-ish base64 payload).
    const token = Buffer.from(`${admin.id}:${admin.role}:${Date.now()}`).toString("base64");

    return NextResponse.json({
      ok: true,
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        teamRole: admin.teamRole || "owner",
        status: admin.status,
        licenseTier: admin.licenseTier,
        token,
        lastValidated: Date.now(),
      },
      isAdmin: true,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
