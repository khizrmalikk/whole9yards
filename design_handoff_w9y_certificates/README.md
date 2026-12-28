# Handoff: certificates of completion in the portfolio manager

## Overview

When a project is finished, the studio owner (Sana) sends the client a certificate of completion: what was delivered room by room, photos of the finished space, and a sign-off for both sides. She makes each one by hand today. This adds a **Certificates** section to the portfolio manager at `/portfolio-manager`, next to quotations, invoices and clients, which are already built:

- Write a certificate from a form, see it as it will print, download it as a PDF, and find past ones again.
- Start a certificate from an invoice with one click.

Screens designed:

| Screen | Design file |
| --- | --- |
| Certificates list | `design/Certificates.dc.html` |
| New / edit certificate | `design/CertNew.dc.html` |
| Certificate page 1: details and inventory (A4) | `design/CertPaper.dc.html` |
| Certificate photo page (A4) | `design/CertPhotos.dc.html` |
| Certificate last page: sign-off (A4) | `design/CertSign.dc.html` |
| Invoices list, with the new "Create certificate" button | `design/Invoices.dc.html` |

The certificate keeps the content and wording of the one she sends today. Only the look changed, to match the invoice and quotation.

## About the design files

The `.dc.html` files are **design references built in HTML**, not production code. They need the design canvas runtime, so read them as a spec:

- Markup is inside `<x-dc>`, with every static style inline on its element.
- The `class Component` at the bottom is the logic. `{{ }}` are holes filled from `renderVals()`, `<sc-for>` is a loop, `<sc-if>` a conditional, `<dc-import>` mounts another design file.
- `CertNew.dc.html` mounts the three paper files at 68% scale as its live preview.
- The example in the design is a real certificate (Apt 913 C CREST). The photos are the studio's three stock shots standing in for project photos.

## Fidelity

**High-fidelity.** Layout, type, colours and wording are final.

## Build on what exists

Quotations (commit `2658cc7`) are the closest thing already in the repo. **Mirror that code rather than inventing another pattern:**

| Already built | Certificate equivalent |
| --- | --- |
| `src/types/quotation.ts` | `src/types/certificate.ts` |
| `src/lib/quotations.ts` (service-role only, `.data/` fallback) | `src/lib/certificates.ts` |
| `parseQuotationInput` in `src/lib/invoice-validate.ts` | `parseCertificateInput` |
| `src/lib/quotation-paper.ts` | `certificate-paper.ts` |
| `QuotationsManager.tsx`, `QuotationEditor.tsx`, `QuotationPaper.tsx` | `CertificatesManager.tsx`, `CertificateEditor.tsx`, `CertificatePaper.tsx` |
| `quotation-pdf.tsx`, using `pdf-shared.tsx` | `certificate-pdf.tsx`, using the same shared fonts, colours and `Monogram` |
| `src/app/api/quotations/**` | `src/app/api/certificates/**` |
| `supabase-quotations.sql` | `supabase-certificates.sql` (in this folder; move it to the repo root) |
| Photo upload in `ProjectEditor.tsx` (`uploadImage`, `inBatches`, pending tiles, drag to reorder) | The same, in the certificate editor |

Also:

- `Manager.tsx`: add `"certificates"` to `View`. The tabs read **Projects, Gallery, Quotations, Invoices, Certificates, Clients**.
- `portfolio-manager/page.tsx`: load certificates on the server and pass them in.
- Clients are shared with invoices and quotations.
- Dates use `longDate`-style formatting without the weekday, as the quotation does: "10 November 2025". The list uses `shortDate`.

## Screens

### Certificates list

Heading "Certificates", one line of help, and a "New certificate" pill. A search field (client, project or PO) and a status filter: All, Issued, Drafts. Then a table on a white card:

| Column | Content |
| --- | --- |
| Project | Project name in medium weight, opens the certificate. Second line: "Issued" or "Draft". |
| Client | Client name |
| PO ref. no. | In smoke. Blank prints as an em dash. |
| Inventory | "2 rooms, 29 items", in smoke |
| Completed | "10 Nov 2025", or "Not issued" for a draft |
| Actions | Download PDF, Duplicate, Edit |

Certificates have **no number**. They are identified by project name. Newest first. Duplicate opens a new certificate with the same rooms and items, and no photos, which is the quick way to start a similar apartment. Empty state and phone layout as for the Quotations list.

### New / edit certificate

"All certificates" back link, heading "New certificate" (or the project name when editing). Two columns that wrap on narrow screens.

**Left, the form**, as four white cards:

