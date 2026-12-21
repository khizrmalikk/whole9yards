import { site } from "@/lib/site";

/**
 * The studio's own details, printed on every invoice. Server-only: the
 * private fields live in environment variables that are NOT prefixed
 * NEXT_PUBLIC_, so they never reach the browser except when the signed-in
 * manager page passes them to the invoice preview as props.
 *
 * Never import this from a client component.
 */

export type StudioDetails = {
  name: string;
  /** Contact name as printed, e.g. "Mrs Sana Malik". */
  contactName: string;
  phone: string;
  email: string;
  trn: string;
  iban: string;
  /** Used for both "Payable to" and "Bank details". */
  accountName: string;
};

export function getStudioDetails(): StudioDetails {
  return {
    name: site.name,
    contactName: `Mrs ${site.founder}`,
    phone: site.phone,
    email: site.email,
    trn: (process.env.STUDIO_TRN ?? "").trim(),
    iban: (process.env.STUDIO_IBAN ?? "").trim(),
    accountName: (process.env.STUDIO_ACCOUNT_NAME ?? "").trim(),
  };
}

/** The private details that must be present before an invoice can be issued. */
export function missingStudioDetails(): string[] {
  const studio = getStudioDetails();
  const missing: string[] = [];
  if (!studio.trn) missing.push("STUDIO_TRN");
  if (!studio.iban) missing.push("STUDIO_IBAN");
  if (!studio.accountName) missing.push("STUDIO_ACCOUNT_NAME");
  return missing;
}

/** True when every private detail is set, so an invoice PDF can be produced. */
export function studioReady(): boolean {
  return missingStudioDetails().length === 0;
}

/**
 * A quotation prints only the bank details, not the TRN, so it needs the IBAN
 * and account name set but not the TRN.
 */
export function missingQuotationStudioDetails(): string[] {
  const studio = getStudioDetails();
  const missing: string[] = [];
  if (!studio.iban) missing.push("STUDIO_IBAN");
  if (!studio.accountName) missing.push("STUDIO_ACCOUNT_NAME");
  return missing;
}

/** True when a quotation PDF can be produced. */
export function quotationStudioReady(): boolean {
  return missingQuotationStudioDetails().length === 0;
}
