# Boox Store — From-Scratch Rebuild: Codex Brief (Phase 3)

> Phase 2 CLOSED Dec 9 ~15:17 EET. Independent review PASS WITH
> FOLLOW-UPS (0C/0H/1M/6L/7I) + light re-review PASS (0C/0H/0M/1L/2I).
> Phase 3 fixes the carried items and builds the ADMIN as a separate
> site. This brief is the task. Work in small steps, one change at a
> time, and report the exact files changed + `tsc` results at the end.

## Branch and hard limits

- Branch `rebuild/from-scratch` (already checked out). Work ONLY on
  this branch. Do NOT push, merge, deploy, or touch any live database.
- Do NOT touch the old Neon project (`boox-store`,
  still-grass-94993985), the old branches (`main`, `boox-store-2`),
  or the live site.
- Do NOT apply migrations to any database yourself. The new Neon
  project `boox-store-v2` (blue-fog-95735392, eu-central-1, PG 18,
  empty) already exists — write the migrations so they apply cleanly
  to a FRESH empty Neon project, in order 0001 → 0002 → 0003 → 0004.
- Leave all changes UNCOMMITTED in the working tree.
- Do NOT implement OTP (review item I-6: owner decision pending).
  Auth stays phone-only for customers and email+password for admin.
- No admin routes/pages inside the store app (`src/`), and no admin
  link anywhere in the store UI. The admin lives in `admin/` only.

## Read first

- `AGENTS.md`, `DESIGN.md`, `CODEX-INTERFACES-PACKAGE.md` (§3
  admin + accounts, §2 model page, §4 payment page),
  `REBUILD-PLAN.md` §2.4/§2.5, `REBUILD-CODEX-BRIEF.md`,
  `REBUILD-CODEX-BRIEF-PHASE2.md`.
- Current code: `src/lib/db.ts`, `src/lib/queries.ts`,
  `src/lib/rate-limit.ts`, `src/lib/receipts.ts`,
  `src/lib/auth/server.ts`, `src/app/api/orders/route.ts`,
  `src/app/api/leads/route.ts`,
  `src/app/api/products/[id]/waitlist/route.ts`,
  `neon/0001_init.sql`, `neon/0002_chat_system.sql`,
  `neon/0003_security_hardening.sql`.
- Reference ONLY (logic, not code to copy): the old review endpoint
  `git show main:src/app/api/admin/orders/\[id\]/payment/route.ts`
  and the old admin gate `git show main:src/lib/auth/admin.ts`.
  The parked stash `stash@{0}` holds only two old sidebar
  components + a list query — read it with `git stash show` if
  useful; do NOT apply or restore the stash.

## Part 1 — Fix the carried Phase 2 review items

### L-4 — Stock decrement on order confirmation

- When an admin VERIFIES a payment (see Part 2), decrement stock in
  the SAME database transaction as the status change:
  `UPDATE public.products SET stock_quantity = stock_quantity - $qty,
  in_stock = (stock_quantity - $qty > 0) WHERE id = $pid AND
  stock_quantity >= $qty RETURNING stock_quantity`.
- If the guarded UPDATE affects 0 rows → 409 insufficient stock, the
  order stays `waiting_confirmation`, nothing else changes.
- On verify also set `orders.status = 'confirmed'` (in the same
  transaction as `payment_status = 'verified'` +
  `payment_verified_by/at`).
- On reject: no stock change, `status` stays `pending`.
- Do NOT decrement at order creation (`POST /api/orders`) —
  confirmation-only, per the review.
- Note: `stock_quantity` defaults to 0, so the admin must set stock
  in products management before verifying — that is intended
  fail-closed behaviour, not a bug.

### L-5 — Waitlist / lead dedup (same phone + product)

- New migration `neon/0004_phase3.sql` (see M-3) adds:
  `CREATE UNIQUE INDEX idx_callback_requests_dedup ON
  public.callback_requests (product_id, customer_phone);`
  `CREATE UNIQUE INDEX idx_leads_dedup ON public.leads
  (product_id, customer_phone, source);`
