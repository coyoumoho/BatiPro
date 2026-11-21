import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");
  const where = projectId ? { projectId } : {};
  const workers = await db.crewMember.findMany({
    where,
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ ok: true, workers });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name, trade, projectId, payType, dailyRate, monthlySalary, phone, hireDate,
    } = body;
    if (!name || !projectId) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
    }
    const worker = await db.crewMember.create({
      data: {
        name,
        role: trade || "khaddam",
        trade: trade || "khaddam",
        projectId,
        payType: payType || "daily",
        dailyRate: Number(dailyRate) || 0,
        monthlySalary: Number(monthlySalary) || 0,
        phone: phone || null,
        status: "active",
        hireDate: hireDate ? new Date(hireDate) : new Date(),
      },
    });
    return NextResponse.json({ ok: true, worker });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
