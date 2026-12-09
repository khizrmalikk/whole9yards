# Handoff: The Whole 9 Yards redesign (website + portfolio manager)

## Overview

A full redesign of thew9y.com, the site of a Dubai interior design studio founded by Sana Malik, and of the portfolio manager the owner uses to add projects. The old site was one long dark page. The new one is light and airy, split into separate pages, and uses much more motion.

Eight screens are designed:

| Screen | Design file | Route |
| --- | --- | --- |
| Home | `design/Main.dc.html` | `/` |
| Work | `design/Work.dc.html` | `/work` |
| Project page | `design/Project.dc.html` | `/work/[id]` |
| Studio | `design/Studio.dc.html` | `/studio` |
| Contact | `design/Contact.dc.html` | `/contact` |
| Manager: sign in | `design/Login.dc.html` | `/portfolio-manager` (signed out) |
| Manager: projects | `design/Manager.dc.html` | `/portfolio-manager` (signed in) |
| Manager: edit a project | `design/Editor.dc.html` | slide-over on the manager |

`design/SiteHeader.dc.html` and `design/SiteFooter.dc.html` are the shared header and footer that the five site pages import.

## About the design files

The `.dc.html` files are **design references built in HTML**. They show the intended look, copy and behaviour. They are not production code and they do not run on their own (they need the design canvas runtime). Read them as a spec:

- Markup is inside `<x-dc>`. Every static style is inline, so each element's exact values are on the element.
- `<helmet><style>` holds the keyframes, hover rules and the motion classes.
- The `class Component` at the bottom is the logic. `{{ }}` are holes filled from `renderVals()`, `<sc-for>` is a loop, `<sc-if>` is a conditional, `<dc-import>` mounts another design file.
- Image and font paths point at this repo's `public/` folder.

## Fidelity

**High-fidelity.** Colours, type, spacing and copy are final. Match them.

## This is a reconcile, not a rebuild

The repo already contains a working build of this redesign. It is on the `redesign` branch as **uncommitted working-tree changes**, written before the design canvas existed. It builds and lints cleanly. The design was then drawn from it, so the two are close, but the design is what the owner approved.

Your job is to bring the code in line with the design, and nothing more.

**Order of precedence**

1. **Design wins** for layout, static look, spacing and copy.
2. **Existing code wins** for motion, where the design shows a simpler version of an effect the code already does better. These are listed under "Motion" below. Do not downgrade them.
3. **Existing code wins** for everything the design does not show: backend, auth, data, uploads, error and loading states, toasts, confirm dialogs, the mobile menu, the lightbox, accessibility behaviour.

### What exists (do not rebuild)

```
src/app/(site)/               Home, work, work/[id], studio, contact + shared layout
src/app/portfolio-manager/    Manager page (server-checked login)
src/app/api/                  auth/login, auth/logout, projects, projects/[id], projects/reorder, upload
src/components/motion/        Intro, Transition, Reveal, Parallax, Magnetic, Counter, ScrollWords,
                              FloatingPreview, Cursor, YardRule, SmoothScroll, useReduced
src/components/home|work|site/  Page sections, Header, Footer, Logo, Button
src/components/manager/       Login, Manager, ProjectEditor, ui (toasts, confirm, fields)
src/lib/site.ts               All site copy and contact details
src/lib/projects.ts           Project reads/writes (Supabase, or a local JSON file with no database)
src/lib/auth.ts               Password login with a signed httpOnly cookie
src/app/globals.css           Design tokens (Tailwind 4 @theme) and type utilities
```

Stack: Next.js 15 App Router, React 19, Tailwind CSS 4, `motion` (Framer Motion), `lenis`, Supabase, Vercel Blob.

### Differences to resolve

These are the places where the code does not yet match the approved design.

