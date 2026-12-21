# Handoff: quotations in the portfolio manager

## Overview

The studio owner (Sana) makes each quotation by hand in a design tool. This adds a **Quotations** section to the portfolio manager at `/portfolio-manager`, next to the invoices and clients sections that are already built:

- Write a quotation from a form, see it as it will print, download it as a PDF, and find past quotations again.
- Turn an issued quotation into an invoice with one click.

Three screens are designed:

| Screen | Design file |
| --- | --- |
| Quotations list | `design/Quotations.dc.html` |
| New / edit quotation | `design/QuoteNew.dc.html` |
| The quotation itself (A4) | `design/QuotePaper.dc.html` |

The quotation holds the same content as the one she sends today. Only the look changed: it now matches the invoice, with the W9Y logo, the same header band and a plain item table.

## About the design files

The `.dc.html` files are **design references built in HTML**, not production code. They need the design canvas runtime, so read them as a spec:

- Markup is inside `<x-dc>`, with every static style inline on its element.
- The `class Component` at the bottom is the logic. `{{ }}` are holes filled from `renderVals()`, `<sc-for>` is a loop, `<sc-if>` a conditional, `<dc-import>` mounts another design file.
- `QuoteNew.dc.html` mounts `QuotePaper.dc.html` at 68% scale as its live preview.
- The studio's IBAN is replaced with the placeholder `[STUDIO IBAN]`.

## Fidelity

**High-fidelity.** Layout, type, colours, wording and the calculation rules are final.

## Build on what exists

Invoices and clients are already in the repo (commit `028b305`). Quotations are the same kind of thing, so **mirror that code rather than inventing a second pattern**:

| Already built | Quotation equivalent |
| --- | --- |
| `src/types/invoice.ts` | `src/types/quotation.ts` |
| `src/lib/invoices.ts` (service-role only, `.data/` fallback) | `src/lib/quotations.ts` |
| `src/lib/invoice-math.ts` (`money`, `longDate`, `shortDate`) | Reuse `money` and `shortDate`. Add the quotation totals here or in `quotation-math.ts` |
| `src/lib/invoice-validate.ts` | `parseQuotationInput` |
| `src/lib/invoice-paper.ts` | `quotationToPaperData` |
| `src/components/manager/InvoicesManager.tsx` | `QuotationsManager.tsx` |
| `src/components/manager/InvoiceEditor.tsx` | `QuotationEditor.tsx` |
| `src/components/manager/InvoicePaper.tsx` | `QuotationPaper.tsx` |
| `src/components/manager/invoice-pdf.tsx` | `quotation-pdf.tsx`. Share `registerFonts` and `Monogram` instead of copying them |
| `src/app/api/invoices/**` | `src/app/api/quotations/**` |
| `supabase-invoices.sql` | `supabase-quotations.sql` (in this folder; move it to the repo root) |

Also:

- `Manager.tsx`: add `"quotations"` to `View`. The tabs read **Projects, Gallery, Quotations, Invoices, Clients**.
- `portfolio-manager/page.tsx`: load quotations on the server and pass them in, as it does invoices.
- Clients are shared. The quotation form uses the same saved clients as the invoice form, and "Add a new client" goes to the Clients tab.
- `StudioDetails` already has what the quotation prints. A quotation needs `accountName` and `iban` only, not the TRN.

## Screens

### Quotations list

Heading "Quotations", one line of help, and a "New quotation" pill. A search field (client, item or number) and a status filter: All, Issued, Drafts. Then a table on a white card:

| Column | Content |
| --- | --- |
| Quotation | "Quotation 103" in medium weight, opens the quotation. Second line: "Issued" or "Draft". Once invoices have been created from it, the second line reads "Invoiced as TW9Y-STAY-118" (list every invoice number, comma separated). |
| Client | Client name |
| For | The first line of the first item, in smoke |
| Date | "26 Oct 2026", or "Not issued" for a draft |
| Grand total | Right-aligned, tabular figures |
| Actions | Download PDF, Duplicate, Edit, then a "Create invoice" pill on issued quotations only |