- `POST /api/products/[id]/waitlist`: `INSERT ...
  ON CONFLICT (product_id, customer_phone) DO NOTHING RETURNING id`.
  Return 201 `{ accepted: true }` whether the row was inserted or
  already existed (idempotent; do not leak existence).
- `POST /api/leads`: same pattern with
  `ON CONFLICT (product_id, customer_phone, source) DO NOTHING`.
  Return 201 `{ accepted: true }` in both cases.

### L-6 — Limiter: fix IP trust + per-instance limitation

- `requestIp` in `src/lib/rate-limit.ts` is WRONG today: it takes
  the LAST entry of `X-Forwarded-For`. Fix it: prefer `x-real-ip`
  (Vercel sets it to the true client IP); else the FIRST entry of
  `x-forwarded-for` (leftmost = original client); trim; validate it
  looks like an IP (IPv4/IPv6 characters only); else `'unknown'`.
- The in-memory `Map` limiter is per-serverless-instance and can be
  bypassed by hitting different instances. Replace it with a
  DB-backed limiter: new table `public.rate_limit_buckets`
  (`key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL`) in `neon/0004_phase3.sql`, and a
  single atomic upsert that increments or resets the window and
  returns whether the request is allowed.
- `enforceRateLimit(key, limit, windowMs)` becomes ASYNC. Update ALL
  six call sites to `await` it (same keys and limits as today):
  `src/app/api/orders/route.ts` (order: 8/min),
  `src/app/api/orders/[orderNumber]/payment/route.ts` (payment: 5/min),
  `src/app/api/orders/track/[orderNumber]/route.ts` (track: 20/min),
  `src/app/api/products/[id]/waitlist/route.ts` (waitlist: 8/min),
  `src/app/api/products/route.ts` (products: 60/min),
  `src/app/api/leads/route.ts` (lead: 8/min).
- Prune expired bucket rows opportunistically (delete rows whose
  `reset_at` is past, best-effort, never failing the request).
- If the DB is unreachable the limiter must fail CLOSED (deny the
  request, 429) — never fail open to unlimited requests. State this
  in a code comment.

### M-3 — RLS + least-privilege DB role (PRE-LIVE GATE)

- In `neon/0004_phase3.sql`:
  - `CREATE ROLE boox_app NOLOGIN;` — the role is created WITHOUT
    a password in the file. Document the operator step in a comment
    at the top of the file AND in `admin/README.md`: the owner sets
    the password in the Neon console
    (`ALTER ROLE boox_app LOGIN PASSWORD '<owner-chosen>';`) and
    builds the app-role `DATABASE_URL`. NEVER write any password
    (real or placeholder) into any file.
  - `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;` and
    revoke schema-level `CREATE` from PUBLIC.
  - `GRANT SELECT, INSERT, UPDATE, DELETE` to `boox_app` only on
    the tables each app needs, and only the operations it needs
    (e.g. no DELETE on `products` or `orders`; no access at all to
    the `neon_auth` schema — auth stays with Managed Better Auth).
    No DDL privileges (`TRUNCATE`, `ALTER`, `DROP`) for `boox_app`.
  - `ALTER TABLE <each public table> ENABLE ROW LEVEL SECURITY;`
    plus `CREATE POLICY app_access ON <table> FOR ALL TO boox_app
    USING (true) WITH CHECK (true);` for every public table. Do NOT
    use `FORCE ROW LEVEL SECURITY` (the migration-apply owner role
    must keep working).
  - Also add the missing tables to 0004: `public.admin_users`
    (`id UUID PK DEFAULT gen_random_uuid()`, `user_id TEXT NOT NULL
    UNIQUE` — the Better Auth user id, `email TEXT`,
    `is_active BOOLEAN NOT NULL DEFAULT TRUE`,
    `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`) and
    `public.admin_activity_log` (`id UUID PK DEFAULT
    gen_random_uuid()`, `action TEXT NOT NULL`,
    `entity_type TEXT NOT NULL`, `entity_id TEXT`,
    `old_data JSONB`, `new_data JSONB`, `admin_id TEXT`,
    `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`).
