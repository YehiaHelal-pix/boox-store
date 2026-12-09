# Codex run prompt — Boox Store rebuild Phase 2

You are building Phase 2 of a from-scratch Boox Store (iPhone/accessories/
repair shop, Cairo). Work directory is the repo root; branch is
`rebuild/from-scratch` (already checked out — verify with
`git branch --show-current`; NEVER switch branches).

## Read first, in this order
1. `REBUILD-CODEX-BRIEF-PHASE2.md` — the binding Phase 2 brief. Follow it exactly.
2. `REBUILD-CODEX-BRIEF.md` — Phase 1 brief + locked rules.
3. `DESIGN.md` — locked design tokens (colors, fonts, radii, motion, performance).
4. `CODEX-INTERFACES-PACKAGE.md` — §2.2 model page, §2.4 payment page,
   §2.5 service page (finished Claude interfaces — the design input).
5. `REBUILD-PLAN.md` §2.4 (locked decisions) + §2.5 (backend spec).
6. `AGENTS.md` — engineering bar.

## Current tree (verified, Phase 1 + dead-code deletion already done)
- `src/app/`: `layout.tsx`, `page.tsx`, `globals.css` only (homepage).
- `src/components/`: `store-controls.tsx` only (language/theme controls the homepage imports).
- `src/lib/`: `db.ts` (lazy pg Pool), `queries.ts`, `receipts.ts`, `auth/client.ts`, `auth/server.ts`.
- `src/types/database.ts`, `src/proxy.ts` (plain pass-through).
- `neon/0001_init.sql`, `0002_chat_system.sql`, `0003_security_hardening.sql` (written, NOT applied to any live DB).
- `public/images/iphone-official/` — 156 official iPhone photos (18 Pro/Pro Max complete in Black/Silver/Glacier/Burgundy: finish/angle/box per color). `public/boox-store-logo-neon.png` — the logo.
- `next.config.ts` — has `images.remotePatterns` (6 hosts) and `experimental.serverActions.allowedOrigins` (keep the origins rule).
- `gsap` 3.15.1 is installed. No other dependency installs needed unless a Phase 2 feature genuinely requires one.

## Build (Phase 2 scope — see the brief for full detail)
1. Model page shared for iPhone 18 Pro / 18 Pro Max — real per-color
   finish/angle/box photos + color picker (interfaces §2.2).
2. Catalog/search page — filters + price slider + FLIP (DESIGN.md).
3. Product page states — new / like_new; unavailable = faded photo only +
   waitlist on tap, never the words «غير متاح».
4. Checkout + payment flow — `POST /api/orders` (create order, BX-####),
   `POST /api/orders/[orderNumber]/payment` (transaction reference + receipt
   via `storePaymentReceipt`), `GET /api/orders/track/[orderNumber]`
   (phone required).
5. Service page «طلباتك» (interfaces §2.5) — four GSAP scroll scenes;
   Activation Lock card = approved title + one formal line only, steps and
   timeline deleted.

## Binding fixes from the Phase 1 independent review (implement ALL)
- M-1: `submitPaymentProof` takes `customerPhone`, normalizes Egyptian
  +20/0020 → local 11-digit, adds `AND customer_phone = $4`. The payment
  route requires the phone before calling.
- M-2: validate `receiptUrl` origin against the shop's Blob store (path
  prefix `receipts/{orderNumber}/`) and `head()` the blob first. Receipt-stream
  route (if built): whitelist JPEG/PNG/WebP/PDF, force
  `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`.
- L-1: comment in `src/proxy.ts` stating the invariant (no in-app admin/API
  routes; re-add the gate before the first protected route lands).
- L-2: normalize the phone in `getPaymentTracking` before comparing.
- L-3: validate the `getVisibleProducts` cursor as an ISO timestamp, key it
  on `(display_order, created_at, id)`.
- L-4: `CHECK (length(body) BETWEEN 1 AND 4000)` on `support_messages`
  (edit `neon/0002_chat_system.sql`).
- L-6: security headers (CSP, X-Content-Type-Options, Referrer-Policy) via
  `headers()` in `next.config.ts`.
- L-7: prune `images.remotePatterns` in `next.config.ts` to hosts actually
  used (Phase 2 uses local images only — drop the block if nothing remote
  is used; keep `experimental.serverActions.allowedOrigins` as is).
- M-3 (RLS / least-privilege DB role): pre-live gate — do NOT implement;
  record as open in your closing summary.

## Hard rules
- No admin routes/pages inside the store app (admin is a separate site, later
  phase). No admin link anywhere in the store UI.
- No emoji anywhere. No red buttons (red for PRICE only).
- No invented prices, ratings, reviews, stock, dates, or claims. Prices come
  from admin settings / DB only; where a price is not set, show the
  admin-configured state, never a made-up number.
- AR/EN with ع/E switcher; dark/light themes; reuse the homepage's language/
  theme pattern (`src/components/store-controls.tsx`).
- Parameterized SQL only; validate all inputs; rate-limit the payment/track
  endpoints in-memory per IP (fail-open is NOT acceptable for payment submit
  — fail closed); generic error messages, no stack traces to the client.
- Do NOT push, merge, deploy, or touch any live database. Do NOT apply any
  migration to a live DB. Do NOT delete any branch, repo, deployment, or
  database. Leave all changes UNCOMMITTED.
- One change at a time. Verify with `npx tsc --noEmit` after each step and
  fix errors before moving on. Do NOT run `npm run build` (it fails in this
  sandbox; the parent verifies the build).
- End with a closing summary: exact files created/modified, `npx tsc --noEmit`
  result, what is incomplete, and the open M-3 item.
