export type InvoiceStatus = "draft" | "issued";
export type InvoiceStage = "advance" | "final";

/**
 * One line of work on an invoice. `percent` is a printed label from the
 * template (usually 100%) and never changes any sum; `null` prints blank.
 */
export interface InvoiceLine {
  service: string;
  description: string;
  floor: string;
  percent: number | null;
  amount: number;
}

export interface Invoice {
  id: string;
  /** The running count across ALL clients. 117 existed before this system. */
  count: number;
  /** The full number as printed, e.g. TW9Y-STAY-118. */
  number: string;
  status: InvoiceStatus;

  /** Which saved client it was written for. Kept if the client is later deleted. */
  clientId: string | null;
  /** A copy of the client's details as they were, frozen onto this invoice. */
  clientName: string;
  clientAddress: string;
  clientTrn: string;

  /** The quotation this invoice was created from, if any. */
  quotationId: string | null;

  project: string;
  subject: string;
  poNumber: string;
  /** ISO date (yyyy-mm-dd) or null for a draft that has no date yet. */
  issueDate: string | null;
  dueDate: string | null;

  lines: InvoiceLine[];
  vat: boolean;
  stage: InvoiceStage;
  advancePercent: number;
  terms: string;

  createdAt: string;
  updatedAt: string;
}

/** The fields the portfolio manager can write for an invoice. */
export type InvoiceInput = {
  count: number;
  number: string;
  status: InvoiceStatus;
  clientId: string | null;
  clientName: string;
  clientAddress: string;
  clientTrn: string;
  quotationId: string | null;
  project: string;
  subject: string;
  poNumber: string;
  issueDate: string | null;
  dueDate: string | null;
  lines: InvoiceLine[];
  vat: boolean;
  stage: InvoiceStage;
  advancePercent: number;
  terms: string;
};

/** 117 invoices existed before this system, so the first one made here is 118. */
export const INVOICES_BEFORE_SYSTEM = 117;

export const DEFAULT_TERMS = "Payment to be received within 14 days";