- Both apps connect with the app-role connection string via
  `DATABASE_URL` (env var). Document in `admin/README.md` and in a
  comment in `src/lib/db.ts` that going live with a superuser/owner
  connection string is BLOCKED — the new site must not go live on
  the owner role.
- The admin app must ALSO use the `boox_app` role (same
  `DATABASE_URL` value family, its own env file). It must never
  connect as the owner/superuser either.

## Part 2 — Build the ADMIN as a SEPARATE site (`admin/`)

A second Next.js app in this repo under `admin/`. It shares the
DESIGN.md tokens and the Neon schema, but has NO code dependency on
the store app's `src/` and NO routes inside the store app.

### Scaffold

- `admin/package.json` (own deps: `next` 16.4.6, `react` 19.3.1,
  `pg`, `@vercel/blob`, `@neondatabase/auth`, `better-auth`,
  `typescript`; scripts `dev` (port 3001), `build`, `start`,
  `typecheck` → `tsc --noEmit`), `admin/tsconfig.json`,
  `admin/next.config.ts` (same security headers as the store's
  `next.config.ts`: CSP without `unsafe-eval`, `nosniff`,
  `strict-origin-when-cross-origin`; `serverActions.allowedOrigins`
  limited to the admin origin + localhost in dev),
  `admin/.env.example` (variable NAMES only, no values:
  `DATABASE_URL`, `NEON_AUTH_BASE_URL`,
  `NEON_AUTH_COOKIE_SECRET`, `BLOB_V2_READ_WRITE_TOKEN`,
  `BLOB_V2_STORE_HOST`),
  `admin/README.md` (setup: env vars, how the first admin is
  created — Better Auth sign-up, then the exact SQL to insert the
  user id into `public.admin_users` with placeholders, never real
  values — the app-role `DATABASE_URL` operator step, how to run
  and build).
