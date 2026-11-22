import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const docs = await db.generatedDocument.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({
    ok: true,
    docs: docs.map((d) => ({ id: d.id, type: d.type, number: d.number, lang: d.lang, createdAt: d.createdAt, projectId: d.projectId, workerId: d.workerId })),
  });
}
