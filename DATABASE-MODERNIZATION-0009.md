# BOOX STORE — Database Modernization 0008–0010

**Status: prepared on `boox-store-2`; not applied to either Neon project. No live data was changed.**

This document records the read-only audit, the database changes prepared in Git, the security boundary, and the conditions required before any migration can be run.

## 1. Database identity — two different Neon projects

Two projects with materially different contents were discovered. They must not be treated as the same database.

| Project | Project ID | Public tables | Products | Orders | Customer sessions | RLS |
|---|---|---:|---:|---:|---:|---|
| `boox-store` | `still-grass-94993985` | 23 | 0 | 0 | 0 | Disabled on all 23 tables |
| `boox-store-v2` | `blue-fog-95735392` | 27 | 48 | 0 | 0 | Enabled on all 27 tables |

Both were inspected read-only on PostgreSQL 18.7. The v2 project has `customer_profiles`, OTP tables, `rate_limit_buckets`, and a `boox_app` login role. The original project does not show the same security/runtime layout.

The repository migration notes identify `still-grass-94993985` as the canonical project, but its inspected catalog has no products. The v2 project contains 48 products and a separate `boox_app` role; it is therefore a stronger candidate for the store dataset. **That does not prove it is the database used by the live Vercel deployment.**

The current deployment's `DATABASE_URL` could not be independently mapped to either Neon project. A Vercel domain-to-project lookup for `booxstore.dev` was denied (HTTP 403), so production ownership was not inferred from the domain or project name. The true runtime database remains unconfirmed.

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

## 7. Required rollout sequence

Before running any migration:

1. Confirm the Neon project ID actually used by the live Vercel `DATABASE_URL`. The candidate with 48 products is not proof of runtime binding.
2. Confirm the target has the required base tables/columns, including `customer_sessions`, `orders.payment_status`, `admin_users.shop_id`, and support tables.
3. Create/verify a restorable backup or isolated branch belonging to that exact project.
4. Apply `0008_customer_addresses.sql`.
5. Apply `0009_relational_orders_inventory.sql`.
6. Only for `boox-store-v2`, apply `neon/v2/0010_boox_app_new_tables_rls.sql` after confirming the app connects as `boox_app` rather than `neondb_owner`.
7. Verify schema, constraints, indexes, grants, RLS policies, and address session scoping.
8. Run integration checks for create order, same-key retry, cancel once, reactivate once, unpaid expiry, product deletion with historical order lines, and movement-ledger reconciliation.
9. Verify CI/preview first; production rollout is a separate approval.

A successful TypeScript build does not prove a migration was applied or that the runtime role can access the new tables.

## 8. Read-only operational verification

`neon/diagnostics/boox_store_post_migration_health.sql` is a post-migration report for the v2 schema. It checks database/role identity, expected tables, missing foreign-key indexes, RLS coverage and policy definitions, PUBLIC grants, product data anomalies, order/item total reconciliation, inventory movement deltas, duplicate default addresses, and table/index growth. It contains read-only SELECT statements and should be run after 0008, 0009, and v2/0010 on the confirmed target.

The v2 production inspection also surfaced one data-quality anomaly: a row named `منتج اختبار حذف 2` had `in_stock = true` while `stock_quantity = 0`. It was not changed or deleted; the source-of-truth decision for that test row remains a manual data-cleanup item.

## 9. Rollback posture and current boundary

The schema is additive. Existing order notes remain intact and the application retains a compatibility fallback. Do not drop `order_items`, `inventory_movements`, address records, new columns, or indexes as an automatic rollback after data begins flowing.

No migration was applied, no database backup was created/changed by this work, no live data was mutated, and no merge/deployment was performed. The remaining blocker is confirmation of the actual runtime Neon project.
