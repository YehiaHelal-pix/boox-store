# Boox Store — Commerce Operations Database Foundation

**Scope:** Neon project `boox-store-v2` (`blue-fog-95735392`), PostgreSQL 18.7.  
**Migration chain:** `0008` → `0009` → `v2/0010` → `0011` → `0012` → `0013` (installment enquiries).  
**Status:** Schema and isolated tests completed. Production database has not been migrated, application code has not been switched, and no deployment has been made.

## 1. What the database now models

The existing product, order, customer, maintenance-request, trade-request, payment-proof, and support tables remain in place. The migration adds a relational operations layer instead of replacing those tables.

| Domain | New entities | What they record |
|---|---|---|
| Delivery | `store_locations`, `delivery_carriers`, `delivery_services`, `delivery_zones`, `delivery_rate_cards`, `shipments`, `shipment_items`, `shipment_events`, `delivery_attempts`, `cod_settlements` | Branch/warehouse origins, delivery coverage and tariffs, parcel snapshots, carrier tracking, failed attempts, proof-object keys, COD collections and carrier reconciliation |
| Orders and after-sales | `order_status_events`, `return_cases`, `return_items`, `return_events`, `refunds` | Auditable order lifecycle, partial returns, return inspection/disposition, refund approval and settlement |
| Stock | `inventory_locations`, `product_stock_balances`, `product_stock_movements`, `stock_reservations` | Per-location available/reserved/damaged stock, immutable quantity deltas, expiry and release of reservations |
| Repair workshop | `service_parts`, `part_stock_balances`, `part_stock_movements`, `repair_jobs`, `repair_diagnostics`, `repair_quotes`, `repair_quote_lines`, `repair_work_logs`, `repair_job_parts`, `repair_status_events` | Device intake, diagnosis, estimate versions and acceptance, technician work, spare-part usage and job history |
| Warranty | `warranty_policies`, `warranties`, `warranty_claims` | Warranty rules and validity, device/order association, claims and covered repair value |
| Trade-in / exchange | `trade_in_assessments`, `trade_in_quotes`, `trade_in_events`, `trade_in_credits` | Device inspection and grading, valuation versions, customer decision history and credit applied to a new order |
| Installments | `finance_providers`, `installment_programs`, `installment_applications`, `installment_documents`, `installment_contracts`, `installment_schedule`, `installment_leads` | Bank/issuer program configuration, applications/contracts, private document references and a separate public enquiry intake that does not claim approval or bank partnership |
| Marketing | `promotions`, `promotion_products`, `promotion_categories`, `coupons`, `coupon_redemptions` | Campaign windows, eligible catalog scope, stacking/priority rules, code limits and order-level redemption records |
| Financial and messaging | `payment_transactions`, `notification_outbox`, `notification_attempts` | Idempotent collections/refunds/deposits/COD/installment transactions and retryable customer communications |
| Procurement and stock control | `suppliers`, `supplier_products`, `purchase_orders`, `goods_receipts`, supplier invoices/payments, `stock_transfers`, `stock_counts` | Supplier catalogue, purchase approvals, partial receiving/rejections, payable tracking, inter-location transfers and count reconciliation |
| Retention and customer governance | `loyalty_programs`, `loyalty_accounts`, `loyalty_ledger`, store-credit ledgers, gift cards, consent and notification preferences | Append-only points/credit/gift-card movements, per-channel customer preferences and consent history |
| Financial and carrier event audit | Payment/refund/COD/installment/warranty/coupon event tables, `carrier_webhook_inbox`, `shipment_packages` | Immutable status transitions, idempotent webhook intake, and parcel-level tracking for multi-package shipments |

The new tables are related to the existing `orders`, `order_items`, `products`, `categories`, `maintenance_requests`, `trade_requests`, `customer_profiles` and `shops` records through foreign keys. Child/event rows are retained rather than cascading away with a commercial record.

## 2. Important data rules

