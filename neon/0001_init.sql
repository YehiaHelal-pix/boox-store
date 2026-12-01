-- ============================================================================
-- Boox Store — Neon schema v1 (fresh build, 2026-11-29)
-- Target: Neon project boox-store (still-grass-94993985), Postgres 18,
--         AWS EU Central 1 (Frankfurt), pooled connection.
--
-- Source of truth for columns: src/types/database.ts + the API routes and
-- forms that read/write each table. No data is invented here: every column
-- below is either in the code types, written by a route/form, or marked
-- ADDED in a comment (admin-triage status on callback/reservation requests).
--
-- Supersedes the repo's partial file supabase/migrations/20240409000000_schema.sql
-- (47 lines, products + store_settings only, outdated columns). The old
-- store_settings table is NOT recreated: the code now uses site_settings
-- (key/value JSONB) instead.
--
-- Deliberately NOT included:
--   * RLS policies — Neon has no Supabase RLS; access control lives in the
--     API routes (admin-only server checks), per the migration plan.
--   * Supabase Auth tables — the auth mechanism is still open (Neon Managed
--     Better Auth vs a session table + bcrypt). admin_users carries a
--     password_hash column (NULL until the auth decision lands); the legacy
--     user_id column is kept as plain TEXT with no foreign key.
--   * Product condition CHECK keeps all four code values
--     ('new','like_new','good','fair') from ProductCondition. The owner's
--     product rule (only «جديد» and «كسر زيرو» shown) is enforced in the UI,
--     not by narrowing the column.
--
-- Performance design (strong + fast):
--   * Foreign keys with ON DELETE CASCADE / SET NULL so orphan rows cannot
--     pile up; every FK column is indexed.
--   * B-tree indexes on every column the storefront filters or sorts by
--     (category, visibility, featured, created_at, status, phone).
--   * Partial index for featured-visible products (the homepage query).
--   * pg_trgm GIN index on products.name for fast Arabic/English search.
--   * updated_at maintained by trigger; money is NUMERIC(12,2).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Auto-maintain updated_at on every update.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- --------------------------------------------------------------------------
-- categories
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_ar TEXT,
  name_en TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  display_order INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_categories_active_order
  ON public.categories (is_active, display_order);

-- --------------------------------------------------------------------------
-- products — the catalog. Columns follow ProductRow in src/types/database.ts.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_ar TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  short_description TEXT,
  full_description TEXT,
  highlights TEXT[],
  price NUMERIC(12,2),
  original_price NUMERIC(12,2),
  internal_price NUMERIC(12,2),
  purchase_price NUMERIC(12,2),
  discount_percentage NUMERIC(5,2) CHECK (discount_percentage IS NULL OR (discount_percentage >= 0 AND discount_percentage <= 100)),
  price_on_inquiry BOOLEAN DEFAULT false,
  price_hidden BOOLEAN DEFAULT false,
  model TEXT NOT NULL DEFAULT '',
  brand TEXT,
  model_year SMALLINT,
  storage TEXT NOT NULL DEFAULT '',
  storage_size TEXT,
  color TEXT NOT NULL DEFAULT '',
  color_hex TEXT,
  condition TEXT NOT NULL DEFAULT 'new'
    CHECK (condition IN ('new', 'like_new', 'good', 'fair')),
  grade TEXT,
  battery_health SMALLINT CHECK (battery_health IS NULL OR (battery_health >= 0 AND battery_health <= 100)),
  battery_cycles INTEGER CHECK (battery_cycles IS NULL OR battery_cycles >= 0),
  network TEXT CHECK (network IS NULL OR network IN ('unlocked', 'vodafone', 'orange', 'etisalat', 'we')),
  network_type TEXT,
  sim_type TEXT,
  region TEXT,
  face_id_status BOOLEAN,
  screen_condition TEXT,
  body_condition TEXT,
  screen_size TEXT,
  processor TEXT,
  ram TEXT,
  images TEXT[],
  image_url TEXT,
  in_stock BOOLEAN DEFAULT true,
  stock_quantity INTEGER DEFAULT 0 CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
  is_available BOOLEAN DEFAULT true,
  is_visible BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_new_arrival BOOLEAN DEFAULT false,
  is_best_seller BOOLEAN DEFAULT false,
  show_on_homepage BOOLEAN DEFAULT false,
  homepage_section TEXT,
  display_order INTEGER DEFAULT 0,
  badge_text TEXT,
  badge_color TEXT,
  specs JSONB,
  in_the_box TEXT[],
  meta_title TEXT,
  meta_description TEXT,
  internal_notes TEXT,
  views_count INTEGER NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  warranty_days INTEGER CHECK (warranty_days IS NULL OR warranty_days >= 0),
  is_tax_exempt BOOLEAN DEFAULT false,
  tax_value NUMERIC(12,2),
  category TEXT,
  category_id UUID REFERENCES public.categories (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (price IS NULL OR price >= 0),
  CHECK (original_price IS NULL OR original_price >= 0),
  CHECK (internal_price IS NULL OR internal_price >= 0),
  CHECK (purchase_price IS NULL OR purchase_price >= 0),
  CHECK (tax_value IS NULL OR tax_value >= 0)
);
CREATE INDEX IF NOT EXISTS idx_products_category_visible
  ON public.products (category_id, is_visible);
