import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/ai/assistant
// body: { message: string, lang: "fr"|"ar"|"en" }
// Returns a structured action plan that the client must confirm before execution.
export async function POST(req: NextRequest) {
  try {
    const { message, lang } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ ok: false, error: "no-message" }, { status: 400 });
    }

    // Gather context to help the LLM understand what exists
    const [projects, workers, checks] = await Promise.all([
      db.project.findMany({ select: { id: true, name: true, client: true, status: true } }),
      db.crewMember.findMany({ select: { id: true, name: true, trade: true, projectId: true, dailyRate: true, payType: true }, take: 50 }),
      db.checkNote.findMany({ select: { id: true, direction: true, counterparty: true, dueDate: true, status: true, amount: true }, take: 30 }),
    ]);

    const context = {
      lang,
      projects: projects.map((p) => ({ id: p.id, name: p.name, client: p.client, status: p.status })),
      workers: workers.map((w) => ({ id: w.id, name: w.name, trade: w.trade, projectName: projects.find((p) => p.id === w.projectId)?.name })),
      overdueChecks: checks.filter((c) => c.status === "pending" && new Date(c.dueDate) < new Date()).map((c) => ({ counterparty: c.counterparty, dueDate: c.dueDate, amount: c.amount, direction: c.direction })),
      trades: ["maalem", "benai", "gebbas", "zellayji", "plombier", "electricien", "peintre", "ferrailleur", "khaddam", "custom"],
    };

    const zai = await ZAI.create();
    const systemPrompt = `You are the BatiPro Site Assistant, an AI that helps Moroccan construction contractors manage their sites. You understand Arabic, French, and English commands.

You MUST respond with ONLY a JSON object (no markdown, no explanation) describing the action to take. The client will show a confirmation card before executing any write.

Supported action types:
1. "add_worker" — { type: "add_worker", trade: string, name?: string, projectName?: string, dailyRate?: number }
2. "mark_attendance" — { type: "mark_attendance", status: "present", projectName?: string, date?: "today"|"YYYY-MM-DD" }
3. "query_profit" — { type: "query_profit", projectName?: string } (read-only, returns net profit)
4. "list_overdue_checks" — { type: "list_overdue_checks" } (read-only)
5. "info" — { type: "info", message: string } (when no structured action applies, reply conversationally in ${lang})

For read-only queries (query_profit, list_overdue_checks), the client will fetch data after you respond.
For write actions (add_worker, mark_attendance), the client shows a confirmation card first.

Context (use project names/ids when matching):
${JSON.stringify(context)}

Respond with valid JSON only.`;

    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: systemPrompt },
        { role: "user", content: message },
      ],
      thinking: { type: "disabled" },
    });

    const content = completion.choices[0]?.message?.content ?? "";

    // Extract JSON
    let jsonStr = content.trim();
    const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) jsonStr = fenceMatch[1].trim();
    const braceStart = jsonStr.indexOf("{");
    const braceEnd = jsonStr.lastIndexOf("}");
    if (braceStart >= 0 && braceEnd > braceStart) {
      jsonStr = jsonStr.slice(braceStart, braceEnd + 1);
    }

    let action: { type: string; [k: string]: unknown };
    try {
      action = JSON.parse(jsonStr);
    } catch {
      // Fallback: treat as conversational
      action = { type: "info", message: content };
    }

    // Resolve project name -> id for convenience
    if ("projectName" in action && action.projectName) {
      const match = projects.find((p) => p.name.toLowerCase().includes(String(action.projectName).toLowerCase()));
      if (match) action.projectId = match.id;
    }

    return NextResponse.json({ ok: true, action, raw: content });
  } catch (e) {
    console.error("AI assistant error:", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
