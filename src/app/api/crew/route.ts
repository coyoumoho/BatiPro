import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const crew = await db.crewMember.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ ok: true, crew });
}
