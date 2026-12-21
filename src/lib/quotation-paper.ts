import type { Quotation, QuotationItem } from "@/types/quotation";

/**
 * The exact shape the quotation sheet (QuotationPaper) draws. Both the live
 * preview in the editor and the server-rendered PDF build one of these, so the
 * two always show the same fields. The figures come from quotation-math.
 */
export type QuotationPaperData = {
  number: string;
  quoteDate: string | null;
  clientName: string;
  clientAddress: string;
  items: QuotationItem[];
  vat: boolean;
  terms: string;
};

/** Build the sheet data from a saved quotation (used by the PDF route). */
export function quotationToPaperData(quotation: Quotation): QuotationPaperData {
  return {
    number: quotation.number,
    quoteDate: quotation.quoteDate,
    clientName: quotation.clientName,
    clientAddress: quotation.clientAddress,
    items: quotation.items,
    vat: quotation.vat,
    terms: quotation.terms,
  };
}
