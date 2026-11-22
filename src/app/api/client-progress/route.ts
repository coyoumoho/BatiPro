import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/client-progress?projectId=xxx
// Returns a client-ready progress summary — NO profit margins, NO worker wages.
// Includes: project info, overall progress, milestone completion, tasks, schedule status.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ ok: false, error: "no-project" }, { status: 400 });
  }

  const project = await db.project.findUnique({ where: { id: projectId } });
  if (!project) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

  const [tasks, subcontractors, payments, materials] = await Promise.all([
    db.siteTask.findMany({ where: { projectId } }),
    db.subcontractor.findMany({ where: { projectId } }),
    db.clientPayment.findMany({ where: { projectId }, orderBy: { date: "desc" } }),
    db.materialPurchase.findMany({ where: { projectId }, orderBy: { date: "desc" }, take: 10 }),
  ]);

  // Tasks summary (client-safe)
  const tasksCompleted = tasks.filter((t) => t.status === "completed").length;
  const tasksPending = tasks.filter((t) => t.status !== "completed").length;
  const taskCompletionRate = tasks.length > 0 ? Math.round((tasksCompleted / tasks.length) * 100) : 0;

  // Recent completed tasks (milestones)
  const recentCompleted = tasks
    .filter((t) => t.status === "completed")
    .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0))
    .slice(0, 5)
    .map((t) => ({ title: t.title, category: t.category, completedAt: t.completedAt }));

  // Upcoming tasks
  const upcoming = tasks
    .filter((t) => t.status !== "completed")
    .sort((a, b) => (a.dueDate?.getTime() ?? Infinity) - (b.dueDate?.getTime() ?? Infinity))
    .slice(0, 5)
    .map((t) => ({ title: t.title, priority: t.priority, dueDate: t.dueDate }));

  // Subcontractor milestones (progress only — no financials)
  const milestones = subcontractors.map((s) => ({
    name: s.name,
    specialty: s.specialty,
    progress: s.progress,
    status: s.status,
  }));

  // Schedule status: compare project end date vs progress
  let scheduleStatus = "on_track";
  if (project.endDate) {
    const now = new Date();
    const totalDays = Math.max(1, Math.ceil((project.endDate.getTime() - project.startDate.getTime()) / (1000 * 60 * 60 * 24)));
    const elapsedDays = Math.max(0, Math.ceil((now.getTime() - project.startDate.getTime()) / (1000 * 60 * 60 * 24)));
    const expectedProgress = Math.min(100, Math.round((elapsedDays / totalDays) * 100));
    if (project.progress < expectedProgress - 15) scheduleStatus = "delayed";
    else if (project.progress < expectedProgress - 5) scheduleStatus = "slight_delay";
  }

  // Overall progress = weighted: project progress (60%) + task completion (40%)
  const overallProgress = Math.round(project.progress * 0.6 + taskCompletionRate * 0.4);

  // Recent materials delivered (client-safe — no prices)
  const recentMaterials = materials.slice(0, 5).map((m) => ({
    item: m.item,
    quantity: m.quantity,
    unit: m.unit,
    supplier: m.supplier,
    date: m.date,
  }));

  return NextResponse.json({
    ok: true,
    project: {
      name: project.name,
      client: project.client,
      location: project.location,
      startDate: project.startDate,
      endDate: project.endDate,
    },
    summary: {
      overallProgress,
      taskCompletionRate,
      tasksCompleted,
      tasksPending,
      scheduleStatus,
      // NOTE: NO budget, NO profit, NO wages exposed to client
    },
    milestones,
    recentCompleted,
    upcoming,
    recentMaterials,
    // Client payments received — NO amounts, just count + dates for transparency
    paymentsReceived: payments.length,
    lastPaymentDate: payments[0]?.date ?? null,
  });
}
