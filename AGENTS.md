# Boox Store — Agent Instructions

## Project
Boox Store ("ملك التفاح") — iPhone, accessories, and repair shop.
Stack: Next.js 16, React 19, TypeScript, Tailwind v4, Neon Postgres, Better Auth (Neon Managed), Zustand, framer-motion 11.

## Engineering principles (owner's standing bar, 2026-11-29)
World-class, professional, and easy to develop/extend — for the code as much as the design:
- One place for each concern: data access in `src/lib/db.ts` + `queries.ts`, auth in `src/lib/auth/*`, shared logic in helpers — never the same SQL or check copy-pasted across routes. Route files stay thin.
- Typed everywhere: every table has a type in `src/types/database.ts`; no `any` where a real type exists.
- The database evolves through versioned migration files (`neon/0001_init.sql`, `0002_...`, ...) — never an undocumented change on the live DB.
- No hardcoded values: shop settings (WhatsApp, socials, contact) come from the admin settings, never from code.
- Media: images and videos live in object storage, never in Postgres and never on disk (disk fails on Vercel serverless); the DB holds only metadata (URL, owner link, size, duration, type).
- Every change keeps `tsc` + `build` green (CI enforces it).
- Build the foundation with full strength and no rushing — quality over speed; verify every step (owner's mandate, 2026-11-29).
- Code quality bar (owner, 2026-11-29): the strongest possible code quality — no shortcuts, no duplicated logic, strictest typing, errors handled explicitly, every change verified.
- Scale (owner, 2026-11-29): Boox is a HUGE site, not a simple small shop — build at maximum capacity. Architecture, performance, and the data layer must scale: large catalog, high traffic, many concurrent customers/conversations. Efficient indexed queries, pagination on every growing list, lean API responses.

## Workflow (non-negotiable)
- Work ONLY on branch `boox-store-2`. Never commit to `main`.
- Every change goes through a pull request to `main`. Never merge without the owner's explicit approval.
- CI must pass on every PR: `npm ci`, `npx tsc --noEmit`, `npm run build`. Branch protection requires a green `build` check.
- One change at a time. Verify each change (build + typecheck) and report the command and its output. Never claim tests pass without running them.
- Never commit secrets or `.env` files. Never invent data.

## Design (locked)
- Fonts: Alexandria 800/900 headlines, IBM Plex Sans Arabic 400/500/700 body.
- Colors: midnight #050507, titanium #F5F5F7, apple red #FF3B30 (prices only — NO red buttons; buttons follow the Account 1 homepage v3 approach, highest professionalism).
- Motion: transform/opacity only, max 2 simultaneous animations, respect `prefers-reduced-motion`.
- Arabic + English, RTL/LTR. Language switcher is a letter icon: «ع» for Arabic, «E» for English.
- Dark + light themes with a toggle.

## Product rules
- No fake data: no invented prices, no fake ratings or reviews. Prices come from the owner only.
- Unavailable products show NOTHING written on them — only their photo is faded/dimmed vs the other photos. (Supersedes the old greyed + "غير متاح حالياً" + WhatsApp CTA rule.) Tapping the faded product still opens the «نبّهني لما يتوفر» waitlist flow.
- iPhone 18 Pro / 18 Pro Max only (base iPhone 18 is "coming soon", no colors invented).
- Categories are open: the admin can list any product type (laptops, iPads, Apple displays, AirPods, cases, ...). Photos and descriptions are editable from the admin dashboard.
- Each model page has a «جرابات الهاتف» (phone cases) tab that opens the cases page for that model — cases are linked to their model in the admin dashboard.
- iPhone product photos: PR #12 (branch `add/iphone-official-photos`) adds 46 photos under `public/images/iphone-official/` — merge it into `boox-store-2` before work that needs the photos.

## Payments
- Manual transfer only: Vodafone Cash + InstaPay to 01113614021. Customer enters the transaction reference + uploads a screenshot. Order status is "waiting for payment confirmation" — never "paid" before the owner confirms.

## Admin (separate)
- The admin dashboard is a SEPARATE password-protected site, NOT part of this store. Do not add admin routes or pages inside this repo's store app, and do not add any admin link anywhere in the store UI (navbar, footer, anywhere).
- The admin dashboard controls the visibility of everything per product: price, discount, offer, and any other field — each toggled from the dashboard. A hidden price is quoted via the admin-reply loop, never shown on the site.
- Admin type/colour (calm luxury, 2027-01-01): deep blue-charcoal `#0C0E13`, warm white `#F4F1EA`, muted blue-greys, desaturated violet/blue accents, neutral shadows — no neon glow, no coloured shadows, no dead black. Cairo headlines/buttons/large numbers + Readex Pro body/labels/tables/inputs (owner choice 2027-01-01 after live specimens; storefront keeps Alexandria/IBM Plex) with real 400–700 body + 400/600–900 headline weights loaded in the admin app (600 is real, never synthesised); body 16px, small 14.5px, labels 13.5px, and every admin input/select/textarea stays ≥16px (iOS focus zoom). Focus = solid `#8A7BC4` border (5.3:1) + calm halo ring. Tokens live in `src/components/admin/admin-studio.css` + `admin-auth.css`; Tailwind palette remaps in `admin/src/app/admin-globals.css` (admin app only — storefront colours above are unchanged).
- Business management (owner, 2026-11-29): everything is managed from the admin panel — customer installments in detail, profits and losses, inventory, purchases, and sales. The admin is the single control center for the whole business, kept modular (each area its own module, alongside the AI support inbox).

## Build lesson (do not reintroduce)
- The build runs with NO Supabase env vars, so it must pass without them. Never create a Supabase client during render/prerender — only inside event handlers, effects, or per-request server code. Admin pages that fetch live data must be `force-dynamic`.
- **Next.js 16 (upgraded 2026-11-29, codemod + manual review):** Next 16.4.6, React 19.3.1, Turbopack build by default. The auth gate lives in `src/proxy.ts` (NOT `middleware.ts` — renamed by the 16 upgrade; the export must be named `proxy` or the gate silently stops running). `npm install` works cleanly — no `--legacy-peer-deps` needed anymore (the @neondatabase/auth Next >= 16 peer is satisfied). Auth + DB clients are created lazily (see `src/lib/db.ts`, `src/lib/auth/server.ts`) so the build never needs env vars.

## Notes
- `اقساط/` is a separate standalone app with its own config; it is excluded from this repo's root typecheck — do not include it in store builds.

## Experience (locked)
- Everything is dynamic and live: updates reach the customer on screen without refresh where it matters (replies, availability, request status).
- Easy and uncomplicated for the customer: few steps, one clear action per screen, plain language, no jargon, no dead ends. If a flow takes more than 3 steps, simplify it.

## Comments
- Customers can comment on products. For each comment the customer chooses, like Facebook, to post it anonymously or with their real identity.
- The admin dashboard knows the real identity of every commenter even when anonymous to customers; the admin can delete any comment and move its position up or down among the comments.

## Tax (Egyptian tax system)
- Each product carries tax status, managed in the admin dashboard and shown on the product page per the admin's choice: whether the phone has tax, whether the tax value is displayed, and whether it is tax-exempt.
- Never invent tax rates or rules — the admin enters the tax value; the site only displays what the admin sets.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
