export type QuotationStatus = "draft" | "issued";

/**
 * One item on a quotation. The first line of `description` prints in medium
 * weight as the item title; any further lines print below it in smoke.
 */
export interface QuotationItem {
  description: string;
  /** A whole number of 0 or more. */
  qty: number;
  /** 0 or more, to two decimals. */
  price: number;
}

export interface Quotation {
  id: string;
  /** The running count of quotations, separate from the invoice count. */
  count: number;
  /** The number as printed, padded to three digits, e.g. "103". */
  number: string;
  status: QuotationStatus;

  /** Which saved client it was written for. Kept if the client is later deleted. */
  clientId: string | null;
  /** A copy of the client's details as they were, frozen onto this quotation. */
  clientName: string;
  clientAddress: string;

  /** ISO date (yyyy-mm-dd) or null for a draft with no date yet. */
  quoteDate: string | null;

  items: QuotationItem[];
  vat: boolean;
  /** One term per line. Each line prints as its own bullet. */
  terms: string;

  createdAt: string;
  updatedAt: string;
}

/** The fields the portfolio manager can write for a quotation. */
export type QuotationInput = {
  count: number;
  number: string;
  status: QuotationStatus;
  clientId: string | null;
  clientName: string;
  clientAddress: string;
  quoteDate: string | null;
  items: QuotationItem[];
  vat: boolean;
  terms: string;
};

/** 102 quotations existed before this system, so the first one made here is 103. */
export const QUOTATIONS_BEFORE_SYSTEM = 102;

export const DEFAULT_QUOTATION_TERMS =
  "All rates quoted are valid for 15 days\n50% advance and 50% on completion";