| # | Where | Design | Code today | Do this |
| --- | --- | --- | --- | --- |
| 1 | Home, "Three kinds of space" rows (`components/home/Spaces.tsx`) | Each row is: name, text block, project count. No arrow button. | Row ends with a round arrow button | Remove the arrow button. Keep the count. |
| 2 | Home, principles (`components/site/Principles.tsx`) | Two columns, 56px column gap, a 1px rule above each item only | Grid with a vertical divider and rules below | Match the design: top rules only, no vertical divider |
| 3 | Studio (`app/(site)/studio/page.tsx`) | No principles section. Order: headline, two photos, statement, How we work, numbers, founder | Principles sit between How we work and the numbers | Remove `<Principles />` from Studio. It stays on Home. |
| 4 | Project page cover (`app/(site)/work/[id]/page.tsx`) | Cover is a 16:10 frame inside the page gutter | Cover is 62vh / 88vh tall | Use `aspect-ratio: 16 / 10` |
| 5 | Manager list (`components/manager/Manager.tsx`) | A table with a header row: order handle, Project, Category, Status, Actions. Category has its own column. Second line under the title is "location, N photos". | A list with no header row. Category is in the second line. | Add the header row and the Category column on desktop. Keep drag-to-reorder working (it uses `Reorder` from `motion`). Keep the current wrapped layout on phones. |
| 6 | Manager list thumbnails | 96×64, radius 8 | 80–96×64, radius 8 | Use 96×64 from `sm` up |

Things the design leaves out for brevity that **must stay** in the code: the category filter and the "view on site / preview draft" link in the manager, the move and remove buttons on photo tiles in the editor, the mobile menu, the gallery lightbox, the 404 page.

## Design tokens

Already defined in `src/app/globals.css`. Listed here so you can check values against the design files.

**Colour**

| Token | Value | Use |
| --- | --- | --- |
| chalk | `#fafaf7` | Page background |
| limewash | `#efeee9` | Panels, image placeholders |
| stone | `#dcdad2` | Quiet fills, switch track (off) |
| smoke | `#6f6c65` | Secondary text |
| ink | `#1b1a17` | Text, primary buttons |
| walnut | `#4a3323` | Link and button hover |
| lamp | `#c2924a` | The one warm accent: stars, Cover badge, focus glow |
| night | `#151310` | Footer, dark moments |
| manager background | `#f5f4f0` | Behind the manager's white surfaces |
| danger | `#8f2f1c` | Errors, destructive buttons |

Hairlines are ink at 10–14% opacity on light, chalk at 14% on night.

**Type.** One family: Neue Haas Display (`public/fonts`), weights 100, 300, 400, 500. Bold appears only inside the logo artwork.

| Style | Size | Line height | Tracking | Weight |
| --- | --- | --- | --- | --- |
| display-xl | `clamp(48px, 9.4vw, 172px)` | 0.92 | -0.042em | 300 |
| display-lg | `clamp(40px, 6.2vw, 104px)` | 0.98 | -0.038em | 300 |
| display-md | `clamp(30px, 3.7vw, 60px)` | 1.06 | -0.03em | 300 |
| display-sm | `clamp(23px, 2.3vw, 38px)` | 1.2 | -0.022em | 300 |
| lead | `clamp(19px, 1.75vw, 27px)` | 1.32 | -0.012em | 400 |
| body | 17px | 1.55 | 0.006em | 400 |
| note | 14px | 1.4 | 0 | 400 |
| big numerals | `clamp(56px, 8vw, 136px)` | 0.9 | -0.05em | 100 |

No uppercase tracked labels anywhere. Labels are sentence case at 14px in smoke.

**Space and shape**

- Page gutter: `clamp(20px, 4vw, 64px)`.
- Section padding: `clamp(112px, 12vw, 176px)` top and bottom.
- Photos have square corners. Buttons and filter chips are pills (radius 999).
- Manager only: fields and tiles radius 12, list card radius 24, dialogs radius 16.
- Primary button: height 52, ink background, chalk label 15px/500, with a 32px chalk circle holding an up-right arrow that turns 45° on hover.

**Easing**

- Expo out `cubic-bezier(0.16, 1, 0.3, 1)` for reveals and hovers.
- Quart in-out `cubic-bezier(0.76, 0, 0.24, 1)` for blinds, the intro lift and the page transition.

## Screens

### Shared header and footer

- **Header.** W9Y monogram on the left (28px tall). On the right: Work, Studio, and an ink pill "Start a project" that goes to Contact. The current page has a 1px ink underline.
- **Footer** (night). "Ready for a thoughtful redesign?" in display-lg with a chalk pill button. A rule, then four columns: Say hello (email, phone in lead size), Pages, Follow, Studio. Then the wordmark full width, then a last line: copyright, "9.0 yd. That is the whole nine.", Studio login.

### Home

