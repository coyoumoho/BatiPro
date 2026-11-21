import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const status = searchParams.get("status");
  const where: Record<string, unknown> = {};
  if (projectId) where.projectId = projectId;
  if (status && status !== "all") where.status = status;
  const tasks = await db.siteTask.findMany({
    where,
    orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
  });
  return NextResponse.json({ ok: true, tasks });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, title, description, category, assignee, priority, dueDate, checklist } = body;
    if (!projectId || !title) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const task = await db.siteTask.create({
      data: {
        projectId,
        title: String(title).trim(),
        description: description || null,
        category: category || "task",
        assignee: assignee || null,
        priority: priority || "medium",
        dueDate: dueDate ? new Date(dueDate) : null,
        checklist: checklist ? JSON.stringify(checklist) : null,
      },
    });
    return NextResponse.json({ ok: true, task });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
