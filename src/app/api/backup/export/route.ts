import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/backup/export
// Returns a full JSON backup of all user data (excludes admin User accounts for security).
export async function GET() {
  const [
    projects, clientPayments, checkNotes, crewMembers, attendances,
    workerAdvances, materialPurchases, financialRecords, supplierPriceHistory, documents,
    subcontractors, subcontractorPayments, equipment, equipmentLogs, siteTasks,
  ] = await Promise.all([
    db.project.findMany(),
    db.clientPayment.findMany(),
    db.checkNote.findMany(),
    db.crewMember.findMany(),
    db.attendance.findMany(),
    db.workerAdvance.findMany(),
    db.materialPurchase.findMany(),
    db.financialRecord.findMany(),
    db.supplierPriceHistory.findMany(),
    db.generatedDocument.findMany(),
    db.subcontractor.findMany(),
    db.subcontractorPayment.findMany(),
    db.equipment.findMany(),
    db.equipmentLog.findMany(),
    db.siteTask.findMany(),
  ]);

  const backup = {
    version: 4,
    exportedAt: new Date().toISOString(),
    counts: {
      projects: projects.length,
      clientPayments: clientPayments.length,
      checkNotes: checkNotes.length,
      crewMembers: crewMembers.length,
      attendances: attendances.length,
      workerAdvances: workerAdvances.length,
      materialPurchases: materialPurchases.length,
      financialRecords: financialRecords.length,
      supplierPriceHistory: supplierPriceHistory.length,
      documents: documents.length,
      subcontractors: subcontractors.length,
      subcontractorPayments: subcontractorPayments.length,
      equipment: equipment.length,
      equipmentLogs: equipmentLogs.length,
      siteTasks: siteTasks.length,
    },
    data: {
      projects, clientPayments, checkNotes, crewMembers, attendances,
      workerAdvances, materialPurchases, financialRecords, supplierPriceHistory, documents,
      subcontractors, subcontractorPayments, equipment, equipmentLogs, siteTasks,
    },
  };

  return NextResponse.json(backup);
}
