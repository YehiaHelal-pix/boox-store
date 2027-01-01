const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

const address = read('neon/0008_customer_addresses.sql')
const orders = read('neon/0009_relational_orders_inventory.sql')
const access = read('neon/v2/0010_boox_app_new_tables_rls.sql')
const commerce = read('neon/0011_commerce_operations.sql')
const backoffice = read('neon/0012_backoffice_procurement_loyalty.sql')
const installments = read('neon/0013_installment_leads.sql')
const health = read('neon/diagnostics/boox_commerce_operations_health.sql')
const architecture = read('BOOX-COMMERCE-DATABASE-ARCHITECTURE.md')

const requiredTables = [
  'store_locations', 'delivery_carriers', 'delivery_services', 'delivery_zones',
  'delivery_rate_cards', 'shipments', 'shipment_items', 'shipment_events',
  'delivery_attempts', 'cod_settlements', 'order_status_events',
  'return_cases', 'return_items', 'return_events', 'refunds',
  'inventory_locations', 'product_stock_balances', 'product_stock_movements',
  'stock_reservations', 'service_parts', 'part_stock_balances',
  'part_stock_movements', 'repair_jobs', 'repair_diagnostics', 'repair_quotes',
  'repair_quote_lines', 'repair_work_logs', 'repair_job_parts', 'repair_status_events',
  'warranty_policies', 'warranties', 'warranty_claims',
  'trade_in_assessments', 'trade_in_quotes', 'trade_in_events', 'trade_in_credits',
  'finance_providers', 'installment_programs', 'installment_applications',
  'installment_documents', 'installment_contracts', 'installment_schedule',
  'promotions', 'promotion_products', 'promotion_categories', 'coupons',
  'coupon_redemptions', 'payment_transactions', 'notification_outbox',
  'notification_attempts', 'shop_settings', 'installment_leads',
  'suppliers', 'supplier_products', 'purchase_orders', 'purchase_order_lines', 'goods_receipts', 'goods_receipt_lines', 'supplier_invoices', 'supplier_invoice_lines', 'supplier_payments', 'supplier_payment_events', 'stock_transfers', 'stock_transfer_lines', 'stock_counts', 'stock_count_lines', 'payment_transaction_events', 'refund_events', 'cod_settlement_events', 'installment_application_events', 'installment_contract_events', 'warranty_claim_events', 'coupon_redemption_events', 'carrier_webhook_inbox', 'loyalty_programs', 'loyalty_accounts', 'loyalty_ledger', 'store_credit_accounts', 'store_credit_ledger', 'gift_cards', 'gift_card_transactions', 'customer_notification_preferences', 'customer_consents', 'shipment_packages'
]

for (const table of requiredTables) {
  assert.match(commerce + '\\n' + backoffice + '\\n' + installments, new RegExp('CREATE TABLE public\\.' + table + '\\s*\\('), 'missing table ' + table)
}

assert.match(address, /CREATE TABLE IF NOT EXISTS public\.customer_addresses/)
assert.match(orders, /CREATE TABLE IF NOT EXISTS public\.order_items/)
assert.match(orders, /CREATE TABLE IF NOT EXISTS public\.inventory_movements/)

const sameShopForeignKeys = (commerce + '\n' + backoffice + '\n' + installments).match(/ADD CONSTRAINT fk_[a-z0-9_]+_same_shop\s+FOREIGN KEY\s*\(shop_id,[a-z0-9_]+\)\s+REFERENCES public\.[a-z0-9_]+\s*\(shop_id,[a-z0-9_]+\)/g) ?? []
assert.ok(sameShopForeignKeys.length >= 140, 'expected at least 140 composite same-shop FKs, found ' + sameShopForeignKeys.length)

const tenantDefaultDrops = commerce.match(/ALTER TABLE public\.[a-z0-9_]+ ALTER COLUMN shop_id DROP DEFAULT;/g) ?? []
assert.ok(tenantDefaultDrops.length >= 75, 'expected at least 75 tenant defaults to be removed, found ' + tenantDefaultDrops.length)
assert.match(commerce, /shop_id = NULLIF\(current_setting\('app\.shop_id',true\),''\)::uuid/)
assert.match(commerce, /CREATE POLICY legacy_boox_store_settings[\s\S]*?current_setting\('app\.shop_id',true\)/)
assert.match(commerce, /CREATE POLICY app_access ON public\.shops[\s\S]*?id = NULLIF\(current_setting\('app\.shop_id',true\),''\)::uuid/)
assert.match(commerce, /CREATE POLICY app_access ON public\.smart_invoice_data[\s\S]*?id = NULLIF\(current_setting\('app\.shop_id',true\),''\)::uuid/)
assert.match(commerce, /ALTER TABLE public\.admin_users ALTER COLUMN shop_id SET NOT NULL/)
assert.match(commerce, /CREATE TABLE public\.shop_settings[\s\S]*?PRIMARY KEY \(shop_id,setting_key\)/)

