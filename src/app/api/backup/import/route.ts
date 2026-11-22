import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/backup/import
// body: full backup JSON object
// Wipes existing non-user data and restores from backup.
export async function POST(req: NextRequest) {
  try {
    const backup = await req.json();
    if (!backup || !backup.data || (backup.version !== 3 && backup.version !== 4)) {
      return NextResponse.json({ ok: false, error: "invalid-format" }, { status: 400 });
    }
    const d = backup.data;

    // Clear existing (transaction-safe order: children first)
    await db.siteTask.deleteMany();
    await db.equipmentLog.deleteMany();
    await db.equipment.deleteMany();
    await db.subcontractorPayment.deleteMany();
    await db.subcontractor.deleteMany();
    await db.attendance.deleteMany();
    await db.workerAdvance.deleteMany();
    await db.clientPayment.deleteMany();
    await db.checkNote.deleteMany();
    await db.materialPurchase.deleteMany();
    await db.financialRecord.deleteMany();
    await db.supplierPriceHistory.deleteMany();
    await db.generatedDocument.deleteMany();
    await db.crewMember.deleteMany();
    await db.project.deleteMany();

    // Restore (parents first)
    if (d.projects?.length) await db.project.createMany({ data: d.projects });
    if (d.crewMembers?.length) await db.crewMember.createMany({ data: d.crewMembers });
    if (d.clientPayments?.length) await db.clientPayment.createMany({ data: d.clientPayments });
    if (d.checkNotes?.length) await db.checkNote.createMany({ data: d.checkNotes });
    if (d.materialPurchases?.length) await db.materialPurchase.createMany({ data: d.materialPurchases });
    if (d.financialRecords?.length) await db.financialRecord.createMany({ data: d.financialRecords });
    if (d.supplierPriceHistory?.length) await db.supplierPriceHistory.createMany({ data: d.supplierPriceHistory });
    if (d.generatedDocument?.length) await db.generatedDocument.createMany({ data: d.generatedDocument });
    if (d.subcontractors?.length) await db.subcontractor.createMany({ data: d.subcontractors });
    if (d.subcontractorPayments?.length) await db.subcontractorPayment.createMany({ data: d.subcontractorPayments });
    if (d.equipment?.length) await db.equipment.createMany({ data: d.equipment });
    if (d.equipmentLogs?.length) await db.equipmentLog.createMany({ data: d.equipmentLogs });
    if (d.siteTasks?.length) await db.siteTask.createMany({ data: d.siteTasks });
    if (d.attendances?.length) await db.attendance.createMany({ data: d.attendances });
    if (d.workerAdvances?.length) await db.workerAdvance.createMany({ data: d.workerAdvances });

    return NextResponse.json({ ok: true, counts: backup.counts });
  } catch (e) {
    console.error("import error", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
