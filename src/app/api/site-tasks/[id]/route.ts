import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const allowed = ["title", "description", "category", "assignee", "priority", "status", "dueDate", "completedAt", "checklist"];
    const data: Record<string, unknown> = {};
    for (const k of allowed) {
      if (k in body) {
        if (k === "checklist" && body[k]) {
          data[k] = typeof body[k] === "string" ? body[k] : JSON.stringify(body[k]);
        } else {
          data[k] = body[k] === null ? null : body[k];
        }
      }
    }
    // Auto-set completedAt when status changes to completed
    if (body.status === "completed" && !body.completedAt) {
      data.completedAt = new Date();
    }
    if (body.status && body.status !== "completed") {
      data.completedAt = null;
    }
    const task = await db.siteTask.update({ where: { id }, data });
    return NextResponse.json({ ok: true, task });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.siteTask.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: id });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
