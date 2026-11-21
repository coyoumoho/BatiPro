import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const projects = await db.project.findMany({ orderBy: { startDate: "desc" } });
  // attach lightweight financials to each project for the list view
  const enriched = await Promise.all(
    projects.map(async (p) => {
      const [payments, materials, finances, workersCount] = await Promise.all([
        db.clientPayment.aggregate({ where: { projectId: p.id }, _sum: { amount: true } }),
        db.materialPurchase.aggregate({ where: { projectId: p.id }, _sum: { totalCost: true } }),
        db.financialRecord.aggregate({ where: { projectId: p.id, type: "expense" }, _sum: { amount: true } }),
        db.crewMember.count({ where: { projectId: p.id, status: "active" } }),
      ]);
      const inflows = payments._sum.amount || 0;
      const materialsCost = materials._sum.totalCost || 0;
      const equipmentCost = finances._sum.amount || 0;
      const outflows = materialsCost + equipmentCost; // labor computed separately in detail
      return {
        ...p,
        inflows,
        outflows,
        materialsCost,
        equipmentCost,
        workersCount,
        remainingBalance: Math.max(0, p.contractValue - inflows),
      };
    })
  );
  return NextResponse.json({ ok: true, projects: enriched });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name, client, clientPhone, clientEmail, location, manager,
      contractValue, budget, startDate, endDate, description,
    } = body;
    if (!name || !client || !location) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const project = await db.project.create({
      data: {
        name,
        client,
        clientPhone: clientPhone || null,
        clientEmail: clientEmail || null,
        location,
        manager: manager || "",
        contractValue: Number(contractValue) || 0,
        budget: Number(budget) || 0,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
        description: description || null,
        currency: "MAD",
        status: "active",
      },
    });
    return NextResponse.json({ ok: true, project });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