1. Headline, display-xl, three lines: "Calm, collected / interiors, taken the / whole nine yards."
2. Lead paragraph (max 34ch, smoke) on the left, "See the work" button on the right.
3. Hero photo with a caption in the bottom left (project title, location) linking to that project. It is the first starred project.
4. Statement paragraph in display-md, max width 1180px, centred, with an outline pill "About the studio".
5. Selected work: a horizontal strip. An intro block ("Selected work" + two lines), then project cards alternating 4:3 (580px wide) and 4:5 (350px wide, dropped 80px), then an end block ("See every project in full." + "All projects").
6. Three kinds of space: Homes, Holiday homes, Workspaces. Each row links to Work filtered by that category.
7. "Design that feels honest, crafted and deeply considered." with four principles in two columns.
8. Four numbers in thin numerals: 10+, 120, 12, 350+.
9. A thin ruler on the right edge (see Motion).

### Work

"Work" in display-xl with the project count beside it, a lead line, then a toolbar: filter chips with counts on the left (All, Homes, Workspaces, Holiday homes; only categories that have projects), and Images / Index on the right.

- **Images:** an editorial grid that repeats every four cards: wide 4:3 (max 760px), narrow 4:5 dropped 128px (max 540px), narrow 4:5, wide 4:3 dropped 128px. Title (28px) and "kind, location" under each.
- **Index:** one row per project: title in display-md, kind, location, size or year. Hovering a row shows that project's photo.

### Project page

"All work" link, title in display-xl, then a row of facts under a rule (Category, Type, Size, Location, Completed; empty ones are hidden). Cover photo at 16:10. "About the project" label on the left with the description in display-sm on the right. Gallery rhythm: one full-width 16:9, a pair (4:5 beside a 4:3 dropped ~160px), one centred 3:2 at max 880px, then a mirrored pair, repeating. "Planning something similar?" call to action. Last, a 760px-tall "Next project" block: the next cover at about 68% opacity on night, with the title in display-xl.

### Studio

Headline "Understated interiors with soul, crafted with rigour." Two photos: a 4:5 on the left and a 3:2 on the right dropped ~200px, with a short paragraph under the right one. The statement paragraph. "How we work" with three rows (title in display-md left, text in lead size right). The four numbers. "Founder / Sana Malik" with a paragraph.

### Contact

Headline "Tell us about your space." Left: a form with underline-only fields (name, a "What are we designing?" chip group, where, about the space) and a "Write the email" button. It builds a `mailto:` with the answers. Nothing is sent by the site. Right: email and phone, Instagram, location, and a note about limited projects.

### Manager: sign in

Split screen. Left half: the pendant-lights photo with the chalk wordmark at the bottom left. Right half: monogram top left, a centred form ("Portfolio manager", one line of help, password field with show/hide, full-width "Sign in" pill), and a footnote.

### Manager: projects

Top bar: monogram, "Portfolio manager", View site, Sign out. Heading "Projects" with a live summary line ("3 published, 1 draft, 2 on the home page") and a "New project" pill. Search field and a status filter. One helper line. Then the project table on a white card.

- Status is a switch: ink when published, stone when draft.
- The star is lamp-filled when the project is on the home page.

### Manager: edit a project

A panel 1120px wide that slides in from the right over a dimmed page. Header: project title, status badge, close. Body in two columns:

- **Details:** Title, About the project, Category (three buttons), then Type, Location, Size, Year completed in a 2×2 grid, then a "Show on the home page" checkbox card.
- **Photos:** Cover preview (4:3) with Replace. Photo count, a dashed drop zone, a three-column grid of square tiles. Each tile has a number badge and, on the cover, a lamp "Cover" badge. Hover shows "Use as cover". A tile that is uploading shows the file name and a progress bar.

Footer: a status line and two buttons. Draft: "Save draft" and "Publish". Published: "Move to drafts" and "Save changes".

## Motion

The owner asked for a lot more motion. The code's versions are the target. The design files show CSS-only approximations of the same effects.

