-- Phase 3 hardening and admin schema.
-- Operator gate: after applying as the Neon project owner, set the boox_app password in the Neon console with
-- ALTER ROLE boox_app LOGIN PASSWORD '<owner-chosen>'; then set DATABASE_URL in each app to the boox_app connection string.
-- Never put a password in this file. Neither app may go live using the owner/superuser connection string.

CREATE ROLE boox_app NOLOGIN;

CREATE TABLE public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL UNIQUE,
  email TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_data JSONB,
  new_data JSONB,
  admin_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_activity_created ON public.admin_activity_log (created_at DESC, id);

CREATE TABLE public.rate_limit_buckets (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_rate_limit_buckets_reset ON public.rate_limit_buckets (reset_at);

CREATE UNIQUE INDEX idx_callback_requests_dedup ON public.callback_requests (product_id, customer_phone);
CREATE UNIQUE INDEX idx_leads_dedup ON public.leads (product_id, customer_phone, source);

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO boox_app;

-- Shared app role: grant only the row operations used by the storefront and admin.
GRANT SELECT ON public.categories TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.products TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.product_images TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.orders TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.leads TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.callback_requests TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.reservations TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.customer_sessions TO boox_app;
GRANT SELECT, UPDATE ON public.site_settings TO boox_app;
GRANT SELECT ON public.dashboard_stats TO boox_app;
GRANT SELECT, UPDATE ON public.support_conversations TO boox_app;
GRANT SELECT, INSERT ON public.support_messages TO boox_app;
GRANT SELECT ON public.support_knowledge TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.support_handoffs TO boox_app;
GRANT SELECT ON public.support_proposals TO boox_app;
GRANT SELECT ON public.admin_users TO boox_app;
GRANT SELECT, INSERT ON public.admin_activity_log TO boox_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rate_limit_buckets TO boox_app;
GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq TO boox_app;

DO $phase3_rls$
DECLARE table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'categories', 'products', 'product_images', 'orders', 'leads', 'reservations',
    'customer_sessions', 'callback_requests', 'site_settings', 'dashboard_stats',
    'support_conversations', 'support_messages', 'support_knowledge', 'support_handoffs',
    'support_proposals', 'admin_users', 'admin_activity_log', 'rate_limit_buckets'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY app_access ON public.%I FOR ALL TO boox_app USING (true) WITH CHECK (true)', table_name);
  END LOOP;
END
$phase3_rls$;