1. **Client.** A select of saved clients labelled "Customer name", with an "Add a new client" link.
2. **Project.** Project name, PO ref. no. (optional), Scope of work (full width), Date of completion. Scope of work fills itself in as "Interior Design for {project name}" and follows the project name until she edits it by hand.
3. **Rooms and inventory.** A summary line ("2 rooms, 29 items. Items are numbered for you."). Then one block per room: a Room name field with a "Remove room" button, and a row per item with its number, an Item description field, a Quantity field and a remove button. "Add an item" under each room, "Add a room" under the last. There is always at least one room, and at least one item in each room.
4. **Photos.** A summary line ("6 photos, on 1 page."), the same drop zone as the project editor, then a five-across grid of portrait thumbnails, each with its position number and a remove button. Help line: "Drag a photo to change its place. Six fit on each page."

Below the cards: "Save draft" and "Download PDF".

**Right, the preview**: every page of the certificate, stacked, each at 68% scale with a small label above it, updating on every keystroke. It is **not** sticky, because it is several pages tall.

### The certificate (A4 pages, 794 × 1123 px at 96 dpi)

**Page 1: details and inventory**

1. **Header band**, as on the invoice, with the title "Certificate of Completion" at 40px.
2. **Opening statement** at 15px: "All the interior design work assigned as per the terms for **{project name}** is now completed. We hereby confirm that the quality of work meets the criteria as per your need." Only the project name is medium weight.
3. **Project details** in two columns. Left: Customer name, Project name, Date of completion. Right: PO ref. no., Scope of work.
4. **Inventory**, two tables side by side, one per room. Each has the heading "{Room name} inventory" and three columns: No. (11%), Item description (67%), Qty (22%, right-aligned). Rows are 12.5px with a stone rule under each.
5. **Footer band**: `thew9y.com` left, "Page 1 of 3" right.

**Photo pages**

1. **Running header**: the monogram at 22px on the left, "Certificate of Completion, {project name}" in 12px smoke on the right, a stone rule under both.
2. Heading "Photos" at 28px, on the first photo page only.
3. **A grid of three columns and two rows.** Each tile is 400px tall and the photo fills it, cropped from the centre. Most of her photos are portrait phone shots, which suit this shape.
4. Footer band as page 1.

**Last page: sign-off**

1. Running header as the photo pages.
2. Heading "Acknowledgement" at 28px.
3. "Thank you for choosing our services. We hope the interior design meets your expectations and enhances your living experience in {project name}." Then: "Please sign below to acknowledge the above information."
4. **Two columns.**
   - "We certify the above". Name: The Whole Nine Yards for Design Services. Then **132px of clear space** and a rule labelled "Signature and stamp". Then a rule labelled "Date".
   - "We accept the above". For: {client name}. Then rules labelled "Name", "Signature" and "Date". The two Signature rules and the two Date rules line up across the columns.
5. Footer band.

The signature and company stamp are added by the owner after she downloads the PDF. Do not draw a signature, a stamp or a placeholder for either. Keep the clear space.

## Rules

- **Item numbers are never stored or typed.** They are always 1, 2, 3 by position within each room. Removing or adding an item renumbers the rest. (Her old certificates have gaps in the numbering from deleted rows. That was a mistake, not a feature.)
- **Quantity is text**: a number, or words such as "Lump sum". Print it as typed, trimmed. Default "1".
- **Pages.** Page 1, then one photo page per six photos (none if there are no photos), then the sign-off page. Every footer shows "Page X of Y".
- **Long inventories.** Two rooms of up to about 18 items each fit on page 1. When rooms do not fit, they continue on a following page with the running header, before the photos. Do not shrink the type, and do not split a room's heading from its first rows. In the PDF let the layout wrap. In the on-screen preview show the same pages.
- **The studio's name on the sign-off** is "The Whole Nine Yards for Design Services". It is not a secret (it is on the company stamp). Add it to `src/lib/site.ts` as `legalName` and print it in that casing. The certificate needs **no environment variables**: no IBAN and no TRN.
- **Wording is fixed.** The opening statement, the thank-you note and the sign-off labels are not editable fields.
- Status is `draft` or `issued`. "Save draft" saves as draft. "Download PDF" saves as issued, then downloads. Only drafts can be deleted.

## Photos

