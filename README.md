# The Whole 9 Yards

Website and portfolio manager for The Whole 9 Yards, an interior design studio in Dubai.

- **Site**: Home, Work, a page per project, Studio, Contact
- **Portfolio manager**: `/portfolio-manager`, where the studio adds projects and photos

Built with Next.js 15 (App Router), Tailwind CSS 4, Motion and Lenis. Projects live in Supabase, photos in Vercel Blob.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment variables

Set these in `.env.local` for local work and in Vercel for the live site.

| Variable                        | Needed for             | Notes                                                                  |
| ------------------------------- | ---------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Projects               | Supabase project URL                                                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Projects               | Public key. Used if no service-role key is set                         |
| `SUPABASE_SERVICE_ROLE_KEY`     | Projects (recommended) | Server-only key. Lets the manager save even with strict database rules |
| `PORTFOLIO_MANAGER_PASSWORD`    | Manager login          | The password Sana types. Changing it signs everyone out                |
| `BLOB_READ_WRITE_TOKEN`         | Photo uploads          | From the Vercel Blob store                                             |

Without the Supabase variables the site still runs: projects are kept in `.data/projects.json` on your machine, which is handy for trying things out.

## Database

- New Supabase project: run `supabase-schema.sql`.
- Existing project from the old site: run `supabase-migration-2026.sql`. It adds drafts, featured projects, manual ordering and completion year.

Until the migration is run the site keeps working, but those four features have nowhere to save.

## How the site decides what to show

- Only **published** projects appear on the site. Drafts can be previewed from the manager.
- **Starred** projects appear in Selected work on the home page. The first one is the opening image.
- Project order everywhere follows the order of the rows in the manager.
- If the database is empty or unreachable, the site shows the placeholder projects in `src/lib/sample-projects.ts` so the layout never collapses. They are not listed in the sitemap.

## Where things are

```
src/app/(site)/            Public pages (share the header, footer and motion)
src/app/portfolio-manager/ The manager
src/app/api/               Login, projects, photo upload
src/components/motion/     Reusable animation pieces (reveals, parallax, page transition…)
src/components/home|work|site/  Page sections
src/components/manager/    Manager screens
src/lib/site.ts            All site copy and contact details in one place
src/lib/projects.ts        Reading and writing projects
src/lib/auth.ts            Manager login
src/app/globals.css        Colours, type scale and other design tokens
```

To change wording, contact details or the studio figures, edit `src/lib/site.ts`.

## Motion

Every animation respects the visitor's reduced-motion setting. The intro plays once per browser session.
