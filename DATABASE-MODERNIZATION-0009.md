# BOOX STORE — Database Modernization 0008–0010

**Status: target selected by owner = `boox-store-v2`; 0008–0010 passed an isolated temporary-branch rehearsal and were discarded. Not applied to production. No live data was changed.**

This document records the read-only audit, the database changes prepared in Git, the security boundary, and the conditions required before any migration can be run.

## 1. Database identity — two different Neon projects

Two projects with materially different contents were discovered. They must not be treated as the same database.

| Project | Project ID | Public tables | Products | Orders | Customer sessions | RLS |
|---|---|---:|---:|---:|---:|---|
| `boox-store` | `still-grass-94993985` | 23 | 0 | 0 | 0 | Disabled on all 23 tables |
| `boox-store-v2` | `blue-fog-95735392` | 27 | 48 | 0 | 0 | Enabled on all 27 tables |

Both were inspected read-only on PostgreSQL 18.7. The v2 project has `customer_profiles`, OTP tables, `rate_limit_buckets`, and a `boox_app` login role. The original project does not show the same security/runtime layout.

The repository migration notes identify `still-grass-94993985` as the historical project, but its inspected catalog has no products. On 2027-01-01 the owner explicitly selected `blue-fog-95735392` as the production database. Its default branch is named `production`, is Ready, and contains 48 products and a separate `boox_app` role. This is now the approved production target. **It still does not prove that the live Vercel deployment's `DATABASE_URL` points to it.**

The application code creates its PostgreSQL pool from `process.env.DATABASE_URL`; it does not assert the runtime database name or role. Vercel reports `booxstore.dev` as a verified domain and associates it with project ID `prj_QeP9psFA2g1J6PcaHZuaksMkBZi0`, but project lookup, deployment lookup, and environment-variable listing return not-found/forbidden through the connected Vercel account. The repository is also reported as not linked to a Vercel project. Therefore the deployed `DATABASE_URL` and connected role remain unverified. Do not infer that the website uses v2 from its public product catalogue alone.

## 2. Read-only audit findings

### Original `boox-store` project

- 23 tables in `public`; 0 products, 0 orders, and 0 customer sessions at inspection time.
- RLS disabled on all 23 public tables.
- No `PUBLIC` table ACL grants were observed; tables were owned by `neondb_owner`.
- Three of 13 inspected foreign-key columns lacked a leading-key index: `admin_users.shop_id`, `support_conversations.order_id`, and `support_proposals.conversation_id`.
- Only `pg_trgm` and `plpgsql` extensions were present in the inspected database; `pg_stat_statements` was not present, so query-level latency statistics were unavailable.

### `boox-store-v2` project

- 27 public tables; 48 products and 0 orders/customer sessions at inspection time.
- RLS enabled on all 27 tables; policies for `boox_app` include broad `USING (true) WITH CHECK (true)` access on sensitive tables. RLS is enabled but not forced.
- `boox_app` is a non-superuser login role with `BYPASSRLS = false`. `neondb_owner` has `BYPASSRLS = true`, so the runtime connection must be confirmed before treating RLS as an effective database boundary.
- `boox_app` has explicit, table-specific grants. Default privileges inspected for the public schema do not automatically grant future tables to `boox_app`.
- `admin_users.shop_id` already has a leading-key index, so the common migration's `IF NOT EXISTS` statement does not duplicate it. The support conversation/proposal foreign keys still lack a leading-key index.
- `customer_addresses`, `order_items`, and `inventory_movements` do not exist yet.
- The default `production` branch is currently not protected. The existing backup branch `backup-pre-0007-20270101` is also not protected. Both should be protected before a production rollout.

These are snapshots of the inspected branches and counts at the audit time. They do not prove which database is bound to production.

## 3. Migration 0008 — customer address book

`neon/0008_customer_addresses.sql` adds:

- `customer_addresses`, linked to the server-signed `customer_sessions.session_id` (TEXT).
- Recipient and delivery-address fields with bounded text validation.
- Paired latitude/longitude checks and geographic range checks.
- A session-scoped lookup index and a partial unique index enforcing one default address per session.
- An `updated_at` trigger using the existing `public.set_updated_at()` function.

The account API now sets the transaction-local PostgreSQL setting `app.customer_session_id` from a server-verified HttpOnly session cookie before reading or changing addresses. That gives the v2 RLS policy a database-verifiable session context. The API also filters every operation by the same session ID, serializes default-address writes and deletes, and does not accept a session ID from the browser body. Production must configure a stable `SESSION_COOKIE_SECRET` of at least 32 characters; the code's ephemeral fallback is not suitable for a multi-instance production deployment.