| Effect | Where | Target behaviour (already in code) |
| --- | --- | --- |
| Intro | First visit per session | Chalk curtain. Thin numeral counts 1 to 9 with "yards" beside it, lands on the W9Y monogram, curtain lifts. `motion/Intro.tsx` |
| Headline rise | Every page headline | Words rise out of a mask, staggered. `Reveal.tsx` `RevealText` |
| Hero window | Home | Section pins. The photo opens from a narrow window (34% inset each side) to full screen as you scroll, with a slow zoom-out. `home/HomeHero.tsx` |
| Inking statement | Home, Studio | Words go from faint to full ink as they scroll through. `ScrollWords.tsx` |
| Selected work | Home | On desktop the page pins and the strip travels sideways with a progress line. On phones it is a swipe strip. `home/SelectedWork.tsx` |
| Image blind | Grids, gallery, covers | The frame opens bottom-up while the photo settles from 1.25 scale. `Reveal.tsx` `ImageReveal` |
| Hover preview | Space rows, Work index | A 4:5 photo follows the pointer. `FloatingPreview.tsx` |
| Cursor label | Project cards, gallery | A chalk disc ("View", "Open", "Next") follows the pointer. `Cursor.tsx` |
| Yard rule | Site-wide, desktop | A ruler on the right edge. Long ticks are yards, short ticks are feet. The marker and its "4.2 yd" readout track scroll from 0 to 9. `YardRule.tsx` |
| Page transition | Between site pages | A limewash panel rises, the route swaps, the panel lifts. `Transition.tsx` |
| Count-up | Numbers | Counts from 0 on first view. `Counter.tsx` |
| Next project | Project page | The next cover opens from an inset as you reach it. `work/NextProject.tsx` |
| Header | Site-wide | Hides on scroll down, returns on scroll up. |
| Reduced motion | Everything | No travel, end states only, no smooth scroll. Use `useReduced` (not the library's hook, which breaks hydration). |

## Interactions and state

- **Work:** `filter` (All or a category) and `view` (images or index). The filter is mirrored to `?category=` with `router.replace`, and Home's space rows link in with it.
- **Contact:** `space` is the chosen chip. Name and message are required before the mail link opens.
- **Manager list:** search, category and status filters. Drag to reorder is only enabled with no filter active. Star and status switch save straight away and roll back on error.
- **Editor:** unsaved changes prompt before closing. Publishing needs a cover. The first photo uploaded becomes the cover. Photos upload three at a time, compressed in the browser to max 2560px.

## Assets

| Asset | In the repo |
| --- | --- |
| Studio photos (the only three available) | `public/bgs/UC_05990.JPG`, `UC_06048.JPG`, `UC_06123.JPG` |
| Neue Haas Display | `public/fonts/` (loaded with `next/font/local` in `src/app/layout.tsx`) |
| W9Y monogram and wordmark | `src/components/site/Logo.tsx` (`LogoMark`, `Wordmark`, both `currentColor`). `assets/mark-ink.svg` and `assets/wordmark-chalk.svg` in this folder are the same artwork as flat files. |
| Icons | `lucide-react`, 1.5 stroke |

The three projects in the design ("Modern Office Space", "Luxury Apartment", "Retail Storefront") are the placeholders from `src/lib/sample-projects.ts`. Real projects come from the database.

## Do not change

- `src/lib/auth.ts`, `src/lib/projects.ts`, `src/lib/validate.ts`, and everything under `src/app/api/`. The old site had the manager password hardcoded in the browser bundle and unprotected write routes. That is fixed. Do not move any check back to the client.
- `supabase-migration-2026.sql` and `supabase-schema.sql`.
- Copy. It is the owner's existing wording, kept in `src/lib/site.ts` (the Home headline is in `components/home/HomeHero.tsx`).

## Checks before you finish

1. `npx tsc --noEmit`, `npm run lint` and `npm run build` all pass.
2. With no Supabase keys in `.env.local`, the site runs on the placeholder projects and the manager saves to `.data/projects.json`. Set `PORTFOLIO_MANAGER_PASSWORD` to sign in.
3. Every page at 1440px and 390px wide: no horizontal scroll, nothing clipped.
4. With reduced motion on, every page shows all its content.
5. Do not commit or push unless asked.

## Open items for the owner (not for you to solve)

- The live database returns an error, so the live site shows placeholder projects.
- `PORTFOLIO_MANAGER_PASSWORD` must be set in Vercel, and `SUPABASE_SERVICE_ROLE_KEY` is recommended.
- `bun.lockb` no longer matches `package.json`.

## Files in this folder

```
README.md                     This document
design/Main.dc.html           Home
design/Work.dc.html           Work
design/Project.dc.html        Project page
design/Studio.dc.html         Studio
design/Contact.dc.html        Contact
design/Login.dc.html          Manager: sign in
design/Manager.dc.html        Manager: projects
design/Editor.dc.html         Manager: edit a project
design/SiteHeader.dc.html     Shared header
design/SiteFooter.dc.html     Shared footer
assets/mark-ink.svg           W9Y monogram for light backgrounds
assets/wordmark-chalk.svg     Wordmark for dark backgrounds
```

Design canvas: https://claude.ai/artifact/HaiYnbV21uMk1NvohwPu7F
