import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/search?q=xxx
// Fast global search across ALL Phase 1-5 data models:
// projects, workers, suppliers, checks, equipment, documents, subcontractors, site tasks.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  if (q.length < 2) {
    return NextResponse.json({ ok: true, results: { projects: [], workers: [], suppliers: [], checks: [], equipment: [], documents: [], subcontractors: [], tasks: [] } });
  }

  const [projects, workers, materials, checks, equipment, documents, subcontractors, tasks] = await Promise.all([
    db.project.findMany({
      where: { OR: [{ name: { contains: q } }, { client: { contains: q } }, { location: { contains: q } }, { manager: { contains: q } }] },
      take: 10,
    }),
    db.crewMember.findMany({
      where: { OR: [{ name: { contains: q } }, { phone: { contains: q } }] },
      take: 10,
    }),
    db.materialPurchase.findMany({
      where: { OR: [{ item: { contains: q } }, { supplier: { contains: q } }] },
      distinct: ["supplier"],
      take: 10,
    }),
    db.checkNote.findMany({
      where: { OR: [{ counterparty: { contains: q } }, { bank: { contains: q } }, { checkNumber: { contains: q } }] },
      take: 10,
    }),
    db.equipment.findMany({
      where: { OR: [{ name: { contains: q } }, { type: { contains: q } }, { notes: { contains: q } }] },
      take: 10,
    }),
    db.generatedDocument.findMany({
      where: { OR: [{ number: { contains: q } }, { type: { contains: q } }] },
      take: 10,
    }),
    db.subcontractor.findMany({
      where: { OR: [{ name: { contains: q } }, { specialty: { contains: q } }, { contactName: { contains: q } }] },
      take: 10,
    }),
    db.siteTask.findMany({
      where: { OR: [{ title: { contains: q } }, { description: { contains: q } }, { assignee: { contains: q } }, { category: { contains: q } }] },
      take: 10,
    }),
  ]);

  const projectMap = new Map(projects.map((p) => [p.id, p.name]));

  return NextResponse.json({
    ok: true,
    results: {
      projects: projects.map((p) => ({ id: p.id, name: p.name, client: p.client, location: p.location, status: p.status })),
      workers: workers.map((w) => ({ id: w.id, name: w.name, trade: w.trade, phone: w.phone, projectName: projectMap.get(w.projectId) || "—" })),
      suppliers: materials.map((m) => ({ supplier: m.supplier, item: m.item })),
      checks: checks.map((c) => ({ id: c.id, counterparty: c.counterparty, amount: c.amount, dueDate: c.dueDate, status: c.status, direction: c.direction })),
      equipment: equipment.map((e) => ({ id: e.id, name: e.name, type: e.type, ownership: e.ownership, status: e.status, projectName: e.projectId ? projectMap.get(e.projectId) || "—" : null })),
      documents: documents.map((d) => ({ id: d.id, number: d.number, type: d.type, createdAt: d.createdAt })),
      subcontractors: subcontractors.map((s) => ({ id: s.id, name: s.name, specialty: s.specialty, status: s.status, projectName: projectMap.get(s.projectId) || "—" })),
      tasks: tasks.map((tk) => ({ id: tk.id, title: tk.title, category: tk.category, status: tk.status, priority: tk.priority, assignee: tk.assignee, projectName: projectMap.get(tk.projectId) || "—" })),
    },
  });
}
