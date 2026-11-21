import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [projects, users, workers, checks, payments, attendance] = await Promise.all([
    db.project.count(),
    db.user.count(),
    db.crewMember.count(),
    db.checkNote.count(),
    db.clientPayment.count(),
    db.attendance.count(),
  ]);
  const hasDemoData = projects > 0 || workers > 0 || checks > 0 || payments > 0 || attendance > 0;
  return NextResponse.json({
    ok: true,
    hasDemoData,
    counts: { projects, users, workers, checks, payments, attendance },
  });
}