CREATE INDEX IF NOT EXISTS idx_products_featured_visible
  ON public.products (display_order) WHERE is_visible = true AND is_featured = true;
CREATE INDEX IF NOT EXISTS idx_products_created_at
  ON public.products (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_model
  ON public.products (model);
CREATE INDEX IF NOT EXISTS idx_products_name_trgm
  ON public.products USING gin (name gin_trgm_ops);
DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- product_images
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product_order
  ON public.product_images (product_id, display_order);

-- --------------------------------------------------------------------------
-- orders
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT,
  product_id UUID REFERENCES public.products (id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1 CHECK (quantity IS NULL OR quantity > 0),
  total_price NUMERIC(12,2) CHECK (total_price IS NULL OR total_price >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON public.orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_product
  ON public.orders (product_id);
CREATE INDEX IF NOT EXISTS idx_orders_phone
  ON public.orders (customer_phone);
DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- leads (quote / price-inquiry requests)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products (id) ON DELETE SET NULL,
  product_name TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  customer_message TEXT,
  source TEXT,
  status TEXT CHECK (status IS NULL OR status IN ('new', 'contacted', 'deal_done', 'no_deal', 'follow_up')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_leads_status_created
  ON public.leads (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_product
  ON public.leads (product_id);

-- --------------------------------------------------------------------------
-- maintenance_requests
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.maintenance_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  device_model TEXT NOT NULL,
  issue_description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'reviewed', 'completed', 'cancelled')),
  estimated_cost NUMERIC(12,2) CHECK (estimated_cost IS NULL OR estimated_cost >= 0),
  notes TEXT,
  admin_reply TEXT,
  reply_at TIMESTAMPTZ,
  media_urls TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_maintenance_status_created
  ON public.maintenance_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_phone
  ON public.maintenance_requests (customer_phone);
DROP TRIGGER IF EXISTS trg_maintenance_updated_at ON public.maintenance_requests;
CREATE TRIGGER trg_maintenance_updated_at
  BEFORE UPDATE ON public.maintenance_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- trade_requests (trade-in)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.trade_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  device_model TEXT NOT NULL,
  device_condition TEXT NOT NULL,
  battery_health SMALLINT CHECK (battery_health IS NULL OR (battery_health >= 0 AND battery_health <= 100)),
  desired_model TEXT,
  tax_exempt BOOLEAN NOT NULL DEFAULT false,
  tax_value NUMERIC(12,2) CHECK (tax_value IS NULL OR tax_value >= 0),
  has_warranty BOOLEAN NOT NULL DEFAULT false,
  warranty_months INTEGER NOT NULL DEFAULT 0 CHECK (warranty_months >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'reviewed', 'completed', 'cancelled')),
  offered_price NUMERIC(12,2) CHECK (offered_price IS NULL OR offered_price >= 0),
  notes TEXT,
  admin_reply TEXT,
  reply_at TIMESTAMPTZ,
  media_urls TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_trade_status_created
  ON public.trade_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trade_phone
  ON public.trade_requests (customer_phone);
DROP TRIGGER IF EXISTS trg_trade_updated_at ON public.trade_requests;
CREATE TRIGGER trg_trade_updated_at
  BEFORE UPDATE ON public.trade_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- callback_requests — ADDED: status (default 'new') for admin triage.
-- The form only writes customer_name / customer_phone / product_id.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.callback_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  product_id UUID REFERENCES public.products (id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_callback_status_created
  ON public.callback_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_callback_product
  ON public.callback_requests (product_id);

-- --------------------------------------------------------------------------
-- reservations — ADDED: status (default 'pending') for admin triage.
-- The form only writes customer_name / customer_phone / product_id /
-- pickup_date / pickup_time.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  product_id UUID REFERENCES public.products (id) ON DELETE SET NULL,
  pickup_date DATE,
  pickup_time TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reservations_status_created
  ON public.reservations (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reservations_product
  ON public.reservations (product_id);

-- --------------------------------------------------------------------------
-- customer_sessions (guest identity by phone + request number; no accounts)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_sessions (
  session_id TEXT PRIMARY KEY,
  name TEXT,
  phone TEXT,
  viewed_products TEXT[] NOT NULL DEFAULT '{}',
  favorite_ids TEXT[] NOT NULL DEFAULT '{}',
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_last_seen
  ON public.customer_sessions (last_seen DESC);

-- --------------------------------------------------------------------------
-- shops — NOTE: belongs to the /auth/register multi-tenant signup flow.
-- The owner-data checklist still has an open decision (rebrand or remove
-- that signup). The table is created because the code references it; the
-- product decision on the flow itself is unchanged by this schema.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  owner_email TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS trg_shops_updated_at ON public.shops;
CREATE TRIGGER trg_shops_updated_at
  BEFORE UPDATE ON public.shops
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- smart_invoice_data — per-shop invoice app data (JSONB blobs).
-- id is the shop id (inserted as createdShopId in the register route).
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.smart_invoice_data (
  id UUID PRIMARY KEY REFERENCES public.shops (id) ON DELETE CASCADE,
  invoices JSONB NOT NULL DEFAULT '[]'::jsonb,
  customers JSONB NOT NULL DEFAULT '[]'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS trg_smart_invoice_updated_at ON public.smart_invoice_data;
CREATE TRIGGER trg_smart_invoice_updated_at
  BEFORE UPDATE ON public.smart_invoice_data
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- admin_users — admin login identities.
-- user_id is the legacy Supabase Auth id (plain TEXT, no FK: no auth.users
-- on Neon). password_hash stays NULL until the auth mechanism is decided
-- (Better Auth vs session table + bcrypt).
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT,
  email TEXT UNIQUE,
  password_hash TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- --------------------------------------------------------------------------
-- admin_activity_log
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  old_data JSONB,
  new_data JSONB,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_log_entity
  ON public.admin_activity_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_log_performed
  ON public.admin_activity_log (performed_at DESC);

-- --------------------------------------------------------------------------
-- filter_definitions
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.filter_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories (id) ON DELETE SET NULL,
  field_name TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  filter_type TEXT CHECK (filter_type IS NULL OR filter_type IN ('select', 'multi_select', 'range', 'boolean', 'chips')),
  filter_options JSONB,
  display_order INTEGER,
  is_active BOOLEAN DEFAULT true
);
CREATE INDEX IF NOT EXISTS idx_filter_definitions_category
  ON public.filter_definitions (category_id, display_order);

-- --------------------------------------------------------------------------
-- homepage_sections
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title_ar TEXT,
  subtitle_ar TEXT,
  display_order INTEGER,
  is_active BOOLEAN DEFAULT true,
  config JSONB
);

-- --------------------------------------------------------------------------
-- site_settings — key/value JSONB store.
-- Keys used by the code: 'site_config' (settings route), 'announcement'.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- dashboard_stats — single-row summary table.
-- The dashboard route does .single(), so the row MUST exist: seed it.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dashboard_stats (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_products INTEGER NOT NULL DEFAULT 0 CHECK (active_products >= 0),
  total_products INTEGER NOT NULL DEFAULT 0 CHECK (total_products >= 0),
  pending_orders INTEGER NOT NULL DEFAULT 0 CHECK (pending_orders >= 0),
  total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
  completed_orders INTEGER NOT NULL DEFAULT 0 CHECK (completed_orders >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.dashboard_stats (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;
DROP TRIGGER IF EXISTS trg_dashboard_stats_updated_at ON public.dashboard_stats;
CREATE TRIGGER trg_dashboard_stats_updated_at
  BEFORE UPDATE ON public.dashboard_stats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- Verification (run after applying; expect 18 tables, 0 rows everywhere
-- except dashboard_stats = 1 row).
-- --------------------------------------------------------------------------
-- SELECT count(*) FROM information_schema.tables
--   WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
-- SELECT 'categories', count(*) FROM public.categories
--   UNION ALL SELECT 'products', count(*) FROM public.products
--   UNION ALL SELECT 'product_images', count(*) FROM public.product_images
--   UNION ALL SELECT 'orders', count(*) FROM public.orders
--   UNION ALL SELECT 'leads', count(*) FROM public.leads
--   UNION ALL SELECT 'maintenance_requests', count(*) FROM public.maintenance_requests
--   UNION ALL SELECT 'trade_requests', count(*) FROM public.trade_requests
--   UNION ALL SELECT 'callback_requests', count(*) FROM public.callback_requests
--   UNION ALL SELECT 'reservations', count(*) FROM public.reservations
--   UNION ALL SELECT 'customer_sessions', count(*) FROM public.customer_sessions
--   UNION ALL SELECT 'shops', count(*) FROM public.shops
--   UNION ALL SELECT 'smart_invoice_data', count(*) FROM public.smart_invoice_data
--   UNION ALL SELECT 'admin_users', count(*) FROM public.admin_users
--   UNION ALL SELECT 'admin_activity_log', count(*) FROM public.admin_activity_log
--   UNION ALL SELECT 'filter_definitions', count(*) FROM public.filter_definitions
--   UNION ALL SELECT 'homepage_sections', count(*) FROM public.homepage_sections
--   UNION ALL SELECT 'site_settings', count(*) FROM public.site_settings
--   UNION ALL SELECT 'dashboard_stats', count(*) FROM public.dashboard_stats;