- Upload with the existing `uploadImage` from `src/lib/upload-client.ts`, passing the folder `"certificates"`, a few at a time with `inBatches`, with the same progress tiles and error toasts the project editor shows.
- Certificate photos only ever print small (a tile is about 58 × 106 mm). Give `uploadImage` an optional size limit and upload these at **1600px on the longest side**, so an eight-photo PDF stays a few megabytes instead of sixteen. Do not change the size used for portfolio and gallery photos.
- Uploads are JPEG, which `@react-pdf/renderer` can draw. Check its current documentation for image handling and say so if anything differs.
- Photos are stored like project photos: on Vercel Blob with public links that are long and unguessable. The owner has been told. **Never show certificate photos anywhere on the public site**, and never copy them into projects or the gallery.
- Deleting a draft certificate also deletes its photo blobs, as `api/projects/[id]/route.ts` does when a project is deleted. When a photo is removed from a saved certificate, delete that blob too, once the save has succeeded. A duplicate starts with no photos, so two certificates never share a blob.
- If "Photo uploads are off" (no `BLOB_READ_WRITE_TOKEN`), show the same notice the project editor shows. A certificate can be saved and downloaded without photos.

## Create certificate from an invoice

`design/Invoices.dc.html` shows the change to the existing Invoices list: issued invoices get a "Create certificate" pill after the three action icons. Drafts do not. The list's help line gains: "When the work is finished, create its certificate of completion."

It works the way "Create invoice" already works from a quotation (`pendingQuotationForInvoice` in `Manager.tsx`, `fromQuotation` in `InvoiceEditor`): switch to the Certificates tab and open the certificate editor **prefilled and unsaved**.

| Certificate field | Value |
| --- | --- |
| Client | The invoice's saved client if it still exists, otherwise the name frozen on the invoice |
| Project name | The invoice's project |
| PO ref. no. | The invoice's PO number |
| Scope of work | "Interior Design for {project name}", still following the project name |
| Date of completion | Today |
| Rooms, items, photos | Empty: one blank room with one blank item, no photos |

Also:

- Save the invoice's id on the certificate (`invoice_id` in the SQL file).
- In the certificate editor, when it was started from an invoice, show one quiet line under the heading: "From invoice TW9Y-STAY-118".
- The button stays on the invoice afterwards. Deleting either record never deletes the other.

## Data and routes

Run `supabase-certificates.sql` after `supabase-invoices.sql`. It creates `certificates`.

- A certificate stores a **copy** of the client's name.
- Rooms (with their items) and photos are JSON on the certificate. Photo order is the array order.

Routes, all requiring `isAuthenticated()`:

```
GET  POST            /api/certificates
GET  PUT  DELETE     /api/certificates/[id]
GET                  /api/certificates/[id]/pdf
```

The PDF is rendered on the server from the saved certificate, as the others are. File name: `Certificate-of-Completion-{project name}.pdf`, with the same safe-character replacement the other PDF routes use.

## Security

- Every route checks `isAuthenticated()` first, including the PDF route. Do not weaken `auth.ts`, the two-factor sign-in or any existing route.
- `certificates` has row level security on with no policies. Use `SUPABASE_SERVICE_ROLE_KEY` only, with no fallback to the public anon key.
- **Photo URLs are untrusted input.** The PDF route fetches them on the server, so on save accept only `https://` URLs whose host ends in `.public.blob.vercel-storage.com`, and reject everything else. Cap the number of photos (30 is plenty) and the number of rooms and items.
- Validate and trim every text field on the server, with sensible length limits.
- Nothing about certificates is rendered on the public site, cached with public cache tags, or added to the sitemap.

## Checks before you finish

1. `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
2. The example reproduces: Apt 913 C CREST, two rooms (11 and 18 items), numbered 1 to 11 and 1 to 18.
3. Removing an item from the middle of a room renumbers the rest, in the form, the preview and the PDF.
4. Page counts are right for 0, 6, 7 and 13 photos (2, 3, 4 and 5 pages), and every footer says so.
5. A room with 40 items continues onto a second page without overlapping the footer.
6. Create certificate opens a prefilled, unsaved certificate. Nothing is stored until she saves.
7. A photo URL from another host is rejected by the API.
8. Signed out, every new route returns 401 and the PDF route returns no file.
9. Quotations, invoices and clients still work as before.
10. The new screens work at 390px wide with no sideways scroll.
11. Do not commit or push unless asked.

## Open item for the owner (not for you to solve)

- Run `supabase-certificates.sql` in Supabase. No new environment variables are needed.

## Files in this folder

```
README.md                      This document
supabase-certificates.sql      The certificates table
design/Certificates.dc.html    Certificates list
design/CertNew.dc.html         New / edit certificate, with live preview
design/CertPaper.dc.html       Page 1: details and inventory
design/CertPhotos.dc.html      Photo page
design/CertSign.dc.html        Last page: sign-off
design/Invoices.dc.html        Invoices list with the Create certificate button
```

Design canvas: https://claude.ai/artifact/HaiYnbV21uMk1NvohwPu7F