## 4. Migration 0009 — relational orders and inventory ledger

`neon/0009_relational_orders_inventory.sql` is additive and keeps `BOOX_ORDER_V1:` data in `orders.notes` for backwards compatibility.

### Orders and idempotency

Adds `orders.idempotency_key UUID`, `subtotal_cents`, `discount_cents`, and `coupon_code`, with nonnegative/format constraints. Version-1 metadata is parsed and backfilled conservatively. Invalid keys remain NULL; if legacy duplicates exist, the oldest order retains the key before the unique partial index is created.

The checkout service now finds retries through the indexed UUID column instead of scanning free-form notes. It continues writing the version-1 notes payload as a compatibility fallback until all readers have moved.

### Relational order items

Creates `order_items` with an immutable purchase-time name, nullable product reference, line number, quantity, integer-cent unit price, generated line total, and JSONB snapshot for model/storage/colour/condition.

Legacy item snapshots are backfilled from valid order notes without rewriting or deleting those notes. The backfill is all-or-nothing per order: if any line is invalid or exceeds the order limits, no relational rows are created for that order and the old notes fallback remains available. Admin order queries and customer payment tracking read relational order items first, then fall back to the old notes representation.

### Inventory movement ledger

Creates `inventory_movements` with an event UUID, optional order reference for manual adjustments, product snapshot, movement type, quantity, and before/after stock values.

SQL invariants:
- Reservation/sale: `stock_before - quantity = stock_after`.
- Release/return: `stock_before + quantity = stock_after`.
- Adjustment: no order reference, non-zero delta, and quantity equal to the absolute delta.

Order creation writes item rows and reservation movements in the same transaction as the order, stock decrement, and coupon usage. Cancellation, reactivation, and unpaid-reservation expiry write corresponding release/reservation movements in their transaction.

**No historical inventory movements are fabricated.** A present-day stock balance is not reliable proof of which legacy orders caused it. The ledger starts with new movements after the schema and compatible application code are both active.

## 5. v2-specific security migration 0010

`neon/v2/0010_boox_app_new_tables_rls.sql` is explicitly for `blue-fog-95735392`; it must not be run against the older project without reviewing its role and RLS architecture.

It grants `boox_app` only the table privileges the new application paths need:
- `customer_addresses`: SELECT, INSERT, UPDATE, DELETE.
- `order_items`: SELECT, INSERT.
- `inventory_movements`: SELECT, INSERT.

It enables RLS on each new table. Address rows are restricted by `app.customer_session_id`, which the API sets transaction-locally from the verified cookie. The order and inventory ledger tables receive the same server-role access pattern already used by the v2 schema; they are not exposed to `PUBLIC`.

The v2 project already has broad `app_access` policies on several existing tables. This migration does not claim to retrofit tenant isolation across all existing tables. A separate RLS review is required if the architecture will ever host multiple unrelated stores/tenants in the same database.

## 6. Application changes on `boox-store-2`

1. Checkout retry lookup uses the indexed `orders.idempotency_key`.
2. Order creation writes relational line snapshots and inventory reservation events atomically.
3. Admin and customer tracking queries read relational order items first, with legacy fallback.
4. Cancellation/reactivation/expiry record inventory movements.
5. Customer-address API sets a session-local RLS context and scopes each read/write to the verified customer session.
6. New schema types and CI regression checks cover the relational rows, idempotency lookup, inventory ledger, v2 grants/policies, and address API session context.

## 7. Rehearsal and production baseline — 2027-01-01

The owner-selected target was inspected again read-only:

- Project `blue-fog-95735392`, branch `br-quiet-bird-bhi2ny7y` (`production`), database `neondb`, PostgreSQL 18.7, region `aws-eu-central-1`.
- 48 products, 0 orders, 1 admin row, 0 customer sessions. The product table contains one inconsistent test row (`in_stock = true`, `stock_quantity = 0`); it was not changed.
- `boox_app` exists and has `BYPASSRLS = false`; `neondb_owner` is the owner and has `BYPASSRLS = true`.
- Production still has no `customer_addresses`, `order_items`, `inventory_movements`, or `orders.idempotency_key`.

### Isolated rehearsal

`0008_customer_addresses.sql`, `0009_relational_orders_inventory.sql`, and `0010_boox_app_new_tables_rls.sql` were executed in order through Neon's temporary migration branch, cloned from the selected production branch. All statements completed. Checks confirmed the three tables, `orders.idempotency_key`, RLS on each new table, and the expected table grants for `boox_app`. The `boox_app` role could read/insert the new order and movement tables and perform CRUD on addresses while retaining `BYPASSRLS = false`.

