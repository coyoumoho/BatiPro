import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { buildDocumentHTML } from "@/lib/doc-templates/builder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/documents/render?id=xxx
// Returns the HTML document for printing / preview. The client opens this in a new tab
// and uses window.print() to produce a PDF (browser-native, works offline, AR/FR/EN).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "no-id" }, { status: 400 });

  const doc = await db.generatedDocument.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ ok: false, error: "notfound" }, { status: 404 });

  let payload;
  try {
    payload = JSON.parse(doc.data);
  } catch {
    payload = {};
  }

  const html = buildDocumentHTML({
    type: doc.type as "quote" | "invoice" | "site_report" | "payroll_slip",
    number: doc.number,
    lang: doc.lang,
    payload,
  });

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
