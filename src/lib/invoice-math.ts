/**
 * The invoice template's own formulas, in one pure module. The form summary,
 * the on-screen preview and the server-rendered PDF all read from here, so the
 * three can never disagree. Ported field for field from the studio's Excel
 * template (see design_handoff_w9y_invoices/InvoicePaper.dc.html).
 *
 *   subtotal = sum of line amounts
 *   vat      = subtotal x 5%            (0 when VAT is off)
 *   total    = subtotal + vat
 *   advance  = total x advance% / 100
 */

import type { InvoiceStage } from "@/types/invoice";

/** Round to fils (two decimals), the way each printed figure is rounded. */
function roundFils(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/** AED with two decimals and thousands separators: `AED 12,600.00`. */
export function money(value: number): string {
  return (
    "AED " +
    roundFils(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/** Long form for the invoice itself: "Saturday, 19 December 2026". */
export function longDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso + "T00:00:00");
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Short form for the list: "19 Dec 2026". */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso + "T00:00:00");
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Issue date plus 14 days, as an ISO date string. */
export function defaultDueDate(issueIso: string): string {
  const date = new Date(issueIso + "T00:00:00");
  if (Number.isNaN(date.getTime())) return issueIso;
  date.setDate(date.getDate() + 14);
  return date.toISOString().slice(0, 10);
}

const ONES = [
  "", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN",
  "ELEVEN", "TWELVE", "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN",
  "EIGHTEEN", "NINETEEN",
];
const TENS = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];

function upTo999(n: number): string {
  let out = "";
  if (n >= 100) {
    out += ONES[Math.floor(n / 100)] + " HUNDRED";
    n %= 100;
    if (n) out += " ";
  }
  if (n >= 20) {
    out += TENS[Math.floor(n / 10)];
    if (n % 10) out += " " + ONES[n % 10];
  } else if (n) {
    out += ONES[n];
  }
  return out;
}

/**
 * The amount in words, in capitals, ending "DIRHAMS ONLY".
 * 12600 becomes "TWELVE THOUSAND SIX HUNDRED DIRHAMS ONLY".
 * With fils: "… DIRHAMS AND FIFTY FILS ONLY".
 */
export function inWords(value: number): string {
  const rounded = roundFils(value);
  const whole = Math.floor(rounded);
  const fils = Math.round((rounded - whole) * 100);
  const parts: string[] = [];
  let rest = whole;
  ([
    ["MILLION", 1_000_000],
    ["THOUSAND", 1_000],
    ["", 1],
  ] as const).forEach(([name, size]) => {
    const count = Math.floor(rest / size);
    rest %= size;
    if (count) parts.push(upTo999(count) + (name ? " " + name : ""));
  });
  let out = (parts.join(" ") || "ZERO") + " DIRHAMS";
  if (fils) out += " AND " + upTo999(fils) + " FILS";
  return out + " ONLY";
}

/** Clamp a percentage into the sane 0–100 range. */
export function clampPercent(value: unknown): number {
  return Math.min(Math.max(Number(value) || 0, 0), 100);
}

export type InvoiceMathInput = {
  lines: { amount: number | string }[];
  vat: boolean;
  stage: InvoiceStage;
  advancePercent: number | string;
};

export type InvoiceTotals = {
  subtotal: number;
  vat: number;
  total: number;
  /** The advance portion of the total (what was, or will be, paid up front). */
  advance: number;
  /** The amount actually due on this invoice. */
  due: number;
  percent: number;
  /** Whether to show the "Advance received" row (final stage, advance above 0%). */
  showReceived: boolean;
  /** "Advance due 50%", "Balance due 50%" or "Total due". */
  dueLabel: string;
  /** "Advance received 50%". */
  receivedLabel: string;
};

/**
 * The full set of figures for an invoice. Everything downstream — summary,
 * preview, PDF — reads these numbers rather than recomputing them.
 */
export function computeInvoiceTotals(invoice: InvoiceMathInput): InvoiceTotals {
  const subtotal = roundFils(
    invoice.lines.reduce((sum, line) => sum + (Number(line.amount) || 0), 0),
  );
  const vat = roundFils(invoice.vat ? subtotal * 0.05 : 0);
  const total = roundFils(subtotal + vat);
  const percent = clampPercent(invoice.advancePercent);
  const advance = roundFils((total * percent) / 100);

  const isAdvance = invoice.stage === "advance";
  const due = roundFils(isAdvance ? advance : total - advance);
  const showReceived = !isAdvance && percent > 0;
  const dueLabel = isAdvance
    ? `Advance due ${percent}%`
    : showReceived
      ? `Balance due ${100 - percent}%`
      : "Total due";

  return {
    subtotal,
    vat,
    total,
    advance,
    due,
    percent,
    showReceived,
    dueLabel,
    receivedLabel: `Advance received ${percent}%`,
  };
}
