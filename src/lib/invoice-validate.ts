import type { ClientInput } from "@/types/client";
import {
  DEFAULT_TERMS,
  type InvoiceInput,
  type InvoiceLine,
  type InvoiceStage,
  type InvoiceStatus,
} from "@/types/invoice";
import {
  DEFAULT_QUOTATION_TERMS,
  type QuotationInput,
  type QuotationItem,
  type QuotationStatus,
} from "@/types/quotation";
import {
  CERTIFICATE_LIMITS,
  type CertificateInput,
  type CertificateRoom,
  type CertificateStatus,
} from "@/types/certificate";

/* -------------------------------------------------------------------------- */
/* Small coercers                                                             */
/* -------------------------------------------------------------------------- */

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/** A date as yyyy-mm-dd, or null for anything blank or malformed. */
const isoDate = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const date = new Date(trimmed + "T00:00:00");
  return Number.isNaN(date.getTime()) ? null : trimmed;
};

/** A finite number clamped between min and max; falls back to `fallback`. */
const boundedNumber = (value: unknown, min: number, max: number, fallback: number) => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

/* -------------------------------------------------------------------------- */
/* Clients                                                                    */
/* -------------------------------------------------------------------------- */

/** 2 to 6 letters or digits, stored uppercase. */
export function normalizeCode(value: unknown): string {
  return text(value, 6)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function parseClientInput(
  body: unknown,
): { ok: true; input: ClientInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Nothing was sent." };
  }
  const data = body as Record<string, unknown>;

  const name = text(data.name, 255);
  if (!name) return { ok: false, error: "Add the client's name." };

  const code = normalizeCode(data.code);
  if (code.length < 2 || code.length > 6) {
    return { ok: false, error: "The short code must be 2 to 6 letters or digits." };
  }

  return {
    ok: true,
    input: {
      name,
      code,
      address: text(data.address, 1000),
      trn: text(data.trn, 50),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Invoices                                                                   */
/* -------------------------------------------------------------------------- */

function parseLines(value: unknown): InvoiceLine[] {
  const raw = Array.isArray(value) ? value : [];
  const lines = raw.slice(0, 50).map((item): InvoiceLine => {
    const line = (item ?? {}) as Record<string, unknown>;
    const percentBlank = line.percent === "" || line.percent == null;
    return {
      service: text(line.service, 255),
      description: text(line.description, 500),
      floor: text(line.floor, 50),
      percent: percentBlank ? null : boundedNumber(line.percent, 0, 100, 0),
      amount: boundedNumber(line.amount, 0, 1_000_000_000, 0),
    };
  });
  // There is always at least one line.
  return lines.length > 0 ? lines : [{ service: "", description: "", floor: "", percent: 100, amount: 0 }];
}

export function parseInvoiceInput(
  body: unknown,
): { ok: true; input: InvoiceInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Nothing was sent." };
  }
  const data = body as Record<string, unknown>;

  const number = text(data.number, 100);
  if (!number) return { ok: false, error: "Add an invoice number." };

  const count = Math.round(boundedNumber(data.count, 1, 100_000_000, 0));
  if (count < 1) return { ok: false, error: "The invoice count must be a whole number." };

  const status: InvoiceStatus = data.status === "issued" ? "issued" : "draft";
  const stage: InvoiceStage = data.stage === "final" ? "final" : "advance";

  const clientId =
    typeof data.clientId === "string" && data.clientId.trim() ? data.clientId.trim() : null;
  const quotationId =
    typeof data.quotationId === "string" && data.quotationId.trim()
      ? data.quotationId.trim()
      : null;

  const lines = parseLines(data.lines);

  // An issued invoice needs at least one real amount to bill.
  if (status === "issued" && lines.every((line) => line.amount <= 0)) {
    return { ok: false, error: "Add at least one line with an amount before issuing." };
  }

  const terms = text(data.terms, 500) || DEFAULT_TERMS;

  return {
    ok: true,
    input: {
      count,
      number,
      status,
      clientId,
      clientName: text(data.clientName, 255),
      clientAddress: text(data.clientAddress, 1000),
      clientTrn: text(data.clientTrn, 50),
      quotationId,
      project: text(data.project, 255),
      subject: text(data.subject, 255),
      poNumber: text(data.poNumber, 100),
      issueDate: isoDate(data.issueDate),
      dueDate: isoDate(data.dueDate),
      lines,
      vat: data.vat === undefined ? true : Boolean(data.vat),
      stage,
      advancePercent: boundedNumber(data.advancePercent, 0, 100, 50),
      terms,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Quotations                                                                 */
/* -------------------------------------------------------------------------- */

function parseItems(value: unknown): QuotationItem[] {
  const raw = Array.isArray(value) ? value : [];
  const items = raw.slice(0, 50).map((entry): QuotationItem => {
    const item = (entry ?? {}) as Record<string, unknown>;
    return {
      // Keep internal line breaks (the first line is the title, the rest detail).
      description: text(item.description, 1000),
      qty: Math.round(boundedNumber(item.qty, 0, 1_000_000, 0)),
      price: boundedNumber(item.price, 0, 1_000_000_000, 0),
    };
  });
  // There is always at least one item.
  return items.length > 0 ? items : [{ description: "", qty: 1, price: 0 }];
}

export function parseQuotationInput(
  body: unknown,
): { ok: true; input: QuotationInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Nothing was sent." };
  }
  const data = body as Record<string, unknown>;

  const number = text(data.number, 100);
  if (!number) return { ok: false, error: "Add a quotation number." };

  const count = Math.round(boundedNumber(data.count, 1, 100_000_000, 0));
  if (count < 1) return { ok: false, error: "The quotation count must be a whole number." };

  const status: QuotationStatus = data.status === "issued" ? "issued" : "draft";

  const clientId =
    typeof data.clientId === "string" && data.clientId.trim() ? data.clientId.trim() : null;

  const items = parseItems(data.items);

  // An issued quotation needs at least one priced item.
  if (status === "issued" && items.every((item) => item.qty * item.price <= 0)) {
    return { ok: false, error: "Add at least one item with a price before issuing." };
  }

  const terms = text(data.terms, 2000) || DEFAULT_QUOTATION_TERMS;

  return {
    ok: true,
    input: {
      count,
      number,
      status,
      clientId,
      clientName: text(data.clientName, 255),
      clientAddress: text(data.clientAddress, 1000),
      quoteDate: isoDate(data.quoteDate),
      items,
      vat: data.vat === undefined ? true : Boolean(data.vat),
      terms,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Certificates                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Photo URLs are untrusted input: the PDF route fetches them on the server, so
 * only accept https links on Vercel Blob's public host and drop everything
 * else. The number is capped so one certificate can never pull in dozens of
 * remote images.
 */
const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

function parsePhotos(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : [];
  const photos: string[] = [];
  for (const entry of raw) {
    if (photos.length >= CERTIFICATE_LIMITS.maxPhotos) break;
    if (typeof entry !== "string") continue;
    const url = entry.trim();
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:" && parsed.hostname.endsWith(BLOB_HOST_SUFFIX)) {
        photos.push(url);
      }
    } catch {
      // Not a URL: ignore it.
    }
  }
  return photos;
}

function parseRooms(value: unknown): CertificateRoom[] {
  const raw = Array.isArray(value) ? value : [];
  const rooms = raw.slice(0, CERTIFICATE_LIMITS.maxRooms).map((rawRoom): CertificateRoom => {
    const room = (rawRoom ?? {}) as Record<string, unknown>;
    const rawItems = Array.isArray(room.items) ? room.items : [];
    const items = rawItems.slice(0, CERTIFICATE_LIMITS.maxItemsPerRoom).map((rawItem) => {
      const item = (rawItem ?? {}) as Record<string, unknown>;
      // Quantity is text: a number, or words such as "Lump sum". Default "1".
      return {
        description: text(item.description, 300),
        qty: text(item.qty, 60) || "1",
      };
    });
    return {
      name: text(room.name, 120),
      // Every room keeps at least one item.
      items: items.length > 0 ? items : [{ description: "", qty: "1" }],
    };
  });
  // There is always at least one room.
  return rooms.length > 0 ? rooms : [{ name: "", items: [{ description: "", qty: "1" }] }];
}

export function parseCertificateInput(
  body: unknown,
): { ok: true; input: CertificateInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Nothing was sent." };
  }
  const data = body as Record<string, unknown>;

  const status: CertificateStatus = data.status === "issued" ? "issued" : "draft";

  const clientId =
    typeof data.clientId === "string" && data.clientId.trim() ? data.clientId.trim() : null;
  const invoiceId =
    typeof data.invoiceId === "string" && data.invoiceId.trim() ? data.invoiceId.trim() : null;

  return {
    ok: true,
    input: {
      status,
      clientId,
      clientName: text(data.clientName, 255),
      project: text(data.project, 255),
      poRef: text(data.poRef, 100),
      scope: text(data.scope, 500),
      completionDate: isoDate(data.completionDate),
      rooms: parseRooms(data.rooms),
      photos: parsePhotos(data.photos),
      invoiceId,
    },
  };
}
