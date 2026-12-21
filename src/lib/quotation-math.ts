/**
 * The quotation's own formulas, in one pure module. The form summary, the
 * on-screen preview and the server-rendered PDF all read from here, so the
 * three can never disagree.
 *
 *   line total  = quantity x price
 *   subtotal    = sum of line totals
 *   vat         = subtotal x 5%          (0 when VAT is off)
 *   grand total = subtotal + vat
 */

import { QUOTATIONS_BEFORE_SYSTEM, type QuotationItem } from "@/types/quotation";
import type { InvoiceLine } from "@/types/invoice";

/** Round to fils (two decimals), the way each printed figure is rounded. */
function roundFils(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/** The amount of one item: quantity x price, rounded to fils. */
export function itemAmount(item: { qty: number | string; price: number | string }): number {
  return roundFils((Number(item.qty) || 0) * (Number(item.price) || 0));
}

export type QuotationMathInput = {
  items: { qty: number | string; price: number | string }[];
  vat: boolean;
};

export type QuotationTotals = {
  subtotal: number;
  vat: number;
  total: number;
};

export function computeQuotationTotals(quote: QuotationMathInput): QuotationTotals {
  const subtotal = roundFils(quote.items.reduce((sum, item) => sum + itemAmount(item), 0));
  const vat = roundFils(quote.vat ? subtotal * 0.05 : 0);
  const total = roundFils(subtotal + vat);
  return { subtotal, vat, total };
}

/** The printed number for a count: padded to three digits. 103, or 096. */
export function suggestedQuotationNumber(count: number): string {
  return String(count).padStart(3, "0");
}

/** The count to suggest next: the highest saved count (or 102) plus one. */
export function nextQuotationCount(counts: number[]): number {
  return counts.reduce((max, count) => Math.max(max, count), QUOTATIONS_BEFORE_SYSTEM) + 1;
}

/**
 * Long date for the quotation, with no weekday: "26 October 2026".
 * (The invoice uses a weekday; the quotation does not.)
 */
export function quoteLongDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso + "T00:00:00");
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** Split the terms text into trimmed, non-empty bullet lines. */
export function termsToBullets(terms: string): string[] {
  return String(terms || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** The first line of a description is the item; any further lines are detail. */
export function splitItemDescription(description: string): { title: string; detail: string } {
  const lines = String(description || "").split("\n");
  return { title: lines[0] ?? "", detail: lines.slice(1).join("\n") };
}

/**
 * Turn a quotation's items into invoice lines, for "Create invoice":
 * Service = first line of the description, Description = the rest joined with
 * ", ", floor blank, percentage 100, amount = quantity x price.
 */
export function quotationItemsToInvoiceLines(items: QuotationItem[]): InvoiceLine[] {
  return items.map((item) => {
    const lines = String(item.description || "")
      .split("\n")
      .map((line) => line.trim());
    return {
      service: lines[0] ?? "",
      description: lines.slice(1).filter(Boolean).join(", "),
      floor: "",
      percent: 100,
      amount: itemAmount(item),
    };
  });
}
