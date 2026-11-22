// Generates branded HTML documents (quotes, invoices, site reports, payroll slips)
// that can be printed, downloaded as PDF, or shared via WhatsApp.
// Supports Arabic (RTL), French, and English.

interface DocPayload {
  project?: { name: string; client: string; location?: string; clientPhone?: string | null; clientEmail?: string | null; manager?: string };
  worker?: { name: string; trade?: string | null; dailyRate: number; payType: string; monthlySalary: number };
  payroll?: { daysWorked: number; overtimeHours: number; earned: number; advancesTotal: number; netPaid: number; period: string };
  items?: Array<{ description?: string; item?: string; quantity: number; unit?: string; unitCost?: number; amount?: number }>;
  notes?: string;
  weather?: string;
  status?: string;
  period?: string;
  title?: string;
  client?: string;
}

const LABELS: Record<string, Record<string, string>> = {
  fr: {
    quote: "DEVIS", invoice: "FACTURE", site_report: "RAPPORT DE CHANTIER", payroll_slip: "FICHE DE PAIE",
    date: "Date", to: "Client", project: "Chantier", location: "Lieu", manager: "Responsable",
    description: "Désignation", quantity: "Qté", unit: "Unité", unitPrice: "P.U.", amount: "Montant",
    subtotal: "Sous-total", tva: "TVA (20%)", total: "TOTAL",
    workSummary: "Résumé des Travaux", weather: "Météo / Conditions", attendance: "Pointage Équipe",
    materials: "Matériaux Livrés", notes: "Notes",
    daysWorked: "Jours Travaillés", overtime: "Heures Supp.", earned: "Salaire Brut", advances: "Avances", netPaid: "Net à Payer",
    period: "Période", worker: "Ouvrier", trade: "Métier",
    paid: "PAYÉ", unpaid: "IMPAYÉ", partial: "PARTIEL",
    thankYou: "Merci pour votre confiance.",
    contact: "BatiPro SARL · Casablanca, Maroc · Tél: +212 5XX-XXXXXX · contact@batipro.ma",
  },
  ar: {
    quote: "عرض سعر", invoice: "فاتورة", site_report: "تقرير الموقع", payroll_slip: "ورقة الأجور",
    date: "التاريخ", to: "العميل", project: "الورشة", location: "الموقع", manager: "المسؤول",
    description: "البيان", quantity: "الكمية", unit: "الوحدة", unitPrice: "سعر الوحدة", amount: "المبلغ",
    subtotal: "المجموع الفرعي", tva: "الضريبة (20%)", total: "المجموع",
    workSummary: "ملخص الأعمال", weather: "الطقس / الظروف", attendance: "تقرير الحضور",
    materials: "المواد المسلّمة", notes: "ملاحظات",
    daysWorked: "أيام العمل", overtime: "ساعات إضافية", earned: "الأجر الإجمالي", advances: "السلف", netPaid: "الصافي المدفوع",
    period: "الفترة", worker: "العامل", trade: "المهنة",
    paid: "مدفوع", unpaid: "غير مدفوع", partial: "جزئي",
    thankYou: "شكراً لثقتكم.",
    contact: "BatiPro SARL · الدار البيضاء، المغرب · هاتف: ‎+212 5XX-XXXXXX · contact@batipro.ma",
  },
  en: {
    quote: "QUOTATION", invoice: "INVOICE", site_report: "SITE REPORT", payroll_slip: "PAYROLL SLIP",
    date: "Date", to: "Client", project: "Project", location: "Location", manager: "Manager",
    description: "Description", quantity: "Qty", unit: "Unit", unitPrice: "Unit Price", amount: "Amount",
    subtotal: "Subtotal", tva: "VAT (20%)", total: "TOTAL",
    workSummary: "Work Summary", weather: "Weather / Conditions", attendance: "Crew Attendance",
    materials: "Materials Delivered", notes: "Notes",
    daysWorked: "Days Worked", overtime: "Overtime", earned: "Gross Earned", advances: "Advances", netPaid: "Net Paid",
    period: "Period", worker: "Worker", trade: "Trade",
    paid: "PAID", unpaid: "UNPAID", partial: "PARTIAL",
    thankYou: "Thank you for your business.",
    contact: "BatiPro SARL · Casablanca, Morocco · Tel: +212 5XX-XXXXXX · contact@batipro.ma",
  },
};

