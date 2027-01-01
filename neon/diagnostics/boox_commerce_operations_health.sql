-- Read-only post-migration health report for Boox Store commerce operations.
-- Run after 0008, 0009, v2/0010 and 0011 on the confirmed boox-store-v2 target.
-- Every statement is SELECT-only.

SELECT current_database() AS database_name,
       current_user AS connected_role,
       current_setting('server_version') AS postgres_version,
       (SELECT count(*) FROM public.shops WHERE slug = 'booxstore' AND is_active) AS active_boox_store_rows,
       (SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user) AS current_role_bypasses_rls;

SELECT expected.table_name,
       (to_regclass('public.' || expected.table_name) IS NOT NULL) AS exists
FROM (VALUES
 ('customer_addresses'),('order_items'),('inventory_movements'),('shop_settings'),('installment_leads'),
 ('store_locations'),('delivery_carriers'),('delivery_services'),('delivery_zones'),
 ('delivery_rate_cards'),('shipments'),('shipment_items'),('shipment_events'),
 ('delivery_attempts'),('cod_settlements'),('order_status_events'),
 ('return_cases'),('return_items'),('return_events'),('refunds'),
 ('inventory_locations'),('product_stock_balances'),('product_stock_movements'),('stock_reservations'),
 ('service_parts'),('part_stock_balances'),('part_stock_movements'),
 ('repair_jobs'),('repair_diagnostics'),('repair_quotes'),('repair_quote_lines'),
 ('repair_work_logs'),('repair_job_parts'),('repair_status_events'),
 ('warranty_policies'),('warranties'),('warranty_claims'),
 ('trade_in_assessments'),('trade_in_quotes'),('trade_in_events'),('trade_in_credits'),
 ('finance_providers'),('installment_programs'),('installment_applications'),
 ('installment_documents'),('installment_contracts'),('installment_schedule'),
 ('promotions'),('promotion_products'),('promotion_categories'),('coupons'),('coupon_redemptions'),
 ('payment_transactions'),('notification_outbox'),('notification_attempts'),('suppliers'),('supplier_products'),('purchase_orders'),('purchase_order_lines'),('goods_receipts'),('goods_receipt_lines'),('supplier_invoices'),('supplier_invoice_lines'),('supplier_payments'),('supplier_payment_events'),('stock_transfers'),('stock_transfer_lines'),('stock_counts'),('stock_count_lines'),('payment_transaction_events'),('refund_events'),('cod_settlement_events'),('installment_application_events'),('installment_contract_events'),('warranty_claim_events'),('coupon_redemption_events'),('carrier_webhook_inbox'),('loyalty_programs'),('loyalty_accounts'),('loyalty_ledger'),('store_credit_accounts'),('store_credit_ledger'),('gift_cards'),('gift_card_transactions'),('customer_notification_preferences'),('customer_consents'),('shipment_packages')
) AS expected(table_name)
ORDER BY expected.table_name;

SELECT c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced,
       EXISTS (
         SELECT 1 FROM pg_policies p
         WHERE p.schemaname='public' AND p.tablename=c.relname
           AND p.policyname='app_access' AND p.roles::text LIKE '%boox_app%'
           AND p.qual ILIKE '%shop_id%'
       ) AS has_shop_scoped_app_policy
FROM pg_class c
JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
  AND EXISTS (
    SELECT 1 FROM information_schema.columns col
    WHERE col.table_schema='public' AND col.table_name=c.relname AND col.column_name='shop_id'
  )
ORDER BY c.relname;

WITH fk_columns AS (
 SELECT c.conrelid AS relation_id,
        c.conrelid::regclass AS table_name,
        a.attname AS column_name,
        c.conname
 FROM pg_constraint c
 CROSS JOIN LATERAL unnest(c.conkey) AS k(attnum)
 JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=k.attnum
 WHERE c.contype='f' AND c.connamespace='public'::regnamespace
)
SELECT f.table_name::text, f.column_name, f.conname
FROM fk_columns f
WHERE NOT EXISTS (
 SELECT 1 FROM pg_index i
 WHERE i.indrelid=f.relation_id AND i.indisvalid
   AND i.indkey[0] = (
     SELECT attnum FROM pg_attribute
     WHERE attrelid=f.relation_id AND attname=f.column_name
   )
)
ORDER BY 1,2;

