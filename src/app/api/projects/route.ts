import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const projects = await db.project.findMany({ orderBy: { startDate: "desc" } });
  return NextResponse.json({ ok: true, projects });
}