A two-session RLS test inserted two synthetic customer sessions and two addresses on the temporary branch. With `app.customer_session_id` set to session A, the role saw only A's address; with session B, it saw only B's address; with no session context, it saw zero addresses. All synthetic test rows were deleted. The temporary migration branch was then discarded. A fresh read-only query confirmed production remained unchanged and the temporary branch was gone.

### Existing recovery points

- Existing manual snapshot: `snap-round-fog-bho8755e`, timestamp `2027-01-01T10:48:55Z`, size about 33.9 MB.
- Older snapshot: `snap-round-fog-bho8755e`, timestamp `2027-01-01T10:48:55Z` (about 33.9 MB), and older branch `backup-pre-0007-20270101` at `2027-01-01T10:57:45Z`. Read-only comparison showed the older branch is NOT a current-production backup: it has 0 products, 0 admin rows, and 21 public tables versus 48 products, 1 admin row, and 27 public tables on production.
- Created a new exact point-in-time child branch `backup-pre-0008-0010-20270101` (`br-dry-field-bhz4tn0o`) from production at parent LSN `0/2D622B8`, timestamp `2027-01-01T16:14:06Z`. It is Ready and has no compute attached (`no_compute=true`), so it is a current recovery branch without extra compute usage.
- A new manual snapshot request was rejected because the project's snapshot limit is already reached. No snapshot was deleted. An attempt to protect the new backup branch was rejected because branch protection is unavailable on the current Free plan. The production branch is also unprotected; treat this as an operational limitation, not a verified protection control.

Before running any migration:

1. Obtain access to the Vercel project that owns `booxstore.dev` and inspect Production environment-variable metadata without revealing secret values. Confirm `DATABASE_URL` host/project and the connected database role. It must target `blue-fog-95735392` and use `boox_app`, not `neondb_owner`.
2. Confirm stable production values for `SESSION_COOKIE_SECRET` (32+ characters), `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` (32+ characters), and the required runtime settings. Do not paste secret values into chat.
3. Use the new `backup-pre-0008-0010-20270101` branch as the current pre-migration recovery point. The older `backup-pre-0007-20270101` branch is stale and must not be treated as a current backup. Branch protection is unavailable on the current Neon Free plan (confirmed by API); production and backup are therefore not protected against accidental branch-level changes. Do not delete existing snapshots or branches without explicit approval.
4. Confirm the target still has the required base tables/columns, including `customer_sessions`, `orders.payment_status`, `admin_users.shop_id`, `public.set_updated_at()`, and support tables.
5. Apply `0008_customer_addresses.sql`.
6. Apply `0009_relational_orders_inventory.sql`.
7. Only on this v2 project, apply `neon/v2/0010_boox_app_new_tables_rls.sql` after confirming the runtime uses `boox_app`.
8. Verify schema, constraints, indexes, grants, RLS policies, and address session scoping.
9. Run integration checks for create order, same-key retry, cancel once, reactivate once, unpaid expiry, product deletion with historical order lines, and movement-ledger reconciliation.
10. Deploy and verify a preview against this target first; only then request separate explicit approval for production deployment and live migration.

A successful TypeScript build does not prove a migration was applied or that the runtime role can access the new tables.

## 8. Read-only operational verification

`neon/diagnostics/boox_store_post_migration_health.sql` is a post-migration report for the v2 schema. It checks database/role identity, expected tables, missing foreign-key indexes, RLS coverage and policy definitions, PUBLIC grants, product data anomalies, order/item total reconciliation, inventory movement deltas, duplicate default addresses, and table/index growth. It contains read-only SELECT statements and should be run after 0008, 0009, and v2/0010 on the confirmed target. The report itself has not yet been run against a migrated production schema because production migrations remain unapplied.

The v2 production inspection also surfaced one data-quality anomaly: a row named `منتج اختبار حذف 2` had `in_stock = true` while `stock_quantity = 0`. It was not changed or deleted; the source-of-truth decision for that test row remains a manual data-cleanup item.

## 9. Rollback posture and current boundary

The schema is additive. Existing order notes remain intact and the application retains a compatibility fallback. Do not drop `order_items`, `inventory_movements`, address records, new columns, or indexes as an automatic rollback after data begins flowing.

No migration was applied to production, no live data was mutated, no merge/deployment was performed, and the temporary rehearsal branch was discarded. Existing older snapshot/branch were not modified. A new current-state backup branch was created without a compute; branch protection was attempted but the Free plan rejected it. The remaining blockers are Vercel runtime binding/role verification, a protection/recovery-control decision, and an approved rollout window. The existing CI build is green, but build success does not substitute for database integration tests.
