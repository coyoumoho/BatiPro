import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/analytics
// Returns cross-project portfolio analytics: revenue vs expenses, profit margins,
// top cost drivers, upcoming check maturities, and overdue alerts.
export async function GET() {
  const [projects, payments, materials, finances, checks, attendance, equipmentLogs, subcontractorPayments, workers, tasks] = await Promise.all([
    db.project.findMany(),
    db.clientPayment.findMany(),
    db.materialPurchase.findMany(),
    db.financialRecord.findMany(),
    db.checkNote.findMany(),
    db.attendance.findMany(),
    db.equipmentLog.findMany(),
    db.subcontractorPayment.findMany(),
    db.crewMember.findMany(),
    db.siteTask.findMany(),
  ]);

  const totalRevenue = payments.reduce((s, p) => s + p.amount, 0);
  const materialsCost = materials.reduce((s, m) => s + m.totalCost, 0);
  const miscExpenses = finances.filter((f) => f.type === "expense").reduce((s, f) => s + f.amount, 0);
  const equipmentCost = equipmentLogs.reduce((s, e) => s + e.amount, 0);
  const subcontractorCost = subcontractorPayments.reduce((s, sp) => s + sp.amount, 0);

  // Labor from attendance
  const workerMap = new Map(workers.map((w) => [w.id, w]));
  let laborCost = 0;
  for (const a of attendance) {
    const w = workerMap.get(a.workerId);
    if (!w) continue;
    if (a.status === "present") laborCost += w.dailyRate;
    else if (a.status === "half_day") laborCost += w.dailyRate * 0.5;
    else if (a.status === "overtime") laborCost += w.dailyRate + a.overtimeHours * (w.dailyRate / 8);
  }
  // Monthly workers
  for (const w of workers) {
    if (w.payType === "monthly" && w.monthlySalary > 0) {
      const p = projects.find((pr) => pr.id === w.projectId);
      const months = p ? Math.max(1, Math.ceil((Date.now() - p.startDate.getTime()) / (30 * 24 * 60 * 60 * 1000))) : 1;
      laborCost += w.monthlySalary * months;
    }
  }

  const totalExpenses = materialsCost + laborCost + miscExpenses + equipmentCost + subcontractorCost;
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  // Per-project breakdown
  const projectBreakdown = projects.map((p) => {
    const pPays = payments.filter((py) => py.projectId === p.id).reduce((s, x) => s + x.amount, 0);
    const pMats = materials.filter((m) => m.projectId === p.id).reduce((s, m) => s + m.totalCost, 0);
    const pMisc = finances.filter((f) => f.projectId === p.id && f.type === "expense").reduce((s, f) => s + f.amount, 0);
    const pEquip = equipmentLogs.filter((e) => e.projectId === p.id).reduce((s, e) => s + e.amount, 0);
    const pSub = subcontractorPayments.filter((sp) => sp.projectId === p.id).reduce((s, sp) => s + sp.amount, 0);
    const pWorkers = workers.filter((w) => w.projectId === p.id);
    let pLabor = 0;
    for (const w of pWorkers) {
      if (w.payType === "monthly" && w.monthlySalary > 0) {
        const months = Math.max(1, Math.ceil((Date.now() - p.startDate.getTime()) / (30 * 24 * 60 * 60 * 1000)));
        pLabor += w.monthlySalary * months;
      }
    }
    for (const a of attendance.filter((at) => at.projectId === p.id)) {
      const w = workerMap.get(a.workerId);
      if (!w) continue;
      if (a.status === "present") pLabor += w.dailyRate;
      else if (a.status === "half_day") pLabor += w.dailyRate * 0.5;
      else if (a.status === "overtime") pLabor += w.dailyRate + a.overtimeHours * (w.dailyRate / 8);
    }
    const pExpenses = pMats + pLabor + pMisc + pEquip + pSub;
    const pNet = pPays - pExpenses;
    return {
      id: p.id, name: p.name, client: p.client, status: p.status,
      revenue: pPays, expenses: pExpenses, netProfit: pNet,
      profitMargin: pPays > 0 ? Math.round((pNet / pPays) * 100) : 0,
      progress: p.progress,
      costBreakdown: { materials: pMats, labor: pLabor, equipment: pEquip, subcontractors: pSub, misc: pMisc },
    };
  });

  // Upcoming check maturities (next 30 days, pending)
  const now = new Date();
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const upcomingMaturities = checks
    .filter((c) => c.status === "pending" && new Date(c.dueDate) >= now && new Date(c.dueDate) <= in30)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 10);

  // Overdue alerts
  const overdueChecks = checks.filter((c) => c.status === "pending" && new Date(c.dueDate) < now);
  const overdueTasks = tasks.filter((t) => t.status !== "completed" && t.dueDate && new Date(t.dueDate) < now);

  // Cost driver breakdown
  const costDrivers = [
    { label: "labor", value: laborCost, color: "#0F2742" },
    { label: "materials", value: materialsCost, color: "#FA6E1D" },
    { label: "subcontractors", value: subcontractorCost, color: "#10b46b" },
    { label: "equipment", value: equipmentCost, color: "#f94144" },
    { label: "misc", value: miscExpenses, color: "#94a3b8" },
  ].sort((a, b) => b.value - a.value);

  // Portfolio health score: based on profit margin and overdue ratio
  const overdueRatio = checks.length > 0 ? overdueChecks.length / checks.length : 0;
  const healthScore = Math.max(0, Math.min(100, profitMargin - Math.round(overdueRatio * 50)));
  const healthStatus = healthScore >= 30 ? "healthy" : healthScore >= 10 ? "warning" : "critical";

  return NextResponse.json({
    ok: true,
    portfolio: {
      totalRevenue,
      totalExpenses,
      netProfit,
      profitMargin,
      activeProjects: projects.filter((p) => p.status === "active").length,
      totalProjects: projects.length,
      healthScore,
      healthStatus,
    },
    costDrivers,
    projectBreakdown: projectBreakdown.sort((a, b) => b.netProfit - a.netProfit),
    upcomingMaturities: upcomingMaturities.map((c) => ({
      id: c.id, direction: c.direction, counterparty: c.counterparty,
      amount: c.amount, dueDate: c.dueDate, status: c.status,
    })),
    overdueAlerts: {
      checks: overdueChecks.length,
      tasks: overdueTasks.length,
      total: overdueChecks.length + overdueTasks.length,
    },
  });
}
