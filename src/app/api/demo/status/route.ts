import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [projects, users, crew, materials, finances] = await Promise.all([
    db.project.count(),
    db.user.count(),
    db.crewMember.count(),
    db.materialPurchase.count(),
    db.financialRecord.count(),
  ]);
  const hasDemoData = projects > 0 || crew > 0 || materials > 0 || finances > 0;
  return NextResponse.json({ ok: true, hasDemoData, counts: { projects, users, crew, materials, finances } });
}
