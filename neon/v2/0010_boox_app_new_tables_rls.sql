-- BOOX STORE v2 only — 0010: least-privilege grants and RLS for new data tables.
-- Preconditions:
--   * Neon project blue-fog-95735392 (boox-store-v2)
--   * Role boox_app exists and is the runtime role for this project
--   * 0008_customer_addresses.sql and 0009_relational_orders_inventory.sql applied
-- Do not run on the legacy still-grass project: it does not have boox_app.
-- The address policy uses only a session ID verified from the signed HttpOnly cookie.

GRANT USAGE ON SCHEMA public TO boox_app;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.customer_addresses TO boox_app;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS customer_addresses_signed_session ON public.customer_addresses;
CREATE POLICY customer_addresses_signed_session
  ON public.customer_addresses
  FOR ALL
  TO boox_app
  USING (
    session_id = NULLIF(current_setting('app.customer_session_id', true), '')
  )
  WITH CHECK (
    session_id = NULLIF(current_setting('app.customer_session_id', true), '')
  );

GRANT SELECT, INSERT ON public.order_items TO boox_app;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS app_access ON public.order_items;
CREATE POLICY app_access
  ON public.order_items
  FOR ALL
  TO boox_app
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT ON public.inventory_movements TO boox_app;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS app_access ON public.inventory_movements;
CREATE POLICY app_access
  ON public.inventory_movements
  FOR ALL
  TO boox_app
  USING (true)
  WITH CHECK (true);
