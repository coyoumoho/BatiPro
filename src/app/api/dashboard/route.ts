import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [projects, crew, materials, finances] = await Promise.all([
    db.project.findMany(),
    db.crewMember.findMany(),
    db.materialPurchase.findMany(),
    db.financialRecord.findMany(),
  ]);

  const activeProjects = projects.filter((p) => p.status === "active").length;
  const totalCrew = crew.length;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const materialSpend = materials
    .filter((m) => new Date(m.date) >= monthStart)
    .reduce((s, m) => s + m.totalCost, 0);

  const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
  const totalSpent = projects.reduce((s, p) => s + p.spent, 0);
  const budgetUtilization = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const income = finances.filter((f) => f.type === "income").reduce((s, f) => s + f.amount, 0);
  const expense = finances.filter((f) => f.type === "expense").reduce((s, f) => s + f.amount, 0);

  // crew by role
  const roleMap = new Map<string, number>();
  for (const c of crew) {
    roleMap.set(c.role, (roleMap.get(c.role) || 0) + 1);
  }
  const crewByRole = Array.from(roleMap.entries()).map(([role, count]) => ({ role, count }));

  // recent materials (top 6)
  const recentMaterials = [...materials]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  // project with names for materials
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  return NextResponse.json({
    ok: true,
    stats: {
      activeProjects,
      totalCrew,
      materialSpend,
      budgetUtilization,
      projectsInProgress: activeProjects,
      totalBudget,
      totalSpent,
      income,
      expense,
      netProfit: income - expense,
    },
    projects,
    crewByRole,
    recentMaterials: recentMaterials.map((m) => ({ ...m, projectName: projectMap.get(m.projectId) || "—" })),
    financeSummary: { income, expense, net: income - expense },
  });
}