- Money in the new operational tables is stored as integer minor units (for example, piasters in EGP), with an explicit three-letter currency code. This avoids floating-point arithmetic for charges and refunds.
- Orders and stock reservations use idempotency keys. A retry should return the original operation, not create a second shipment, reserve stock twice, or redeem a coupon twice.
- Shipment, repair, return and trade-in events are chronological records. Selected event/ledger tables, including admin activity, order lines, shipment/repair/order histories, stock movements, payments/refunds/COD/installment/warranty/coupon events, loyalty/store-credit/gift-card ledgers and customer consents, are append-only for `boox_app`; update/delete privileges are revoked.
- Delivery events and attempts are separate: a carrier scan does not itself mean that a delivery attempt was successful.
- COD is represented as an amount due, amount collected and a separate settlement/reconciliation lifecycle. A delivered shipment is not automatically treated as cash received by the store.
- Repair quotes are versioned. A revised estimate does not overwrite the previous quote.
- Trade-in assessments and quotes are separate records so changes in device condition or valuation remain auditable.
- Installment programs hold the bank/provider terms as configured by the owner. No interest rate, fee, tenor, bank partnership or eligibility rule has been invented or seeded.
- Identity documents, receipts, shipment labels and proof-of-delivery media are represented by private object-storage keys, not file bytes or public URLs in Postgres.
- IMEI/serial data is designed for application-side encryption or keyed hashing. Raw device identifiers must not be stored in plaintext.

## 3. Shop isolation and database permissions

Migration `0011` adds a `shop_id` foreign key to 26 existing business tables and gives the new operational tables the same scope. The existing Boox Store shop is stamped as the default value for existing single-shop records. The RLS policy itself is fail-closed: without a transaction-local `app.shop_id`, the application role sees no shop rows.

Policies use the transaction-local PostgreSQL setting `app.shop_id` with no default fallback. Missing or empty context returns no rows and rejects writes. The `shops` identity table and `smart_invoice_data` are scoped to the selected shop as well. Every database transaction must set this value after resolving the authenticated shop on the server; do not take a shop ID directly from an untrusted request body. This is deliberately fail-closed.

Customer address rows have an additional condition: `app.customer_session_id` must match the server-verified customer session. This is in addition to shop scope.

The application role `boox_app` was verified with `BYPASSRLS = false`. The database owner role is privileged and must not be used for application traffic. The schema test also confirmed that append-only ledgers are insertable but not updateable/deletable by `boox_app`.

**Cutover gate:** The current `src/lib/db.ts` pool does not yet establish `app.shop_id` for every transaction, and existing routes use that pool directly. Consequently, this migration must NOT be applied to production until a server-side tenant-aware transaction layer is implemented and all queries are routed through it. Without that application change, the fail-closed policies intentionally block the existing app role from reading/writing shop data. Application authorization must derive the shop context from an authenticated server-side session.

## 4. Compatibility and cutover rules

These tables are intentionally not silently made the new source of truth yet:

1. The existing stock quantity on `products` remains the live legacy stock field. `product_stock_balances` is not seeded because the real warehouse/location and a verified stock reconciliation are still required. Do not run both stock systems in parallel without one authoritative transaction service.
2. Existing coupon configuration remains in `site_settings.store_coupons` (and its current code fallback) until the app is deliberately switched to `coupons` / `promotions`. Do not delete the JSON configuration during the schema migration.
3. Existing order payment-proof fields remain for backwards compatibility. New collection/refund/repair/installment events should be written through `payment_transactions` only after the payment API is adapted and reconciliation is tested.
4. Existing `maintenance_requests` and `trade_requests` remain as customer-facing intake records. Staff operations are represented by `repair_jobs` and the trade-in assessment/quote lifecycle.
5. Carrier integrations, finance-provider terms, delivery zones, tariffs, service-part catalogues, warranty terms and campaigns remain unseeded until the owner confirms the actual business relationships and operating rules.

## 5. Verification evidence

On an isolated temporary branch cloned from the owner-selected production branch:

- Dependencies `0008`, `0009`, `v2/0010` and the commerce foundation `0011` completed as a 522-statement migration.
- 50 operational tables were added in the core operations layer, `shop_settings` was added for tenant configuration, and 32 backoffice/retention/event tables were added in 0012. The 0011 core schema has 81 public tables; 0012 adds 32 and 0013 adds one installment-enquiry table, bringing the final rehearsal to 114 public tables. All 114 public tables have RLS enabled. The tenant scope covers 78 columns after 0011, expands to 110 after 0012, and to 111 after 0013.
- All 77 fixed-shop defaults were removed; 94 composite same-shop foreign keys in 0011, expanding to 139 after 0012 and 140 after 0013 were added with matching unique parent indexes.
- `shops`, `smart_invoice_data`, `shop_settings`, and legacy `site_settings` policies were explicitly scoped; legacy settings remain restricted to the original Boox Store.
- The read-only foreign-key/index audit returned zero foreign-key columns without a leading-key index.
- Tenant policies were hardened to fail closed: no `app.shop_id` means zero visible shop rows. The app-context adapter is therefore a mandatory prerequisite to production rollout.
- `boox_app` had the required CRUD grants and still had `BYPASSRLS = false`.
- Customer session A could read only its own address, session B could read only its own address, and a request with no customer-session context saw zero address rows.
- A non-matching `app.shop_id` saw zero shipment and repair rows.
- Append-only checks confirmed that the app role can insert stock-ledger rows but cannot update them, and cannot delete repair history.
- A 55-statement workflow fixture covering shipments, delivery attempts, COD, returns/refunds, repair, spare parts, warranties, trade-in, installment applications/contracts/schedules, promotions, coupons, payments, stock and notifications passed on an earlier rehearsal of the same table definitions. The final version was then rechecked for indexes, RLS and restricted grants.

All synthetic test rows were created only on temporary branches. The final temporary migration branch is discarded after verification.

## 6. Installment enquiry boundary (0013)

The customer-facing `/installments` page records an `installment_leads` enquiry only. The customer may specify a preferred card issuer and a preferred tenor for follow-up. These are preferences, not a listed offer or a confirmed bank partnership. No bank provider/program is seeded by this migration.

The public API validates the Egyptian mobile, records explicit contact consent, resolves the BOOX tenant from the server-only `BOOX_STORE_SHOP_ID` environment value, and writes through `withTenantTransaction`. The adapter requires `current_user = 'boox_app'`, `BYPASSRLS = false`, and transaction-local `app.shop_id`. The table does not collect full card numbers, CVV, PIN, OTP, national ID numbers or document images. It is insert/select only for the application role; staff changes must be added through a separately authorized admin service and audit trail.

Before the enquiry endpoint can accept writes in production, apply migration 0013 after the existing chain and set `BOOX_STORE_SHOP_ID` to the real BOOX shop UUID in the server environment. The app's deployed `DATABASE_URL` must authenticate as `boox_app`, not the owner role. This is a hard fail-closed gate; without it the API returns a service-unavailable response rather than writing without tenant context.

## 7. Production boundary and next engineering work

The live production branch remains unchanged. Before any live migration:

1. Confirm the deployed Vercel `DATABASE_URL` points to project `blue-fog-95735392` and uses `boox_app`, not `neondb_owner`; set the server-only `BOOX_STORE_SHOP_ID` to the actual BOOX shop UUID.
2. Verify stable `SESSION_COOKIE_SECRET`, Neon Auth secrets and the production app's environment configuration without exposing secret values.
3. Confirm the current backup branch and recovery procedure. The Neon Free plan does not support branch protection; treat that as an operational limitation.
4. Apply `0008` → `0009` → `v2/0010` → `0011` in an approved production window, then run the operations health report.
5. Implement application services and integration tests for checkout, shipment creation/tracking, COD reconciliation, returns/refunds, repair quote acceptance/parts usage, warranty claims, trade-in credit, installment schedule/payment, coupon limits and stock reconciliation.
6. Only after Preview passes should production code and data cutover be considered, each with separate approval.

A successful schema migration does not implement the application APIs, connect a carrier, establish a bank agreement, or configure Vercel secrets.
