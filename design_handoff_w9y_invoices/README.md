# Handoff: invoices and clients in the portfolio manager

## Overview

The studio owner (Sana) currently makes each tax invoice by hand in an Excel file. This adds two sections to the existing portfolio manager at `/portfolio-manager`:

- **Invoices**: write an invoice from a form, see it as it will print, download it as a PDF, and find past invoices again.
- **Clients**: save a client once, then pick them on later invoices so their details fill in.

Four screens are designed:

| Screen | Design file |
| --- | --- |
| Invoices list | `design/Invoices.dc.html` |
| New / edit invoice | `design/InvoiceNew.dc.html` |
| Clients | `design/Clients.dc.html` |
| The invoice itself (A4) | `design/InvoicePaper.dc.html` |

The invoice follows the owner's Excel template field for field. Only the look changed: the new W9Y logo, the site's typeface and colours, no blue band.

## About the design files

The `.dc.html` files are **design references built in HTML**, not production code. They need the design canvas runtime, so read them as a spec:

- Markup is inside `<x-dc>`, with every static style inline on its element.
- The `class Component` at the bottom is the logic. `{{ }}` are holes filled from `renderVals()`, `<sc-for>` is a loop, `<sc-if>` a conditional, `<dc-import>` mounts another design file.
- `InvoiceNew.dc.html` mounts `InvoicePaper.dc.html` at 68% scale as its live preview.
- **Private values are replaced with placeholders** in these copies: `[STUDIO TRN]`, `[STUDIO IBAN]`, `[CLIENT TRN]`. See "Studio details" below.

## Fidelity

**High-fidelity.** Layout, type, colours, wording and the calculation rules are final.

## Where this plugs in

Everything below already exists on the `redesign` branch. Extend it, do not restructure it.

- `src/components/manager/Manager.tsx` holds a `view` state (`"projects" | "gallery"`) switched by a `Segmented` control at the top of `<main>`. Add `"invoices"` and `"clients"`. The four tabs read: Projects, Gallery, Invoices, Clients.
- `src/app/portfolio-manager/page.tsx` loads data on the server after the login check and passes it in. Load clients and invoices the same way.
- `src/lib/gallery.ts` is the pattern for data access (Supabase, or a JSON file in `.data/` when no database is set). Follow it for `src/lib/clients.ts` and `src/lib/invoices.ts`, with the one difference under "Security".
- `src/app/api/gallery/` is the pattern for route handlers: check `isAuthenticated()` first, parse the untrusted body into a clean object, return JSON errors with a human message.
- `src/components/manager/ui.tsx` has `api()`, toasts, `ConfirmDialog`, `Field`, `buttonStyles`, `inputStyles`. Use them.
- `src/components/site/Logo.tsx` has `LogoMark` (the W9Y monogram used on the invoice).
- Design tokens are in `src/app/globals.css` and described in `design_handoff_w9y_redesign/README.md`.

## Screens

### Invoices list

Heading "Invoices", one line of help, and a "New invoice" pill. A search field (client, project or number) and a status filter: All, Issued, Drafts. Then a table on a white card (radius 24):

