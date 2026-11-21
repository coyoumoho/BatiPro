import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?projectId=...&from=YYYY-MM-DD&to=YYYY-MM-DD
// Returns payroll rows: worker, trade, daysWorked, overtimeHours, earned, advances, balanceDue
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const fromDate = from ? new Date(from) : defaultFrom;
  const toDate = to ? new Date(to) : defaultTo;

  const workerWhere = projectId ? { projectId, status: "active" } : { status: "active" };
  const workers = await db.crewMember.findMany({ where: workerWhere, orderBy: { name: "asc" } });

  const attWhere: Record<string, unknown> = {
    date: { gte: fromDate, lte: toDate },
  };
  if (projectId) attWhere.projectId = projectId;
  const attendance = await db.attendance.findMany({ where: attWhere });

  const advWhere: Record<string, unknown> = {
    date: { gte: fromDate, lte: toDate },
  };
  if (projectId) advWhere.projectId = projectId;
  const advances = await db.workerAdvance.findMany({ where: advWhere });

  // Group attendance & advances by workerId
  const attByWorker = new Map<string, typeof attendance>();
  for (const a of attendance) {
    if (!attByWorker.has(a.workerId)) attByWorker.set(a.workerId, []);
    attByWorker.get(a.workerId)!.push(a);
  }
  const advByWorker = new Map<string, number>();
  for (const adv of advances) {
    advByWorker.set(adv.workerId, (advByWorker.get(adv.workerId) || 0) + adv.amount);
  }

  const workerMap = new Map(workers.map((w) => [w.id, w]));
  const rows = workers.map((w) => {
    const att = attByWorker.get(w.id) || [];
    let daysWorked = 0;
    let overtimeHours = 0;
    let earned = 0;
    for (const a of att) {
      if (a.status === "present") { daysWorked += 1; earned += w.dailyRate; }
      else if (a.status === "half_day") { daysWorked += 0.5; earned += w.dailyRate * 0.5; }
      else if (a.status === "overtime") { daysWorked += 1; overtimeHours += a.overtimeHours; earned += w.dailyRate + a.overtimeHours * (w.dailyRate / 8); }
    }
    // Monthly workers: earned = monthlySalary if they have any attendance in period
    if (w.payType === "monthly" && w.monthlySalary > 0 && att.length > 0) {
      const monthsInPeriod = Math.max(1, Math.round((toDate.getTime() - fromDate.getTime()) / (30 * 24 * 60 * 60 * 1000)));
      earned = w.monthlySalary * monthsInPeriod;
    }
    const advTotal = advByWorker.get(w.id) || 0;
    const balanceDue = earned - advTotal;
    return {
      workerId: w.id,
      name: w.name,
      trade: w.trade || w.role,
      payType: w.payType,
      dailyRate: w.dailyRate,
      monthlySalary: w.monthlySalary,
      phone: w.phone,
      daysWorked,
      overtimeHours,
      earned,
      advances: advTotal,
      balanceDue,
    };
  });

  const totals = {
    earned: rows.reduce((s, r) => s + r.earned, 0),
    advances: rows.reduce((s, r) => s + r.advances, 0),
    balanceDue: rows.reduce((s, r) => s + r.balanceDue, 0),
    workers: rows.length,
  };

  // Also return upcoming check alerts (next 30 days) for the dashboard banner
  const checkWhere: Record<string, unknown> = { status: "pending" };
  const upcomingChecks = await db.checkNote.findMany({
    where: checkWhere,
    orderBy: { dueDate: "asc" },
    take: 8,
  });

  return NextResponse.json({
    ok: true,
    rows,
    totals,
    period: { from: fromDate, to: toDate },
    upcomingChecks,
  });
}
