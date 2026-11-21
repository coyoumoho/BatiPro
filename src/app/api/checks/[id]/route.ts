import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const allowed = ["status", "bank", "checkNumber", "note", "dueDate", "issueDate"];
    const data: Record<string, unknown> = {};
    for (const k of allowed) {
      if (k in body) {
        data[k] = (k === "dueDate" || k === "issueDate") && body[k] ? new Date(body[k]) : body[k];
      }
    }
    const check = await db.checkNote.update({ where: { id }, data });
    return NextResponse.json({ ok: true, check });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.checkNote.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
