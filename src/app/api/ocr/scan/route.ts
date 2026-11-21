import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/ocr/scan
// body: { image: "data:image/jpeg;base64,..." } or { imageUrl }
// Uses VLM to extract line items from a supplier invoice/receipt (Bon de livraison).
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { image, imageUrl } = body;
    const src = image || imageUrl;
    if (!src) {
      return NextResponse.json({ ok: false, error: "no-image" }, { status: 400 });
    }

    const zai = await ZAI.create();
    const prompt = `You are an OCR engine specialized in Moroccan supplier invoices and delivery notes (Bons de livraison). Analyze this receipt/invoice image and extract all line items.

Return ONLY valid JSON (no markdown, no explanation) with this exact structure:
{
  "supplier": "name of the supplier/store (Droguerie/Fournisseur), or null if not found",
  "date": "YYYY-MM-DD if visible, or null",
  "total": "numeric total amount if visible, or null",
  "items": [
    { "item": "material name in French", "quantity": number, "unit": "bag|m3|m2|litre|kg|piece|ton|sac|rouleau", "unitCost": number, "totalCost": number }
  ]
}

Rules:
- Extract every visible line item with its quantity, unit, and unit price.
- Use French material names (Ciment, Sable, Gravier, Fer, Brique, Carrelage, Peinture, Plâtre, etc.).
- Convert any Arabic/French quantities to numbers.
- If a value is uncertain, use null for that field but still include the item.
- Do NOT include header rows, totals, or footers as items.`;

    const response = await zai.chat.completions.createVision({
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: src } },
          ],
        },
      ],
      thinking: { type: "disabled" },
    });

    const content = response.choices[0]?.message?.content ?? "";

    // Extract JSON from the response (handle code fences or surrounding text)
    let jsonStr = content.trim();
    const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) jsonStr = fenceMatch[1].trim();
    const braceStart = jsonStr.indexOf("{");
    const braceEnd = jsonStr.lastIndexOf("}");
    if (braceStart >= 0 && braceEnd > braceStart) {
      jsonStr = jsonStr.slice(braceStart, braceEnd + 1);
    }

    let parsed: { supplier?: string | null; date?: string | null; total?: number | null; items?: Array<{ item: string; quantity: number; unit: string; unitCost: number; totalCost: number }> };
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      return NextResponse.json({ ok: false, error: "parse-failed", raw: content }, { status: 422 });
    }

    const items = (parsed.items ?? []).filter((it) => it.item && it.item.trim().length > 0);

    return NextResponse.json({
      ok: true,
      supplier: parsed.supplier ?? null,
      date: parsed.date ?? null,
      total: parsed.total ?? null,
      items,
    });
  } catch (e) {
    console.error("OCR scan error:", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
