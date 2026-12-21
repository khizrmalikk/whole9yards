import type { Invoice, InvoiceLine, InvoiceStage } from "@/types/invoice";

/**
 * The exact shape the invoice sheet (InvoicePaper) draws. Both the live
 * preview in the editor and the server-rendered PDF build one of these, so
 * the two always show the same fields. The figures themselves come from
 * lib/invoice-math.ts, never from here.
 */
export type InvoicePaperData = {
  number: string;
  issueDate: string | null;
  dueDate: string | null;
  subject: string;
  project: string;
  poNumber: string;
  clientName: string;
  clientAddress: string;
  clientTrn: string;
  lines: InvoiceLine[];
  vat: boolean;
  stage: InvoiceStage;
  advancePercent: number;
  terms: string;
};

/** Build the sheet data from a saved invoice (used by the PDF route). */
export function invoiceToPaperData(invoice: Invoice): InvoicePaperData {
  return {
    number: invoice.number,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    subject: invoice.subject,
    project: invoice.project,
    poNumber: invoice.poNumber,
    clientName: invoice.clientName,
    clientAddress: invoice.clientAddress,
    clientTrn: invoice.clientTrn,
    lines: invoice.lines,
    vat: invoice.vat,
    stage: invoice.stage,
    advancePercent: invoice.advancePercent,
    terms: invoice.terms,
  };
}
