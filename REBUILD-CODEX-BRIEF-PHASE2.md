# Boox Store — From-Scratch Rebuild: Codex Brief (Phase 2)

> Phase 1 DONE + independently reviewed PASS (0C/0H, 3M/7L/5I) Dec 9
> ~14:50 EET. Phase 1 tree: homepage only, new data layer, fresh
> migrations neon/0001–0003 (NOT applied), proxy pass-through. Build
> verified by parent: `npx tsc --noEmit` exit 0, `npm run build` exit 0.

## Branch

`rebuild/from-scratch` (from `main` @ `1bb994c`). Work ONLY on this
branch. Do NOT push, merge, deploy, or touch any live database; do NOT
apply migrations to any live DB; leave all changes UNCOMMITTED.

## Read first

REBUILD-CODEX-BRIEF.md, DESIGN.md, CODEX-INTERFACES-PACKAGE.md (§2
model page, §4 payment page, §5 service page), REBUILD-PLAN.md §2.4/§2.5.

## Phase 2 scope

1. Model page shared for iPhone 18 Pro / 18 Pro Max — real per-color
   finish/angle/box photos from `public/images/iphone-official/` +
   color picker (interfaces §2).
2. Catalog/search page — filters + price slider + FLIP (DESIGN.md).
3. Product page states — new / like_new; unavailable = faded photo
   only + waitlist on tap, never the words «غير متاح».
4. Checkout + payment flow — `POST /api/orders` (create order,
   BX-####), `POST /api/orders/[orderNumber]/payment` (submit
   transaction reference + receipt via `storePaymentReceipt`),
   `GET /api/orders/track/[orderNumber]` (phone required).
5. Service page «طلباتك» (interfaces §5) — four GSAP scroll scenes;
   Activation Lock card = approved title + one formal line only.

## Binding fixes from the Phase 1 independent review

- **M-1:** `submitPaymentProof` takes `customerPhone`, normalizes
  Egyptian +20/0020 → local 11-digit, adds `AND customer_phone = $4`.
  The payment route requires the phone before calling.
- **M-2:** validate `receiptUrl` origin against the shop's Blob store
  (path prefix `receipts/{orderNumber}/`) and `head()` the blob first.
  Receipt-stream route (if built): whitelist JPEG/PNG/WebP/PDF, force
  `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`.
- **L-1:** comment in `src/proxy.ts` stating the invariant (no in-app
  admin/API routes; re-add the gate before the first protected route).
- **L-2:** normalize the phone in `getPaymentTracking` before comparing.
- **L-3:** validate the `getVisibleProducts` cursor as an ISO timestamp,
  key it on `(display_order, created_at, id)`.
- **L-4:** `CHECK (length(body) BETWEEN 1 AND 4000)` on
  `support_messages` (edit `neon/0002_chat_system.sql`).
- **L-6:** security headers (CSP, X-Content-Type-Options,
  Referrer-Policy) via `headers()` in `next.config.ts`.
- **L-7:** prune `images.remotePatterns` in `next.config.ts` to hosts
  actually used.
- **M-3 (RLS / least-privilege DB role):** pre-live gate — do NOT
  implement now; record as open.

## Rules

No admin routes/pages inside the store app; no emoji; no red buttons
(red for price only); no invented prices, ratings, reviews, or claims;
AR/EN with ع/E switcher; dark/light themes. Codex via
`~/workspace/bin/codex/codex exec --approve-for-me "$(cat <PROMPT-FILE>)" < /dev/null`
only (`--full-auto` does NOT exist in Codex 0.164.0-alpha.9); verify
with `npx tsc --noEmit` only (never `npm run build` in the sandbox).