function fmtMAD(n: number, lang: string): string {
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: "MAD", maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${n.toFixed(2)} MAD`;
  }
}

function fmtDate(d: Date, lang: string): string {
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric" }).format(d);
}

export function buildDocumentHTML(opts: {
  type: "quote" | "invoice" | "site_report" | "payroll_slip";
  number: string;
  lang: string;
  payload: DocPayload;
}): string {
  const { type, number, lang, payload } = opts;
  const L = LABELS[lang] ?? LABELS.fr;
  const dir = lang === "ar" ? "rtl" : "ltr";
  const today = fmtDate(new Date(), lang);
  const items = payload.items ?? [];
  const subtotal = items.reduce((s, it) => s + (it.amount ?? (it.quantity * (it.unitCost ?? 0))), 0);
  const tva = type === "quote" || type === "invoice" ? subtotal * 0.2 : 0;
  const total = subtotal + tva;
  const statusBadge = payload.status ? (payload.status === "paid" ? L.paid : payload.status === "partial" ? L.partial : L.unpaid) : null;

  const brandColor = "#0F2742"; // deep navy
  const accentColor = "#FA6E1D"; // construction orange

  const head = `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${L[type]} ${number}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { font-family: 'Segoe UI', 'Helvetica Neue', Tahoma, Arial, sans-serif; background: #fff; color: #1a1a1a; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 210mm; min-height: 297mm; padding: 18mm 16mm; position: relative; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${brandColor}; padding-bottom: 12px; margin-bottom: 20px; }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand-mark { width: 40px; height: 40px; background: ${brandColor}; color: #fff; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 18px; }
  .brand-name { font-size: 20px; font-weight: 800; color: ${brandColor}; }
  .brand-tag { font-size: 11px; color: #666; }
  .doc-type { text-align: ${dir === "rtl" ? "left" : "right"}; }
  .doc-type h1 { font-size: 22px; color: ${brandColor}; letter-spacing: 0.5px; }
  .doc-num { font-size: 13px; color: #666; margin-top: 2px; }
  .doc-date { font-size: 12px; color: #888; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 700; }
  .badge.paid { background: #dcfce7; color: #166534; }
  .badge.unpaid { background: #fee2e2; color: #991b1b; }
  .badge.partial { background: #fef3c7; color: #92400e; }
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .meta-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; }
  .meta-card h3 { font-size: 11px; text-transform: uppercase; color: ${accentColor}; margin-bottom: 6px; letter-spacing: 0.5px; }
  .meta-card p { font-size: 13px; line-height: 1.6; }
  .meta-card .val { font-weight: 600; color: #1a1a1a; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
  thead th { background: ${brandColor}; color: #fff; padding: 10px 8px; text-align: ${dir === "rtl" ? "right" : "left"}; font-size: 12px; font-weight: 600; }
  thead th.num { text-align: center; }
  tbody td { padding: 9px 8px; border-bottom: 1px solid #e2e8f0; }
  tbody td.num { text-align: center; }
  tbody tr:nth-child(even) { background: #f8fafc; }
  .totals { margin-${dir === "rtl" ? "right" : "left"}: auto; width: 260px; margin-top: 12px; }
  .totals .row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
  .totals .row.grand { border-top: 2px solid ${brandColor}; margin-top: 6px; padding-top: 10px; font-size: 16px; font-weight: 800; color: ${brandColor}; }
  .section-title { font-size: 13px; font-weight: 700; color: ${brandColor}; text-transform: uppercase; letter-spacing: 0.5px; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0; }
  .notes-box { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px; padding: 10px 12px; font-size: 12px; line-height: 1.6; color: #7c2d12; }
  .payroll-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; }
  .payroll-cell { background: #f8fafc; border-radius: 6px; padding: 10px 12px; }
  .payroll-cell .lbl { font-size: 11px; color: #64748b; text-transform: uppercase; }
  .payroll-cell .val { font-size: 18px; font-weight: 700; color: ${brandColor}; margin-top: 4px; }
  .payroll-cell.net { background: ${brandColor}; color: #fff; }
  .payroll-cell.net .lbl { color: rgba(255,255,255,0.7); }
  .payroll-cell.net .val { color: #fff; }
  .footer { position: absolute; bottom: 12mm; left: 16mm; right: 16mm; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  .footer p { font-size: 10px; color: #94a3b8; line-height: 1.5; }
  .footer .thanks { font-size: 12px; color: ${accentColor}; font-weight: 600; margin-bottom: 4px; }
  @media screen { body { background: #e2e8f0; padding: 20px; } .page { box-shadow: 0 4px 24px rgba(0,0,0,0.12); margin: 0 auto; } }
</style></head>`;

  const header = `<div class="header">
    <div class="brand">
      <div class="brand-mark">B</div>
      <div>
        <div class="brand-name">BatiPro</div>
        <div class="brand-tag">Gestionnaire de Chantier</div>
      </div>
    </div>
    <div class="doc-type">
      <h1>${L[type]}</h1>
      <div class="doc-num">${L.date}: ${today}</div>
      <div class="doc-num">N° ${number}</div>
      ${statusBadge ? `<div class="badge ${payload.status}">${statusBadge}</div>` : ""}
    </div>
  </div>`;

  const metaCard = (title: string, lines: string[]) => `<div class="meta-card"><h3>${title}</h3>${lines.map((l) => `<p>${l}</p>`).join("")}</div>`;

  const metaGrid = payload.project
    ? `<div class="meta-grid">
        ${metaCard(L.to, [
          `<span class="val">${payload.project.client || payload.client || "—"}</span>`,
          payload.project.clientPhone ? `☎ ${payload.project.clientPhone}` : "",
          payload.project.clientEmail ? `✉ ${payload.project.clientEmail}` : "",
        ].filter(Boolean))}
        ${metaCard(L.project, [
          `<span class="val">${payload.project.name}</span>`,
          payload.project.location ? `📍 ${payload.project.location}` : "",
          payload.project.manager ? `👤 ${payload.project.manager}` : "",
        ].filter(Boolean))}
      </div>`
    : "";

  let body = "";
  if (type === "quote" || type === "invoice") {
    body = `${metaGrid}
      <table>
        <thead><tr>
          <th>${L.description}</th>
          <th class="num">${L.quantity}</th>
          <th class="num">${L.unit}</th>
          <th class="num">${L.unitPrice}</th>
          <th class="num">${L.amount}</th>
        </tr></thead>
        <tbody>
          ${items.length === 0 ? `<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:24px">—</td></tr>` : items.map((it) => `<tr>
            <td>${it.description || it.item || ""}</td>
            <td class="num">${it.quantity}</td>
            <td class="num">${it.unit || ""}</td>
            <td class="num">${it.unitCost != null ? fmtMAD(it.unitCost, lang) : "—"}</td>
            <td class="num">${fmtMAD(it.amount ?? (it.quantity * (it.unitCost ?? 0)), lang)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      <div class="totals">
        <div class="row"><span>${L.subtotal}</span><span>${fmtMAD(subtotal, lang)}</span></div>
        <div class="row"><span>${L.tva}</span><span>${fmtMAD(tva, lang)}</span></div>
        <div class="row grand"><span>${L.total}</span><span>${fmtMAD(total, lang)}</span></div>
      </div>`;
  } else if (type === "site_report") {
    body = `${metaGrid}
      ${payload.workSummary || payload.notes ? `<div class="section-title">${L.workSummary}</div><div class="notes-box" style="background:#f0f9ff;border-color:#bae6fd;color:#0c4a6e">${(payload.workSummary || payload.notes || "").replace(/\n/g, "<br>")}</div>` : ""}
      ${payload.weather ? `<div class="section-title">${L.weather}</div><div class="notes-box">${payload.weather}</div>` : ""}
      ${items.length > 0 ? `<div class="section-title">${L.materials}</div>
        <table><thead><tr><th>${L.description}</th><th class="num">${L.quantity}</th><th class="num">${L.unit}</th></tr></thead>
        <tbody>${items.map((it) => `<tr><td>${it.description || it.item}</td><td class="num">${it.quantity}</td><td class="num">${it.unit || ""}</td></tr>`).join("")}</tbody></table>` : ""}
      ${payload.notes ? `<div class="section-title">${L.notes}</div><div class="notes-box">${payload.notes.replace(/\n/g, "<br>")}</div>` : ""}`;
  } else if (type === "payroll_slip") {
    const pr = payload.payroll;
    const w = payload.worker;
    body = `${payload.project ? metaGrid : ""}
      ${w ? `<div class="meta-grid">
        ${metaCard(L.worker, [`<span class="val">${w.name}</span>`, w.trade ? `${L.trade}: ${w.trade}` : "", w.payType === "monthly" ? `${L.period}: ${pr?.period ?? "—"}` : `${fmtMAD(w.dailyRate, lang)}/jour`])}
        ${metaCard(L.period, [`<span class="val">${pr?.period ?? "—"}</span>`, pr ? `${L.daysWorked}: ${pr.daysWorked}` : "", pr && pr.overtimeHours > 0 ? `${L.overtime}: ${pr.overtimeHours}h` : ""])}
      </div>` : ""}
      ${pr ? `<div class="payroll-grid">
        <div class="payroll-cell"><div class="lbl">${L.daysWorked}</div><div class="val">${pr.daysWorked}</div></div>
        <div class="payroll-cell"><div class="lbl">${L.overtime}</div><div class="val">${pr.overtimeHours}h</div></div>
        <div class="payroll-cell"><div class="lbl">${L.earned}</div><div class="val">${fmtMAD(pr.earned, lang)}</div></div>
        <div class="payroll-cell"><div class="lbl">${L.advances}</div><div class="val">${fmtMAD(pr.advancesTotal, lang)}</div></div>
        <div class="payroll-cell net" style="grid-column: span 2"><div class="lbl">${L.netPaid}</div><div class="val">${fmtMAD(pr.netPaid, lang)}</div></div>
      </div>` : ""}`;
  }

  const footer = `<div class="footer">
    <p class="thanks">${L.thankYou}</p>
    <p>${L.contact}</p>
  </div>`;

  return `${head}<body><div class="page">${header}${body}${footer}</div></body></html>`;
}