SELECT current_user AS connected_role,
       (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS bypass_rls,
       has_table_privilege(current_user,'public.order_items','UPDATE') AS may_update_order_lines,
       has_table_privilege(current_user,'public.inventory_movements','DELETE') AS may_delete_inventory_ledger,
       has_table_privilege(current_user,'public.product_stock_movements','UPDATE') AS may_update_stock_ledger,
       has_table_privilege(current_user,'public.shipment_events','DELETE') AS may_delete_shipment_history,
       has_table_privilege(current_user,'public.repair_status_events','DELETE') AS may_delete_repair_history,
       has_table_privilege(current_user,'public.notification_attempts','UPDATE') AS may_update_notification_attempts;

SELECT
 (SELECT count(*) FROM public.delivery_carriers) AS configured_carriers,
 (SELECT count(*) FROM public.delivery_services) AS configured_delivery_services,
 (SELECT count(*) FROM public.delivery_zones) AS configured_delivery_zones,
 (SELECT count(*) FROM public.delivery_rate_cards WHERE is_active) AS active_delivery_rate_cards,
 (SELECT count(*) FROM public.finance_providers WHERE is_active) AS active_finance_providers,
 (SELECT count(*) FROM public.installment_programs WHERE is_active) AS active_installment_programs,
 (SELECT count(*) FROM public.coupons WHERE is_active) AS active_relational_coupons,
 (SELECT count(*) FROM public.promotions WHERE status='active') AS active_promotions;

SELECT tablename,policyname,roles,cmd,qual,with_check
FROM pg_policies
WHERE schemaname='public' AND tablename IN ('shops','site_settings','smart_invoice_data','shop_settings')
ORDER BY tablename,policyname;

SELECT
 (SELECT count(*) FROM public.suppliers WHERE status='active') AS active_suppliers,
 (SELECT count(*) FROM public.purchase_orders WHERE status NOT IN ('received','cancelled','closed')) AS open_purchase_orders,
 (SELECT count(*) FROM public.goods_receipts WHERE status NOT IN ('posted','cancelled')) AS open_goods_receipts,
 (SELECT count(*) FROM public.stock_transfers WHERE status NOT IN ('received','cancelled')) AS open_stock_transfers,
 (SELECT count(*) FROM public.stock_counts WHERE status NOT IN ('posted','cancelled')) AS open_stock_counts,
 (SELECT count(*) FROM public.loyalty_accounts WHERE status='active') AS active_loyalty_accounts,
 (SELECT count(*) FROM public.gift_cards WHERE status='active') AS active_gift_cards,
 (SELECT count(*) FROM public.carrier_webhook_inbox WHERE processing_status IN ('received','verified','processing','failed')) AS pending_carrier_webhooks;
 
SELECT
 (SELECT count(*) FROM public.installment_leads WHERE status='new') AS new_installment_enquiries,
 (SELECT count(*) FROM public.installment_leads WHERE status IN ('contacted','qualified','awaiting_program')) AS open_installment_enquiries,
 (SELECT count(*) FROM public.installment_applications WHERE status IN ('submitted','under_review','documents_required')) AS active_bank_applications,
 (SELECT count(*) FROM public.installment_contracts WHERE status='active') AS active_installment_contracts;


SELECT count(*) AS products_with_stock_flag_mismatch
FROM public.products
WHERE in_stock = true AND stock_quantity = 0;

SELECT p.policyname, p.tablename, p.qual, p.with_check
FROM pg_policies p
WHERE p.schemaname='public' AND p.tablename='customer_addresses'
ORDER BY p.policyname;
