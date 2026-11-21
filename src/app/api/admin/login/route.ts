import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ADMIN_EMAIL = "admin@builddesk.com";
const ADMIN_PASSWORD = "admin123";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const normEmail = String(email).trim().toLowerCase();
    if (normEmail === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      // ensure an admin account exists
      let admin = await db.user.findFirst({ where: { email: ADMIN_EMAIL } });
      if (!admin) {
        admin = await db.user.create({
          data: {
            email: ADMIN_EMAIL,
            name: "Site Administrator",
            role: "admin",
            status: "active",
            licenseTier: "lifetime",
            company: "BuildDesk HQ",
            phone: "+1 (555) 010-0001",
          },
        });
      }
      return NextResponse.json({
        ok: true,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
        token: Buffer.from(`${admin.id}:${Date.now()}`).toString("base64"),
      });
    }
    // Also allow any existing user flagged as admin
    const existing = await db.user.findFirst({ where: { email: normEmail, role: "admin" } });
    if (existing && password === ADMIN_PASSWORD) {
      return NextResponse.json({
        ok: true,
        admin: { id: existing.id, email: existing.email, name: existing.name, role: existing.role },
        token: Buffer.from(`${existing.id}:${Date.now()}`).toString("base64"),
      });
    }
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 401 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
