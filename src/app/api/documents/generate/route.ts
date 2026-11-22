import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/documents/generate
// body: { type, projectId, workerId, lang, items, notes, weather, status, period }
// Saves the document record and returns the data payload + a render endpoint URL.
// The client opens /api/documents/render?id=xxx to get the PDF (handled separately).
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, projectId, workerId, lang, items, notes, weather, status, period, title, client } = body;
    const validTypes = ["quote", "invoice", "site_report", "payroll_slip"];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ ok: false, error: "invalid-type" }, { status: 400 });
    }

    // Generate document number: DEV-2026-0001, FAC-2026-0001, RAP-2026-0001, PAY-2026-0001
    const year = new Date().getFullYear();
    const prefix = type === "quote" ? "DEV" : type === "invoice" ? "FAC" : type === "site_report" ? "RAP" : "PAY";
    const count = await db.generatedDocument.count({ where: { type } });
    const number = `${prefix}-${year}-${String(count + 1).padStart(4, "0")}`;

    const payload: Record<string, unknown> = { items: items ?? [], notes, weather, status, period, title, client };

    // Enrich with project/worker data if provided
    if (projectId) {
      const p = await db.project.findUnique({ where: { id: projectId } });
      if (p) {
        payload.project = {
          name: p.name, client: p.client, location: p.location,
          clientPhone: p.clientPhone, clientEmail: p.clientEmail, manager: p.manager,
        };
      }
    }
    if (workerId && type === "payroll_slip") {
      const w = await db.crewMember.findUnique({ where: { id: workerId } });
      if (w) {
        // compute payroll for current month
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const attendance = await db.attendance.findMany({
          where: { workerId, date: { gte: monthStart } },
        });
        const advances = await db.workerAdvance.findMany({
          where: { workerId, date: { gte: monthStart } },
        });
        let daysWorked = 0;
        let overtimeHours = 0;
        for (const a of attendance) {
          if (a.status === "present") daysWorked += 1;
          else if (a.status === "half_day") daysWorked += 0.5;
          else if (a.status === "overtime") { daysWorked += 1; overtimeHours += a.overtimeHours; }
        }
        const earned = w.payType === "monthly" ? w.monthlySalary : daysWorked * w.dailyRate + overtimeHours * (w.dailyRate / 8);
        const advancesTotal = advances.reduce((s, a) => s + a.amount, 0);
        payload.worker = {
          name: w.name, trade: w.trade, dailyRate: w.dailyRate, payType: w.payType,
          monthlySalary: w.monthlySalary,
        };
        payload.payroll = {
          daysWorked, overtimeHours, earned, advancesTotal, netPaid: earned - advancesTotal,
          period: now.toLocaleDateString(lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US", { month: "long", year: "numeric" }),
        };
      }
    }

    const doc = await db.generatedDocument.create({
      data: {
        type,
        projectId: projectId || null,
        workerId: workerId || null,
        number,
        lang: lang || "fr",
        data: JSON.stringify(payload),
      },
    });

    return NextResponse.json({ ok: true, doc, renderUrl: `/api/documents/render?id=${doc.id}` });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function GET() {
  const docs = await db.generatedDocument.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({
    ok: true,
    docs: docs.map((d) => ({ ...d, data: undefined })),
  });
}
