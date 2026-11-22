import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await db.project.findUnique({ where: { id } });
  if (!project) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

  const [payments, materials, finances, workers, attendance, advances, checks, equipmentLogs, subcontractorPayments, subcontractors, equipment] = await Promise.all([
    db.clientPayment.findMany({ where: { projectId: id }, orderBy: { date: "desc" } }),
    db.materialPurchase.findMany({ where: { projectId: id }, orderBy: { date: "desc" }, take: 50 }),
    db.financialRecord.findMany({ where: { projectId: id }, orderBy: { date: "desc" } }),
    db.crewMember.findMany({ where: { projectId: id, status: "active" } }),
    db.attendance.findMany({ where: { projectId: id } }),
    db.workerAdvance.findMany({ where: { projectId: id }, orderBy: { date: "desc" } }),
    db.checkNote.findMany({ where: { projectId: id }, orderBy: { dueDate: "asc" } }),
    db.equipmentLog.findMany({ where: { projectId: id } }),
    db.subcontractorPayment.findMany({ where: { projectId: id } }),
    db.subcontractor.findMany({ where: { projectId: id } }),
    db.equipment.findMany({ where: { projectId: id } }),
  ]);

  // Compute labor cost from attendance
  const workerMap = new Map(workers.map((w) => [w.id, w]));
  let laborCost = 0;
  for (const a of attendance) {
    const w = workerMap.get(a.workerId);
    if (!w) continue;
    if (a.status === "present") laborCost += w.dailyRate;
    else if (a.status === "half_day") laborCost += w.dailyRate * 0.5;
    else if (a.status === "overtime") laborCost += w.dailyRate + a.overtimeHours * (w.dailyRate / 8);
  }
  // Monthly workers: add proportional monthly salary for elapsed months
  for (const w of workers) {
    if (w.payType === "monthly" && w.monthlySalary > 0) {
      const monthsElapsed = Math.max(1, Math.ceil((Date.now() - project.startDate.getTime()) / (30 * 24 * 60 * 60 * 1000)));
      laborCost += w.monthlySalary * monthsElapsed;
    }
  }

  const inflows = payments.reduce((s, p) => s + p.amount, 0);
  const materialsCost = materials.reduce((s, m) => s + m.totalCost, 0);
  const miscExpenses = finances.filter((f) => f.type === "expense").reduce((s, f) => s + f.amount, 0);
  // Phase 4: equipment rental/maintenance/repair/fuel logs feed into outflows
  const equipmentCost = equipmentLogs.reduce((s, e) => s + e.amount, 0);
  // Phase 4: subcontractor payments (advances + milestones) feed into outflows
  const subcontractorCost = subcontractorPayments.reduce((s, sp) => s + sp.amount, 0);
  const totalAdvances = advances.reduce((s, a) => s + a.amount, 0);
  const totalOutflows = materialsCost + laborCost + miscExpenses + equipmentCost + subcontractorCost;
  const netProfit = inflows - totalOutflows;
  const remainingBalance = Math.max(0, project.contractValue - inflows);
  const profitMargin = project.contractValue > 0 ? Math.round((netProfit / project.contractValue) * 100) : 0;
  const budgetUtilization = project.budget > 0 ? Math.round((totalOutflows / project.budget) * 100) : 0;
  const budgetOver = totalOutflows > project.budget;

  return NextResponse.json({
    ok: true,
    project,
    workers,
    payments,
    materials,
    finances,
    advances,
    checks,
    subcontractors,
    equipment,
    summary: {
      inflows,
      materialsCost,
      laborCost,
      miscExpenses,
      equipmentCost,
      subcontractorCost,
      totalAdvances,
      totalOutflows,
      netProfit,
      remainingBalance,
      profitMargin,
      budgetUtilization,
      budgetOver,
      contractValue: project.contractValue,
      budget: project.budget,
    },
  });
}

// PATCH /api/projects/[id] — update project fields
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const allowed = ["name", "client", "clientPhone", "clientEmail", "location", "status", "budget", "contractValue", "progress", "endDate", "manager", "crewSize", "description"];
    const data: Record<string, unknown> = {};
    for (const k of allowed) {
      if (k in body) data[k] = body[k];
    }
    const project = await db.project.update({ where: { id }, data });
    return NextResponse.json({ ok: true, project });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

// DELETE /api/projects/[id]
// Cascades all child records to prevent orphaned data:
// attendance, worker advances, materials, finances, client payments, checks,
// subcontractors + their payments, equipment logs, site tasks.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const existing = await db.project.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

    // Delete children first (order matters for referential integrity)
    await db.attendance.deleteMany({ where: { projectId: id } });
    await db.workerAdvance.deleteMany({ where: { projectId: id } });
    await db.materialPurchase.deleteMany({ where: { projectId: id } });
    await db.financialRecord.deleteMany({ where: { projectId: id } });
    await db.clientPayment.deleteMany({ where: { projectId: id } });
    await db.checkNote.deleteMany({ where: { projectId: id } });
    await db.equipmentLog.deleteMany({ where: { projectId: id } });
    await db.siteTask.deleteMany({ where: { projectId: id } });
    // Subcontractors + their payments
    const subs = await db.subcontractor.findMany({ where: { projectId: id }, select: { id: true } });
    if (subs.length > 0) {
      await db.subcontractorPayment.deleteMany({ where: { subcontractorId: { in: subs.map((s) => s.id) } } });
      await db.subcontractor.deleteMany({ where: { projectId: id } });
    }
    // Unlink equipment assigned to this project (don't delete the equipment record itself)
    await db.equipment.updateMany({ where: { projectId: id }, data: { projectId: null } });
    // Unlink generated documents
    await db.generatedDocument.updateMany({ where: { projectId: id }, data: { projectId: null } });
    // Finally delete the project
    await db.project.delete({ where: { id } });

    return NextResponse.json({ ok: true, deleted: id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
