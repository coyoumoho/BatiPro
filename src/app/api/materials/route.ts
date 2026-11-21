import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const materials = await db.materialPurchase.findMany({
    orderBy: { date: "desc" },
    take: 200,
  });
  return NextResponse.json({ ok: true, materials });
}
