import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const role = searchParams.get("role") || "";
  const status = searchParams.get("status") || "";
  const license = searchParams.get("license") || "";

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { company: { contains: search } },
    ];
  }
  if (role) where.role = role;
  if (status) where.status = status;
  if (license) where.licenseTier = license;

  const users = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ ok: true, users });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name, company, phone, licenseTier, role } = body;
    if (!email || !name) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const existing = await db.user.findFirst({ where: { email } });
    if (existing) {
      return NextResponse.json({ ok: false, error: "exists" }, { status: 409 });
    }
    const tier = licenseTier || "trial";
    const trialEndsAt = tier === "trial" ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) : null;
    const expiresAt = tier === "trial" ? trialEndsAt : tier === "monthly" ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : tier === "annual" ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) : null;
    const user = await db.user.create({
      data: {
        email,
        name,
        company: company || null,
        phone: phone || null,
        role: role || "user",
        licenseTier: tier,
        trialEndsAt,
        expiresAt,
      },
    });
    return NextResponse.json({ ok: true, user });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
