// All monetary values are in MAD (Moroccan Dirham).
// Locales: French (fr-MA default), Arabic (ar-MA), English (en).

export function formatCurrency(amount: number, lang: string = "fr"): string {
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "MAD",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount).toLocaleString()} MAD`;
  }
}

/** Compact format for large amounts (e.g. 1.2M MAD) */
export function formatCurrencyCompact(amount: number, lang: string = "fr"): string {
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M MAD`;
  }
  if (abs >= 1_000) {
    return `${Math.round(amount / 1000)}k MAD`;
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "MAD",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount)} MAD`;
  }
}

export function formatNumber(n: number, lang: string = "fr"): string {
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  return new Intl.NumberFormat(locale).format(n);
}

export function formatDate(date: Date | string | null, lang: string = "fr"): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "—";
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

export function formatDateTime(date: Date | string | null, lang: string = "fr"): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "—";
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** ISO date string (yyyy-mm-dd) for <input type="date"> values */
export function toDateInputValue(date: Date | string | null): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function daysUntil(date: Date | string | null): number {
  if (!date) return 0;
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  // normalize to midnight to count whole days
  const due = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = due.getTime() - today.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function relativeTime(timestamp: number | null, lang: string = "fr"): string {
  if (!timestamp) return "—";
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (seconds < 60) return rtf.format(-seconds, "second");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  return rtf.format(-days, "day");
}

/** Get the Monday-based start of week for a given date */
export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diff = (day === 0 ? -6 : 1) - day; // Monday as start
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Generate an array of date objects for the week containing `date` (Mon-Sun) */
export function weekDays(date: Date): Date[] {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

/** Build a short weekday label (Mon, Lun, الإثنين) */
export function weekdayShort(date: Date, lang: string = "fr"): string {
  const locale = lang === "ar" ? "ar-MA" : lang === "fr" ? "fr-MA" : "en-US";
  return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
}

/** Day-of-month number */
export function dayNumber(date: Date): number {
  return date.getDate();
}