| Column | Content |
| --- | --- |
| Invoice | Number in medium weight, opens the invoice. Second line: "Advance, 50%", "Final, 50%" or "Draft". |
| Client | Client name |
| Project | Project name, in smoke |
| Issued | Date as "19 Dec 2026", or "Not issued" for a draft |
| Amount due | Right-aligned, tabular figures |
| Actions | Download PDF, Duplicate (opens a new invoice prefilled from this one, with a fresh number and today's date), Edit |

Newest first. Empty state: an invitation to write the first invoice, in the style of the Projects empty state. On phones use the wrapped row layout the Projects list uses, not a sideways-scrolling table.

### New / edit invoice

"All invoices" back link, heading "New invoice" (or the invoice number when editing). Two columns that wrap on narrow screens:

**Left, the form**, as four white cards:

1. **Client.** A select of saved clients, with an "Add a new client" link to the Clients tab. Once chosen, a quiet panel shows the client's address and TRN.
2. **Details.** Invoice number, Project name, Date of issue, Due date, Subject, PO number (optional). Under them one line: "Your TRN, …, is printed on every invoice."
3. **Work and amount.** One or more lines. Each line: Service, Description, Floor, Payment %, Amount in AED, and a remove button. "Add another line" below. There is always at least one line.
4. **Payment.** "This invoice is for the" Advance / Final (two large radio buttons). Advance % field. "Add 5% VAT" checkbox, on by default. Terms field. Then a live summary: Subtotal, VAT 5%, Total, and the amount due now in larger type.

Below the cards: "Save draft" and "Download PDF".

**Right, the preview**, sticky: the A4 invoice at 68% scale on a `#e6e4dd` panel, updating on every keystroke.

### Clients

Heading "Clients" with a count. Left: a table of saved clients (Client, Code, Address, TRN), with a "New invoice" link under each name. Right: an "Add a client" card with Client name, Short code, Address and Client's TRN, and a "Save client" pill.

Not drawn but required: clicking a client's name loads them into the same card for editing (title "Edit client", buttons "Save changes" and "Delete client"). Deleting asks for confirmation and never touches their past invoices.

### The invoice (A4, 794 × 1123 px at 96 dpi)

Top to bottom:

1. **Header band** (limewash `#efeee9`, full width). Left: W9Y monogram 36px tall, then "Tax Invoice" at 46px, weight 300. Right, right-aligned: "The Whole 9 Yards" (16px, medium), Mrs Sana Malik, phone, email.
2. **Two columns.** "Invoice details": Invoice #, Date of issue, Due date, Subject, Project, PO number, TRN (the studio's). "Bill to": client name (15px, medium), Address, TRN (the client's). Empty values print as an em dash.
3. **Lines table.** Service, Description, Floor, Percentage payment, Amount (right-aligned). Header has a 1px ink rule under it, rows a 1px stone rule.
4. **Bottom block**, pinned above the footer. Left: Terms, "Payable to", "Bank details", IBAN, then "Payment to be received" with the amount in words. Right (300px): Subtotal, VAT 5%, Total (ink rule above), "Advance received N%" on a final invoice, then the amount due in a limewash box at 17px. Under it a signature rule labelled "Authorised signatory".
5. **Footer band** (limewash): "thew9y.com" left, "Dubai, United Arab Emirates" right.

Page margins are 56px left and right. Body text is 13px, small labels 12px. About six one-line items fit on the page. If there are more, let the bottom block move to a second page rather than shrinking the type.

## Invoice rules

These are the template's own formulas. Put them in one pure module (suggested: `src/lib/invoice-math.ts`) and use it for the form summary, the preview and the PDF, so the three can never disagree.

```
subtotal = sum of line amounts
vat      = subtotal × 5%            (0 when VAT is off)
total    = subtotal + vat
advance  = total × advance% / 100
```

| Stage | Rows shown under Total | Amount due | Label |
| --- | --- | --- | --- |
| Advance | none | `advance` | "Advance due 50%" |
| Final, advance above 0% | "Advance received 50%" = `advance` | `total − advance` | "Balance due 50%" (100 minus the advance) |
| Final, advance 0% | none | `total` | "Total due" |

- **Check against the template:** one line of AED 24,000, VAT on, Final, 50% gives subtotal 24,000.00, VAT 1,200.00, total 25,200.00, advance received 12,600.00, balance due 12,600.00.
- **Money** is AED with two decimals and thousands separators: `AED 12,600.00`. Round to fils (two decimals) at each printed figure.
- **Amount in words** is the amount due, in capitals, ending "DIRHAMS ONLY": `TWELVE THOUSAND SIX HUNDRED DIRHAMS ONLY`. With fils: `… DIRHAMS AND FIFTY FILS ONLY`. A working version is in `InvoicePaper.dc.html` (`inWords`).
- **Dates** print long: "Saturday, 19 December 2026". The list uses "19 Dec 2026".
- **Due date** defaults to the issue date plus 14 days and stays editable.
- **Percentage payment** on a line is a printed label from the template (usually 100%). It does not change any sum.

### Invoice numbers

Format: `TW9Y-{CLIENT CODE}-{COUNT}`, for example `TW9Y-STAY-118`.

- The count is **one running number across all clients**. It is simply how many invoices the studio has issued. It is not per client.
- 117 invoices existed before this system, so the first one made here is 118.
- Suggested count = the highest count among saved invoices (or 117 if there are none) plus 1. Keep 117 as a named constant, not a magic number.
- Choosing a client only changes the code in the middle. The number field stays editable. Reject a number or count that is already used, with a clear message.
- A draft keeps the number it was saved with. Only drafts can be deleted.

## Data

Run `supabase-invoices.sql` from this folder (move it to the repo root beside the other SQL files). It creates `clients` and `invoices`.

- An invoice stores a **copy** of the client's name, address and TRN, so editing or deleting a client never changes an old invoice.
- Lines are a JSON array on the invoice.
- Status is `draft` or `issued`. "Save draft" saves as draft. "Download PDF" saves as issued, then downloads.
- Client code: 2 to 6 letters or digits, stored uppercase, unique. The form suggests one from the first word of the name and lets it be changed.

Suggested routes, all requiring `isAuthenticated()`:

```
GET  POST            /api/clients
PUT  DELETE          /api/clients/[id]
GET  POST            /api/invoices
GET  PUT  DELETE     /api/invoices/[id]
GET                  /api/invoices/[id]/pdf
```

## The PDF

The download must be a real PDF file from one click, named after the invoice number (`TW9Y-STAY-118.pdf`), not the browser's print dialog.

Suggested approach: render it on the server in `/api/invoices/[id]/pdf` with `@react-pdf/renderer`, registering the Neue Haas TTFs from `public/fonts` and drawing the monogram from the paths in `Logo.tsx`. Check the library's current documentation for React 19 and Next.js 15 support before installing, and say so if another approach fits better. Whatever is used:

- The PDF must match the on-screen preview. Build the preview as a normal React component from `InvoicePaper.dc.html`, and keep every number and label coming from the shared rules module.
- A4 portrait, text selectable (not an image of the page).
- Recalculate on the server from the saved invoice. Never trust totals sent by the browser.

## Studio details

The studio's own details print on every invoice:

| Detail | Source |
| --- | --- |
| Name, contact name, phone, email | `src/lib/site.ts` (contact prints as "Mrs Sana Malik") |
| TRN | `STUDIO_TRN` |
| IBAN | `STUDIO_IBAN` |
| Account name, used for both "Payable to" and "Bank details" | `STUDIO_ACCOUNT_NAME` (THE WHOLE NINE YARDS FOR DESIGN SERVICES) |

Add a server-only `src/lib/studio.ts` that reads these. Do not prefix them `NEXT_PUBLIC_` and do not write the real values into any committed file. The signed-in manager page can pass them to the preview as props. If one is missing, show a notice in the Invoices tab (like the existing "Photo uploads are off" notice) and disable Download PDF.

## Security

- Every route above checks `isAuthenticated()` before anything else, including the PDF route.
- `clients` and `invoices` have row level security on with **no policies**. Unlike `gallery.ts`, the data layer for these two must use `SUPABASE_SERVICE_ROLE_KEY` only and must **not** fall back to the public anon key. With no service-role key, show a notice and keep the local `.data/` fallback for development only.
- Nothing about invoices or clients is ever rendered on the public site, cached with the public cache tags, or added to the sitemap.
- Validate and trim every field on the server. Amounts and percentages are numbers within sane bounds (percent 0 to 100, amounts not negative).

## Checks before you finish

1. `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
2. The template example reproduces exactly: figures as in "Invoice rules", words `TWELVE THOUSAND SIX HUNDRED DIRHAMS ONLY`.
3. Advance, Final and Final at 0% each show the right rows and label, in the form summary, the preview and the PDF.
4. With no invoices saved, a new invoice suggests count 118. After saving it, the next suggests 119, whichever client is chosen.
5. Editing a client does not change an invoice already saved for them.
6. Signed out, every new route returns 401 and the PDF route returns no file.
7. The new screens work at 390px wide with no sideways scroll.
8. Do not commit or push unless asked.

## Open items for the owner (not for you to solve)

- Add `STUDIO_TRN`, `STUDIO_IBAN` and `STUDIO_ACCOUNT_NAME` to `.env.local` and to Vercel.
- `SUPABASE_SERVICE_ROLE_KEY` is now required, not just recommended.
- Run `supabase-invoices.sql` in Supabase.
- The first client to add is Stay by Latinem (code STAY).

## Files in this folder

```
README.md                    This document
supabase-invoices.sql        Tables for clients and invoices
design/Invoices.dc.html      Invoices list
design/InvoiceNew.dc.html    New / edit invoice, with live preview
design/Clients.dc.html       Clients
design/InvoicePaper.dc.html  The A4 invoice
```

Design canvas: https://claude.ai/artifact/HaiYnbV21uMk1NvohwPu7F