Newest first. Empty state in the style of the Invoices empty state. On phones use the same wrapped row layout the Invoices list uses.

### New / edit quotation

"All quotations" back link, heading "New quotation" (or "Quotation 103" when editing). Two columns that wrap on narrow screens.

**Left, the form**, as four white cards:

1. **Client.** A select of saved clients labelled "Prepared for", with an "Add a new client" link. Once chosen, a quiet panel shows the client's address.
2. **Details.** Quotation number and Date.
3. **Items.** One or more items. Each has an Item description (a two-row text area), Quantity, Price in AED, a read-only Total, and a remove button. "Add another item" below. There is always at least one item.
4. **Total and terms.** "Add 5% VAT" checkbox, on by default. A Terms and conditions text area with the help line "One term per line. Each line prints as its own point." Then a live summary: Subtotal, VAT 5%, Grand total.

Below the cards: "Save draft" and "Download PDF".

**Right, the preview**, sticky: the A4 quotation at 68% scale, updating on every keystroke.

### The quotation (A4, 794 × 1123 px at 96 dpi)

Top to bottom:

1. **Header band**, identical to the invoice's, with the title "Quotation".
2. **Three facts in a row**, each a small smoke label over a 15px medium value: "Quotation no." (130px wide), "Date" (170px wide), "Prepared for" (the rest). Under the client name, the client's address in smoke.
3. **Items table.** Item description 52%, Qty 10%, Price 19%, Total 19%. The three number columns are right-aligned. The first line of a description prints in medium weight, any further lines below it in smoke.
4. **Bottom block**, pinned above the footer. Left: "Terms and conditions" as a bulleted list, then "Payable to" and "Bank details" with the IBAN. Right (300px): Subtotal, VAT 5%, then "Grand total" in a limewash box at 17px. Below it, **84px of clear space** and a rule labelled "Authorised signatory".
5. **Footer band**: phone, email and `thew9y.com`, spread across the width.

The signature and company stamp are added by the owner after she downloads the PDF. Do not draw a signature, a stamp or a placeholder for either. Just keep the clear space above the rule.

## Rules

```
line total  = quantity × price
subtotal    = sum of line totals
vat         = subtotal × 5%          (0 when VAT is off)
grand total = subtotal + vat
```

- **Check against her real quotation:** one item, quantity 1, price 22,000, VAT on, gives subtotal AED 22,000.00, VAT AED 1,100.00, grand total AED 23,100.00.
- **Money** uses the invoice's `money()`: `AED 22,000.00`.
- **Date** prints as "26 October 2026" (no weekday, unlike the invoice). The list uses `shortDate`.
- **Terms** are stored as one text value. Split on line breaks, trim, and drop empty lines to get the bullets. Default: "All rates quoted are valid for 15 days" and "50% advance and 50% on completion".
- **Quantity** is a whole number of 0 or more. Price is 0 or more, to two decimals.
- There is no amount in words, no TRN and no due date on a quotation.

### Quotation numbers

- Quotations have **their own running count**, separate from the invoice count.
- **102 quotations existed before this system, so the first one made here is 103.** Keep 102 as a named constant, like `INVOICES_BEFORE_SYSTEM`.
- Suggested count = the highest count among saved quotations (or 102 if there are none) plus 1.
- The printed number is the count padded to three digits: `103`. Earlier ones look like `096`.
- The number does not depend on the client. The field stays editable. Reject a number or count that is already used, with a clear message.
- A draft keeps the number it was saved with. Only drafts can be deleted.

## Create invoice from a quotation

"Create invoice" on an issued quotation switches to the Invoices tab and opens the invoice editor **prefilled and unsaved**. Nothing is written until she saves or downloads, exactly like a new invoice. It follows the route that already exists for "New invoice" from the Clients tab (`pendingClientForInvoice` in `Manager.tsx`, `prefillClientId` in `InvoiceEditor`): add an equivalent for a quotation.

