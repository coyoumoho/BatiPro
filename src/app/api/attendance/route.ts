import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?projectId=...&date=YYYY-MM-DD  -> attendance for that project/day
// GET ?projectId=...&from=...&to=...   -> range (for payroll)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const date = searchParams.get("date");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (projectId) where.projectId = projectId;
  if (date) {
    const d = new Date(date);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const end = new Date(start);
    end.setDate(start.getDate() + 1);
    where.date = { gte: start, lt: end };
  } else if (from && to) {
    where.date = { gte: new Date(from), lte: new Date(to) };
  }

  const attendance = await db.attendance.findMany({ where, orderBy: { date: "desc" } });
  return NextResponse.json({ ok: true, attendance });
}

// POST body: { projectId, date, entries: [{ workerId, status, overtimeHours }] }
// Upserts attendance for each worker for the given date.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, date, entries } = body;
    if (!projectId || !date || !Array.isArray(entries)) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const day = new Date(date);
    const results = [];
    for (const e of entries) {
      const existing = await db.attendance.findFirst({
        where: { workerId: e.workerId, date: day },
      });
      if (existing) {
        const updated = await db.attendance.update({
          where: { id: existing.id },
          data: {
            status: e.status,
            overtimeHours: Number(e.overtimeHours) || 0,
            note: e.note || existing.note,
          },
        });
        results.push(updated);
      } else {
        const created = await db.attendance.create({
          data: {
            workerId: e.workerId,
            projectId,
            date: day,
            status: e.status,
            overtimeHours: Number(e.overtimeHours) || 0,
            note: e.note || null,
          },
        });
        results.push(created);
      }
    }
    return NextResponse.json({ ok: true, saved: results.length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
