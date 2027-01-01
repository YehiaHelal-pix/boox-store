-- BOOX STORE v2 post-migration health report.
-- READ ONLY. Requires migrations 0008, 0009 and v2/0010 to be applied.
-- Run as the application role for RLS-path testing; owner role bypasses RLS.

-- 1) Confirm database identity and connection role.
SELECT
  current_database() AS database_name,
  current_user AS connected_role,
  current_setting('server_version') AS postgres_version,
  now() AS inspected_at,
  (SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user) AS role_bypasses_rls;

-- 2) Confirm the expected additive schema exists.
SELECT
  to_regclass('public.customer_addresses') IS NOT NULL AS customer_addresses_exists,
  to_regclass('public.order_items') IS NOT NULL AS order_items_exists,
  to_regclass('public.inventory_movements') IS NOT NULL AS inventory_movements_exists,
  EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders'
      AND column_name = 'idempotency_key'
  ) AS orders_idempotency_key_exists;

-- 3) Foreign-key columns without a valid leading-column index.
SELECT
  c.conrelid::regclass AS table_name,
  c.conname AS foreign_key_name,
  pg_get_constraintdef(c.oid) AS foreign_key_definition,
  a.attname AS foreign_key_column
FROM pg_constraint c
CROSS JOIN LATERAL unnest(c.conkey) AS key_column(attnum)
JOIN pg_attribute a
  ON a.attrelid = c.conrelid AND a.attnum = key_column.attnum
WHERE c.contype = 'f'
  AND c.connamespace = 'public'::regnamespace
  AND NOT EXISTS (
    SELECT 1
    FROM pg_index i
    WHERE i.indrelid = c.conrelid
      AND i.indisvalid
      AND i.indkey[0] = a.attnum
  )
ORDER BY 1, 2;

-- 4) RLS coverage and policy definitions for all public tables.
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced,
  pg_get_userbyid(c.relowner) AS table_owner,
  p.policyname,
  p.roles,
  p.cmd,
  p.qual,
  p.with_check
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_policies p
  ON p.schemaname = n.nspname AND p.tablename = c.relname
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
ORDER BY c.relname, p.policyname;

-- 5) PUBLIC privileges on public tables (should return no rows).
SELECT
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee = 'PUBLIC'
ORDER BY table_name, privilege_type;

-- 6) Role posture. The runtime role must not bypass RLS.
SELECT
  rolname,
  rolcanlogin,
  rolsuper,
  rolcreatedb,
  rolcreaterole,
  rolbypassrls
FROM pg_roles
WHERE rolname IN ('boox_app', 'neondb_owner')
ORDER BY rolname;

-- 7) Product-level data quality anomalies. This is diagnostic only.
SELECT
  count(*) AS total_products,
  count(*) FILTER (WHERE name IS NULL OR btrim(name) = '') AS missing_names,
  count(*) FILTER (WHERE slug IS NULL OR btrim(slug) = '') AS missing_slugs,
  count(*) FILTER (WHERE stock_quantity < 0) AS negative_stock,
  count(*) FILTER (WHERE in_stock = true AND stock_quantity = 0) AS in_stock_flag_with_zero_quantity,
  count(*) FILTER (WHERE is_visible = true AND is_available = false) AS visible_but_unavailable,
  count(*) FILTER (WHERE is_visible = true AND is_available = true
    AND price IS NULL AND COALESCE(price_on_inquiry, false) = false) AS visible_without_price_or_inquiry
FROM public.products;

-- 8) Orders whose relational lines do not reconcile to their stored subtotal
-- or whose net amount does not reconcile to total_price.
SELECT
  o.id,
  o.order_number,
  o.subtotal_cents,
  o.discount_cents,
  round(o.total_price * 100)::bigint AS total_price_cents,
  COALESCE(lines.line_count, 0) AS line_count,
  COALESCE(lines.line_total_cents, 0) AS line_total_cents
FROM public.orders o
LEFT JOIN LATERAL (
  SELECT count(*) AS line_count, sum(line_total_cents) AS line_total_cents
  FROM public.order_items oi
  WHERE oi.order_id = o.id
) lines ON true
WHERE
  (o.subtotal_cents IS NOT NULL
    AND lines.line_count > 0
    AND lines.line_total_cents <> o.subtotal_cents)
  OR
  (o.subtotal_cents IS NOT NULL
    AND o.discount_cents IS NOT NULL
    AND o.total_price IS NOT NULL
    AND o.subtotal_cents - o.discount_cents <> round(o.total_price * 100)::bigint)
ORDER BY o.created_at DESC;

-- 9) Inventory movement rows that violate the domain delta model.
-- The table constraints should make this return no rows.
SELECT id, event_id, order_id, product_id, movement_type,
       quantity, stock_before, stock_after
FROM public.inventory_movements
WHERE
  (movement_type IN ('reservation', 'sale')
    AND stock_before - quantity <> stock_after)
  OR
  (movement_type IN ('release', 'return')
    AND stock_before + quantity <> stock_after)
  OR
  (movement_type = 'adjustment'
    AND (order_id IS NOT NULL
      OR stock_before = stock_after
      OR abs(stock_after - stock_before) <> quantity))
  OR
  (movement_type <> 'adjustment' AND order_id IS NULL)
ORDER BY created_at DESC;

-- 10) Session address invariants. One customer session must never have
-- more than one default address.
SELECT session_id, count(*) AS default_address_count
FROM public.customer_addresses
WHERE is_default = true
GROUP BY session_id
HAVING count(*) > 1;

-- 11) Table and index sizes for tracking growth after launch.
SELECT
  c.relname AS table_name,
  pg_size_pretty(pg_total_relation_size(c.oid)) AS total_size,
  pg_size_pretty(pg_relation_size(c.oid)) AS heap_size,
  pg_size_pretty(pg_indexes_size(c.oid)) AS index_size,
  c.reltuples::bigint AS estimated_rows
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY pg_total_relation_size(c.oid) DESC, c.relname;
