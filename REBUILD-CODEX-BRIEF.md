# Boox Store — From-Scratch Rebuild: Codex Brief (Phase 1)

> Owner decisions 2026-12-09 (side chat, recorded in REBUILD-PLAN.md):
> rebuild from scratch («نبني الموقع من الصفر»); **Codex builds it**;
> frontend = Claude's assembled design with Codex modifications, same
> Apple graphics system; old site deleted ONLY after the new build is
> verified live on booxstore.dev (triple gate); admin is a SEPARATE site.

## Branch and starting point

- Branch: `rebuild/from-scratch` (from `main` @ `1bb994c`). Work ONLY on
  this branch. Never touch `main`, `boox-store-2`, or any other branch.
- The branch currently contains the OLD site's code. Your job: delete the
  old store app code and rebuild from scratch. KEEP as inputs (do not
  delete): `public/images/iphone-official/` (156 official iPhone photos),
  `DESIGN.md`, `CODEX-INTERFACES-PACKAGE.md`, `REBUILD-PLAN.md`,
  `AGENTS.md`, `neon/*.sql` (as the DATA MODEL reference only — the new
  schema is written fresh).
- Do NOT push, merge, or delete any branch, repo, deployment, or
  database. Leave all changes UNCOMMITTED and report the file list.

## Read first (in this order)

1. `DESIGN.md` — locked tokens (colors, fonts, radii, motion, performance).
2. `CODEX-INTERFACES-PACKAGE.md` — the six finished Claude interfaces
   (homepage, model page, admin+accounts design, payment page, service
   page, logo).
3. `REBUILD-PLAN.md` §2.4 (locked decisions) + §2.5 (backend spec: Neon,
   Better Auth, support brain, payments) + §1.7 (missing owner data —
   build as admin-editable placeholders, never invent).
4. `AGENTS.md` — engineering bar (one place per concern, typed
   everywhere, versioned migrations, no hardcoding, tsc+build green, no
   secrets, no invented data).

## Phase 1 scope (this run only)

1. Scaffold a fresh Next.js 16 + React 19 + TypeScript + Tailwind v4 app
   in this branch: remove the old store app code under `src/app` and
   `src/lib` and rebuild the structure fresh (app router, `src/lib/db.ts`
   + `queries.ts` data layer, `src/types/database.ts`, lazy DB/auth
   clients so the build passes with NO env vars — see AGENTS.md build
   lesson). Keep the repo's build configs (`package.json`, `tsconfig`,
   `next.config`) and update them only if the fresh structure needs it.
2. Fresh Neon schema as versioned migrations in `neon/`:
   `0001_init.sql` (products, categories, product_images, orders +
   payment fields `order_number` / `payment_status` /
   `payment_transaction_reference` / `payment_receipt_url` /
   `payment_rejection_reason` / `payment_verified_by` /
   `payment_verified_at`, leads, site_settings, reservations,
   customer_sessions, callback_requests, dashboard_stats),
   `0002_chat_system.sql` (support tables + seed knowledge),
   `0003_security_hardening.sql` — modeled on the existing migrations'
   data model, written fresh. Do NOT apply them to any live database; do
   NOT touch the live Neon project.
3. Homepage: build it from the Claude homepage design (interfaces
   package §1 + DESIGN.md), with Codex's own modifications, Apple
   graphics system (midnight `#050507`, titanium `#F5F5F7`, Alexandria
   headlines, IBM Plex Sans Arabic body, red for price only, NO red
   buttons, NO emoji, transform/opacity motion only, AR/EN with «ع»/«E»
   switcher, dark/light themes). Real photos only (the 156 in
   `public/images/iphone-official/`). No prices invented — prices come
   from admin settings only; where a price is not set, show the
   admin-configured state, never a made-up number.
4. Payment + receipt groundwork (backend only, no UI yet): order-number
   sequence (`BX-####`, 1–9999, NO CYCLE, guard), payment submit/track
   shapes per REBUILD-PLAN.md §2.5. Receipt storage is Vercel Blob
   (private store `boox-store-receipts` already exists; its token lives
   in Vercel env vars — never read, print, or commit it).

## How to run Codex (critical)

- Use ONLY `~/workspace/bin/codex/codex` (never
  `/opt/hatch-image/bin/codex` — it cannot run commands).
- Run as: `~/workspace/bin/codex/codex exec --approve-for-me "$(cat <PROMPT-FILE>)" < /dev/null`
  (stdin MUST be closed or it hangs forever). `--full-auto` does NOT exist
  in Codex 0.164.0-alpha.9; `--approve-for-me` is the working flag.
- Verify with `npx tsc --noEmit` ONLY. Do NOT run `npm run build` in
  the sandbox (it fails there; the parent verifies the build).
- One change at a time; report exact files changed + tsc result. Leave
  changes UNCOMMITTED.

## What NOT to do in Phase 1

- No admin routes/pages inside the store app (admin is a separate site,
  later phase).
- No deletion of any branch, repo, deployment, database, or file outside
  this branch's old app code.
- No push, merge, deploy, or live-DB change. No secrets in code. No
  invented prices, ratings, reviews, or claims.
