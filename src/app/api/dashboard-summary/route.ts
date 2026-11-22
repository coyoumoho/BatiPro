import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [projects, workers, payments, materials, finances, checks, attendance, equipmentLogs, subcontractorPayments] = await Promise.all([
    db.project.findMany(),
    db.crewMember.count({ where: { status: "active" } }),
    db.clientPayment.findMany(),
    db.materialPurchase.findMany(),
    db.financialRecord.findMany(),
    db.checkNote.findMany(),
    db.attendance.findMany(),
    db.equipmentLog.findMany(),
    db.subcontractorPayment.findMany(),
  ]);

  const activeProjects = projects.filter((p) => p.status === "active").length;
  const totalContractValue = projects.reduce((s, p) => s + p.contractValue, 0);

  // Global inflows = all client payments
  const totalInflows = payments.reduce((s, p) => s + p.amount, 0);

  // Global outflows: materials + misc expenses + equipment logs + subcontractor payments + labor
  const materialsCost = materials.reduce((s, m) => s + m.totalCost, 0);
  const miscExpenses = finances.filter((f) => f.type === "expense").reduce((s, f) => s + f.amount, 0);
  // Phase 4: equipment rental/maintenance/repair/fuel logs
  const equipmentLogCost = equipmentLogs.reduce((s, e) => s + e.amount, 0);
  // Phase 4: subcontractor payments (advances + milestones)
  const subcontractorCost = subcontractorPayments.reduce((s, sp) => s + sp.amount, 0);

  // Labor cost from attendance (need worker daily rates)
  const allWorkers = await db.crewMember.findMany();
  const workerMap = new Map(allWorkers.map((w) => [w.id, w]));
  let laborCost = 0;
  for (const a of attendance) {
    const w = workerMap.get(a.workerId);
    if (!w) continue;
    if (a.status === "present") laborCost += w.dailyRate;
    else if (a.status === "half_day") laborCost += w.dailyRate * 0.5;
    else if (a.status === "overtime") laborCost += w.dailyRate + a.overtimeHours * (w.dailyRate / 8);
  }
  // Monthly workers labor (approx by elapsed months per project)
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const monthlyByProject = new Map<string, number>();
  for (const w of allWorkers) {
    if (w.payType === "monthly" && w.monthlySalary > 0) {
      const p = projectMap.get(w.projectId);
      const months = p ? Math.max(1, Math.ceil((Date.now() - p.startDate.getTime()) / (30 * 24 * 60 * 60 * 1000))) : 1;
      monthlyByProject.set(w.projectId, (monthlyByProject.get(w.projectId) || 0) + w.monthlySalary * months);
    }
  }
  for (const v of monthlyByProject.values()) laborCost += v;

  const totalOutflows = materialsCost + laborCost + miscExpenses + equipmentLogCost + subcontractorCost;
  const netProfit = totalInflows - totalOutflows;
  const profitMargin = totalContractValue > 0 ? Math.round((netProfit / totalContractValue) * 100) : 0;

  // Checks due in next 30 days (and overdue)
  const now = new Date();
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const dueChecks = checks
    .filter((c) => c.status === "pending" && new Date(c.dueDate) <= in30)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 8);
  const overdueCount = checks.filter((c) => c.status === "pending" && new Date(c.dueDate) < now).length;

  // Top projects by net profit
  const projectNetProfit = await Promise.all(
    projects.slice(0, 6).map(async (p) => {
      const [pays, mats, fins, atts, eqLogs, subPays] = await Promise.all([
        db.clientPayment.aggregate({ where: { projectId: p.id }, _sum: { amount: true } }),
        db.materialPurchase.aggregate({ where: { projectId: p.id }, _sum: { totalCost: true } }),
        db.financialRecord.aggregate({ where: { projectId: p.id, type: "expense" }, _sum: { amount: true } }),
        db.attendance.findMany({ where: { projectId: p.id } }),
        db.equipmentLog.aggregate({ where: { projectId: p.id }, _sum: { amount: true } }),
        db.subcontractorPayment.aggregate({ where: { projectId: p.id }, _sum: { amount: true } }),
      ]);
      const inflow = pays._sum.amount || 0;
      const mat = mats._sum.totalCost || 0;
      const misc = fins._sum.amount || 0;
      const eqCost = eqLogs._sum.amount || 0;
      const subCost = subPays._sum.amount || 0;
      let lab = 0;
      const pWorkers = allWorkers.filter((w) => w.projectId === p.id);
      const pwMap = new Map(pWorkers.map((w) => [w.id, w]));
      for (const a of atts) {
        const w = pwMap.get(a.workerId);
        if (!w) continue;
        if (a.status === "present") lab += w.dailyRate;
        else if (a.status === "half_day") lab += w.dailyRate * 0.5;
        else if (a.status === "overtime") lab += w.dailyRate + a.overtimeHours * (w.dailyRate / 8);
      }
      for (const w of pWorkers) {
        if (w.payType === "monthly" && w.monthlySalary > 0) {
          const months = Math.max(1, Math.ceil((Date.now() - p.startDate.getTime()) / (30 * 24 * 60 * 60 * 1000)));
          lab += w.monthlySalary * months;
        }
      }
      const outflow = mat + misc + eqCost + subCost + lab;
      return {
        id: p.id,
        name: p.name,
        client: p.client,
        status: p.status,
        inflow,
        outflow,
        netProfit: inflow - outflow,
        progress: p.progress,
      };
    })
  );
  projectNetProfit.sort((a, b) => b.netProfit - a.netProfit);

  return NextResponse.json({
    ok: true,
    stats: {
      activeProjects,
      totalWorkers: workers,
      totalContractValue,
      totalInflows,
      totalOutflows,
      netProfit,
      profitMargin,
      upcomingChecks: dueChecks.length,
      overdueChecks: overdueCount,
      projectsInProgress: activeProjects,
    },
    dueChecks,
    topProjects: projectNetProfit.slice(0, 5),
  });
}