What carries over:

| Invoice field | Value |
| --- | --- |
| Client | The quotation's saved client, if it still exists, so the TRN and code come from the client record. Otherwise the name and address frozen on the quotation, with the TRN blank. |
| Invoice number | The normal suggestion: `TW9Y-{CLIENT CODE}-{next invoice count}` |
| Lines | One per quotation item. Service = the first line of the description. Description = the remaining lines, joined with ", ". Floor blank. Percentage payment 100. Amount = quantity × price. |
| VAT | Same as the quotation |
| Stage and advance % | Advance, 50, as for any new invoice. She changes it to Final for the second invoice. |
| Dates, subject, project, PO number, terms | The same defaults as any new invoice. The quotation's terms do **not** carry over. |

Also:

- Save the quotation's id on the invoice (`quotation_id`, added by the SQL file; add `quotationId` to `Invoice` and `InvoiceInput`).
- In the invoice editor, when it was started from a quotation, show one quiet line under the heading: "From quotation 103".
- A quotation can have more than one invoice (the advance, then the final), so the button stays after the first. The list's second line shows which invoices exist.
- Deleting an invoice or a draft quotation never deletes the other.

## Data and routes

Run `supabase-quotations.sql` after `supabase-invoices.sql`. It creates `quotations` and adds `quotation_id` to `invoices`.

- A quotation stores a **copy** of the client's name and address.
- Items are a JSON array on the quotation.
- Status is `draft` or `issued`. "Save draft" saves as draft. "Download PDF" saves as issued, then downloads.

Routes, all requiring `isAuthenticated()`:

```
GET  POST            /api/quotations
GET  PUT  DELETE     /api/quotations/[id]
GET                  /api/quotations/[id]/pdf
```

The PDF is rendered on the server with `@react-pdf/renderer`, as the invoice PDF is, recalculated from the saved quotation. File name: `Quotation-103.pdf`. If `STUDIO_IBAN` or `STUDIO_ACCOUNT_NAME` is missing, show the same kind of notice the Invoices tab shows and disable Download PDF.

## Security

Same rules as invoices, and they matter just as much here:

- Every route checks `isAuthenticated()` first, including the PDF route. Do not weaken `auth.ts`, the two-factor sign-in or any existing route.
- `quotations` has row level security on with no policies. Use `SUPABASE_SERVICE_ROLE_KEY` only, with no fallback to the public anon key.
- Nothing about quotations is rendered on the public site, cached with public cache tags, or added to the sitemap.
- Validate and trim every field on the server. Never trust totals sent by the browser.
- The IBAN and account name stay in environment variables. Do not write them into any committed file.

## Checks before you finish

1. `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
2. The real quotation reproduces exactly: figures as in "Rules".
3. With no quotations saved, a new one suggests 103. After saving it, the next suggests 104.
4. The form summary, the preview and the PDF show the same figures, with VAT on and off.
5. Create invoice opens a prefilled, unsaved invoice. After saving it, the quotation's row names that invoice. The invoice count still runs on from the invoices, not the quotations.
6. Editing a client does not change a quotation already saved for them.
7. Signed out, every new route returns 401 and the PDF route returns no file.
8. Invoices and clients still work as before.
9. The new screens work at 390px wide with no sideways scroll.
10. Do not commit or push unless asked.

## Open item for the owner (not for you to solve)

- Run `supabase-quotations.sql` in Supabase. No new environment variables are needed.

## Files in this folder

```
README.md                    This document
supabase-quotations.sql      The quotations table, and quotation_id on invoices
design/Quotations.dc.html    Quotations list
design/QuoteNew.dc.html      New / edit quotation, with live preview
design/QuotePaper.dc.html    The A4 quotation
```

Design canvas: https://claude.ai/artifact/HaiYnbV21uMk1NvohwPu7F
