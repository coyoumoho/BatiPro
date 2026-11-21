import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // Delete all construction demo data, keep the admin account intact.
    await db.workerAdvance.deleteMany();
    await db.attendance.deleteMany();
    await db.checkNote.deleteMany();
    await db.clientPayment.deleteMany();
    await db.materialPurchase.deleteMany();
    await db.financialRecord.deleteMany();
    await db.crewMember.deleteMany();
    await db.project.deleteMany();
    // remove non-admin users
    await db.user.deleteMany({ where: { role: "user" } });
    await db.syncQueue.deleteMany();

    const counts = {
      users: await db.user.count(),
      projects: await db.project.count(),
      workers: await db.crewMember.count(),
    };

    return NextResponse.json({ ok: true, counts });
  } catch (e) {
    console.error("clear error", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
