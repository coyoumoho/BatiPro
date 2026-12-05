import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import crypto from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Hardcoded Super Admin identity — unconditional full-access permissions.
const SUPER_ADMIN_EMAIL = "touilebabdelmounim74@gmail.com";
// Default passcode — serves as the functional initial key.
// The admin can (and should) change it via the Security & Credentials panel.
const DEFAULT_ADMIN_PASSCODE = "12345";
const PASSCODE_SETTING_KEY = "admin-passcode";

/** Hash a passcode with sha256 for secure storage comparison. */
function hashPasscode(passcode: string): string {
  return crypto.createHash("sha256").update(passcode).digest("hex");
}

/** Read the current admin passcode from AppSetting (or fall back to default). */
async function getAdminPasscode(): Promise<string> {
  const setting = await db.appSetting.findFirst({ where: { key: PASSCODE_SETTING_KEY } });
  if (setting) return setting.value; // stored as hash
  return hashPasscode(DEFAULT_ADMIN_PASSCODE);
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const normEmail = String(email).trim().toLowerCase();

    // Strictly validate the admin email.
    if (normEmail !== SUPER_ADMIN_EMAIL) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 401 });
    }

    // Validate passcode against stored or default.
    const storedPasscodeHash = await getAdminPasscode();
    const providedHash = hashPasscode(String(password));
    if (providedHash !== storedPasscodeHash) {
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

    // Issue a session token.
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

// PATCH /api/admin/login — verify current passcode and update to a new one.
export async function PATCH(req: NextRequest) {
  try {
    const { currentPasscode, newPasscode } = await req.json();
    if (!currentPasscode || !newPasscode) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    if (newPasscode.length < 4) {
      return NextResponse.json({ ok: false, error: "weak" }, { status: 400 });
    }

    // Verify the current passcode.
    const storedPasscodeHash = await getAdminPasscode();
    const currentHash = hashPasscode(String(currentPasscode));
    if (currentHash !== storedPasscodeHash) {
      return NextResponse.json({ ok: false, error: "mismatch" }, { status: 403 });
    }

    // Store the new passcode hash (upsert the AppSetting).
    const newHash = hashPasscode(String(newPasscode));
    const existing = await db.appSetting.findFirst({ where: { key: PASSCODE_SETTING_KEY } });
    if (existing) {
      await db.appSetting.update({ where: { id: existing.id }, data: { value: newHash } });
    } else {
      await db.appSetting.create({ data: { key: PASSCODE_SETTING_KEY, value: newHash } });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