const indexNames = [...(commerce + '\\n' + backoffice + '\\n' + installments).matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX(?:\s+IF\s+NOT\s+EXISTS)?\s+([a-zA-Z0-9_]+)/g)].map((match) => match[1])
assert.equal(new Set(indexNames).size, indexNames.length, 'duplicate index names are not allowed')

for (const table of [
  'admin_activity_log', 'order_items', 'inventory_movements', 'product_stock_movements', 'part_stock_movements',
  'shipment_events', 'order_status_events', 'return_events', 'repair_diagnostics',
  'repair_status_events', 'trade_in_events', 'notification_attempts',
]) {
  assert.match(commerce, new RegExp('REVOKE UPDATE, DELETE ON TABLE[\\s\\S]*?public\\.' + table), table + ' should be append-only for the app role')
}
for (const table of [
  'supplier_payment_events', 'payment_transaction_events', 'refund_events', 'cod_settlement_events',
  'installment_application_events', 'installment_contract_events', 'warranty_claim_events',
  'coupon_redemption_events', 'loyalty_ledger', 'store_credit_ledger', 'gift_card_transactions',
  'customer_consents',
]) {
  assert.match(backoffice, new RegExp('REVOKE UPDATE,DELETE ON TABLE[\\s\\S]*?public\\.' + table), table + ' should be append-only for the app role')
}

assert.match(commerce, /device_serial_ciphertext/)
assert.match(commerce, /serial_number_hash/)
assert.match(commerce, /Private object-storage key/)
assert.doesNotMatch(commerce, /INSERT INTO public\.(delivery_carriers|finance_providers|installment_programs|coupons|promotions)\b/i,
  'do not seed fictitious carriers, banks, installment terms, coupons or campaigns')
assert.match(architecture, /Production database has not been migrated|Production branch remains unchanged|has not been migrated/i)
assert.match(health, /FROM pg_policies/)
const executableHealth = health.replace(/^\s*--.*$/gm, '').trim()
const healthStatements = executableHealth.split(';').map((statement) => statement.trim()).filter(Boolean)
assert.ok(healthStatements.length >= 8, 'expected the complete read-only health report')
for (const statement of healthStatements) {
  assert.match(statement, /^(SELECT|WITH)\b/i, 'health report statements must be read-only')
}

assert.match(installments, /CREATE TABLE public\.installment_leads[\s\S]*?consented_at TIMESTAMPTZ NOT NULL/)
assert.match(installments, /CREATE POLICY app_access ON public\.installment_leads[\s\S]*?current_setting\('app\.shop_id',true\)/)
assert.match(installments, /REVOKE UPDATE,DELETE ON public\.installment_leads FROM boox_app/)
assert.match(installments, /FOREIGN KEY\s*\(shop_id,product_id\)\s+REFERENCES public\.products\s*\(shop_id,id\)/)
assert.match(installments, /idx_installment_leads_product_fk/)
assert.doesNotMatch(installments, /shop_id UUID NOT NULL DEFAULT/i, 'installment leads must require explicit shop context')
const installmentDdl = installments.replace(/^\\s*--.*$/gm, '')
assert.doesNotMatch(installmentDdl, /(?:^|\\s)(?:card_number|cvv|otp|pin_code|national_id_number)\\s+[a-z_]+/im, 'the enquiry table must not define card credentials or identity-number columns')
assert.doesNotMatch(installments, /INSERT INTO public\.(finance_providers|installment_programs)\b/i, 'do not invent banks or financing programs')

assert.match(access, /customer_addresses_signed_session|customer_addresses/)
assert.match(orders, /valid_orders AS/)
for (const table of [
  'suppliers','supplier_products','purchase_orders','purchase_order_lines','goods_receipts','goods_receipt_lines',
  'supplier_invoices','supplier_invoice_lines','supplier_payments','supplier_payment_events','stock_transfers',
  'stock_transfer_lines','stock_counts','stock_count_lines','payment_transaction_events','refund_events',
  'cod_settlement_events','installment_application_events','installment_contract_events','warranty_claim_events',
  'coupon_redemption_events','carrier_webhook_inbox','loyalty_programs','loyalty_accounts','loyalty_ledger',
  'store_credit_accounts','store_credit_ledger','gift_cards','gift_card_transactions',
  'customer_notification_preferences','customer_consents','shipment_packages',
]) {
  assert.match(backoffice, new RegExp('ALTER TABLE public\\.' + table + ' ENABLE ROW LEVEL SECURITY'))
}

console.log('Commerce database schema checks passed: ' +
  requiredTables.length + ' domain tables, ' + sameShopForeignKeys.length +
  ' same-shop foreign keys, ' + tenantDefaultDrops.length +
  ' removed tenant defaults, ' + indexNames.length + ' unique index names.')
