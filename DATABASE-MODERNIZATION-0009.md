# BOOX STORE — Database Modernization 0008/0009

**Status: prepared on `boox-store-2`; not applied to either Neon production project.**

This document records the database work, its evidence boundary, and the controlled rollout required before the application can depend on the new schema.

## 1. Database identity and evidence

The repository's `NEON-MIGRATION-PLAN.md` and rebuild notes identify the canonical Boox Store database as:

- Neon project: `boox-store`
- Project ID: `still-grass-94993985`
- Branch ID inspected: `br-royal-firefly-bg6xem88`
- Database: `neondb`
- PostgreSQL: `18.7`

A second Neon project named `boox-store-v2` also exists (`blue-fog-95735392`) and has a different schema and backup branch. The current Vercel runtime's `DATABASE_URL` could not be independently tied to either project from the connected deployment context. Therefore, neither project's production schema has been changed.

Read-only inspection of the repository-designated `boox-store` database found:

- 23 tables in `public`.
- No `public` table had RLS enabled.
- No table ACL entry granted privileges to `PUBLIC`; the tables were owned by `neondb_owner`.
- 13 foreign keys were inspected; three lacked a leading-key index: `admin_users.shop_id`, `support_conversations.order_id`, and `support_proposals.conversation_id`.
- Exactly zero orders and zero customer sessions were present at the time of the read-only count.
- No `pg_stat_statements` extension was installed, so query-level latency analysis was not available from this inspection.

These observations describe the inspected project and timestamp only. They do not prove which project is currently serving the public site.

## 2. Migration 0008 — customer address book

`neon/0008_customer_addresses.sql` adds:

- `customer_addresses`, bound to the server-signed `customer_sessions.session_id` (TEXT).
- Validated recipient/address fields and paired latitude/longitude constraints.
- A session-scoped lookup index and a partial unique index enforcing one default address per session.
- An `updated_at` trigger using the existing `public.set_updated_at()` function.

This migration has not been applied to Neon. The new account page and address API require it before runtime use.

## 3. Migration 0009 — relational orders and inventory ledger

`neon/0009_relational_orders_inventory.sql` is additive and preserves the existing `BOOX_ORDER_V1:` metadata in `orders.notes` for compatibility.

### Orders and idempotency

Adds `orders.idempotency_key UUID`, `subtotal_cents`, `discount_cents`, and `coupon_code`. Existing version-1 order metadata is parsed and backfilled conservatively. Invalid keys are left NULL; duplicate legacy keys are assigned only to the oldest order before the unique partial index is created.

The checkout service now looks up retries by the indexed UUID column instead of scanning free-form notes. It still writes the version-1 notes payload as a compatibility fallback.

### Relational order items

Creates `order_items` with:

- A stable line number per order.
- Product ID (nullable after product deletion) plus the immutable product-name snapshot.
- Quantity and unit price stored as integer cents.
- Generated `line_total_cents`.
- A JSONB product snapshot for model, storage, colour, and condition.

Legacy lines are backfilled from valid order-note metadata. The migration does not rewrite or delete old order notes.

Admin order queries and customer payment tracking now read relational order items first. The existing notes parser remains a fallback for historical records.

### Inventory movement ledger

Creates `inventory_movements` with an event UUID, optional order reference for manual adjustments, product snapshot, movement type, quantity, and before/after stock values.

Movement invariants are enforced in SQL:

- Reservation/sale: `stock_before - quantity = stock_after`.
- Release/return: `stock_before + quantity = stock_after`.
- Adjustment: no order reference, a non-zero delta, and quantity equal to the absolute delta.

Order creation writes its line items and reservation movements in the same transaction as the order, stock decrement, and coupon usage. Cancellation, reactivation, and unpaid-reservation expiry write the matching release/reservation movements in their own order transaction.

**Historical ledger entries are deliberately not fabricated.** A current stock balance is not proof of which historical orders caused it. The ledger begins recording movements once the migration and compatible application code are deployed.

### Indexes

The migration adds:

- A unique partial index for order idempotency keys.
- A partial index for unpaid reservation expiry scans.
- Order-item indexes by order/line and product.
- Inventory movement indexes by product/time, order/time, and event.
- The three missing foreign-key leading-key indexes identified in the read-only audit.

## 4. Application changes

The application code on `boox-store-2` now:

1. Uses `orders.idempotency_key` for retry lookup.
2. Writes `order_items` and stock reservation movements atomically with order creation.
3. Reads relational order items before falling back to `orders.notes`.
4. Writes movement records for cancellation, reactivation, and unpaid reservation expiry.
5. Handles deleted catalogue products without inventing a stock row or blocking unrelated inventory releases.

## 5. Required deployment order

Do not point the live application at this schema until the following are completed against the confirmed runtime database:

1. Confirm the Neon project ID used by the production `DATABASE_URL`. Do not infer it from project names.
2. Confirm the base migrations `0001`–`0004` are present, including `customer_sessions`, `orders.payment_status`, `admin_users.shop_id`, and the support tables.
3. Create/verify a restorable backup or isolated branch for that exact project.
4. Apply `0008_customer_addresses.sql` before enabling the account address book.
5. Apply `0009_relational_orders_inventory.sql` and verify the new columns, constraints, indexes, and foreign keys.
6. Test a real preview flow: create order, retry with the same idempotency key, cancel once, reactivate once, expire an unpaid reservation, delete a product with historical order lines, and inspect the movement ledger after each step.
7. Verify CI and preview behavior before separately approving production rollout.

A successful TypeScript build alone is not a database migration test.

## 6. Security boundary still open

The audited database had RLS disabled on all 23 public tables. Its owner-only ACLs prevented `PUBLIC` access, but the inspected application connection role was `neondb_owner`, not a restricted runtime role.

Do not enable RLS without a verified per-request tenant/customer identity design and matching policies; doing so prematurely can lock the application out. Do not create a login role or rotate `DATABASE_URL` without a credential generated and stored through the approved secret-management path.

The next security work should be a separate least-privilege runtime-role design and RLS policy review. It is not silently bundled into this migration.

## 7. Rollback posture

The schema changes are additive. The application retains the old order-note representation, so reverting application code to a version that reads notes remains possible after the migrations. Do not drop `order_items`, `inventory_movements`, the new indexes, or address records as an automatic rollback: the new ledger and address data become business records once production use begins.

No migration, backup, live data mutation, merge, or deployment has been performed by this work.