- `admin/src/lib/db.ts` (own lazy `pg` Pool, env-gated like the
  store's; reads `DATABASE_URL`), `admin/src/lib/auth/*` (Neon
  Managed Better Auth + `isAdminUser(userId)` checking
  `public.admin_users` where `is_active = true`, plus
  `requireAdminApiAccess` / page-guard helpers mirroring the old
  gate's behaviour — see `git show main:src/lib/auth/admin.ts`),
  `admin/src/lib/queries.ts`, `admin/src/lib/activity.ts`
  (`logAdminActivity`, best-effort, never throws),
  `admin/src/types/database.ts` (row types the admin needs; do NOT
  import from the store's `src/`).
- All admin pages are `force-dynamic`. No build-time DB access.

### Pages (Arabic-first, DESIGN.md tokens, no emoji, no red buttons)

- `/login` — Better Auth email+password sign-in; wrong credentials
  → generic Arabic error (do not leak which field failed); after
  login, users NOT in `admin_users` get a generic "no access" page
  (do not reveal admin existence details).
- `/` (dashboard) — plain DB counts only, no invented data: orders
  awaiting payment review, total products, active support
  conversations, new leads.
- `/products` — paginated list (newest first). `/products/new` and
  `/products/[id]` — create/edit form for the real columns
  (`name`, `name_ar`, `slug`, `description`, `model`, `condition`
  new/like_new, `price`, `price_on_inquiry`, `price_hidden`,
  `original_price`, `discount_percentage`, `storage`, `color`,
  `color_hex`, `image_url`, `stock_quantity`, `is_available`,
  `is_visible`, `is_featured`, `category_id`, `warranty_days`,
  `has_tax`, `show_tax_value`, `is_tax_exempt`, `tax_value`).
  Server-side validation; slug uniqueness enforced by the DB;
  empty allowed only where the column is nullable.
- `/orders` — list, `waiting_confirmation` first, newest first,
  paginated; each row: order number, customer name + phone,
  product, total, transaction reference, created at, payment
  status. Honest Arabic empty state when nothing is pending.
- `/orders/[id]` — review detail: receipt image fetched as a blob
  from the admin receipt-stream route (loading/error/retry states),
  full order + customer details, rejection reason when rejected.
  Verify (`تأكيد الدفع`) and Reject actions — reject requires a
  reason (max 1000 chars, client-side counter + server enforcement);
  after an action, re-fetch and show a clear Arabic success/error
  message; actions render ONLY while `waiting_confirmation`.
  For PDF receipts show a download/open link instead of an `<img>`.
- `/support` — inbox list (filter by status
  active/handed_off/closed, newest first, paginated).
  `/support/[id]` — messages in order + reply form (role `admin`,
  source `admin`, body 1–4000 chars), Takeover button (inserts a
  `support_handoffs` row and sets status `handed_off`), Close
  button (status `closed`).
- Shared admin layout + sidebar navigation (dashboard, products,
  orders, support). No link to the admin from the store app.

### Admin API routes (admin-guarded, all of them)

- `GET /api/admin/orders` — paginated list, pending first
  (`page` default 1, `limit` default 20, max 100).
- `GET /api/admin/orders/[id]` — one order with product.
- `GET /api/admin/orders/[id]/payment` — receipt stream: read the
  order, take `payment_receipt_url`, `get()` the private Blob,
  whitelist content types JPEG/PNG/WebP/PDF, force
  `Content-Disposition: attachment`, `X-Content-Type-Options:
  nosniff`, `Cache-Control: private, no-store`. 404 when missing.
- `POST /api/admin/orders/[id]/payment` — the review endpoint,
  same contract as the old one: body `{ decision:
  'verified' | 'rejected', rejection_reason?: string }`;
  `rejection_reason` required (1–1000 chars) for `rejected`;
  409 when the order is not `waiting_confirmation`; verify runs
  the L-4 stock decrement + `status = 'confirmed'` in the SAME
  transaction as the payment-status change; log the action to
  `admin_activity_log`; return the updated order.
- `GET/POST /api/admin/products`, `GET/PUT/DELETE
  /api/admin/products/[id]` — products management (same
  validation as the form; DELETE is a soft hide: set
  `is_visible = false`, never hard-delete a product that has
  orders — return 409 in that case).
- `GET /api/admin/support/conversations`,
  `GET /api/admin/support/conversations/[id]`,
  `POST /api/admin/support/conversations/[id]/reply`,
  `POST /api/admin/support/conversations/[id]/takeover`,
  `POST /api/admin/support/conversations/[id]/close`.
- `GET /api/admin/dashboard` — the dashboard counts.

## Rules (binding)

- Arabic-first UI; zero emoji anywhere; no red buttons (red for
  price only); Alexandria headlines / IBM Plex Sans Arabic body;
  midnight `#050507` / titanium `#F5F5F7`; radii 20px cards /
  14px controls; transform/opacity motion only;
  `prefers-reduced-motion` respected.
- Typed everywhere; no `any` where a real type exists; no invented
  data, prices, or counts; honest empty states; generic 500s (never
  leak SQL or stack traces); all JSON-body parse failures → 400,
  never 500.
- Never commit secrets or `.env` files. Never write any password
  (real or placeholder) into any file. Never invent an admin
  account — the first admin is created by the owner (see
  `admin/README.md`).
- Do NOT build OTP. Flag I-6 (phone-only customer auth, no OTP) as
  still pending owner decision in your final report.

## Verification

- Run `npm install --no-audit --no-fund` inside `admin/` first so
  its `tsc` can run. If the sandbox blocks the install, say so
  plainly and still deliver all the code.
- Verify with `npx tsc --noEmit` ONLY — in the repo root (store
  app) AND in `admin/`. Do NOT run `npm run build` in the sandbox
  (it fails there; the parent verifies the build).
- End with a report: exact files changed/added, `tsc` results for
  both apps, what is still open (new Neon project migrations NOT
  applied — separate task; first-admin creation — owner step;
  I-6 OTP pending; the store's support-chat client is not built
  yet, so admin replies wait in the DB until it ships).
