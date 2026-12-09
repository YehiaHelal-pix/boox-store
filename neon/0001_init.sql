-- Boox Store schema, fresh storefront baseline.
-- This file is a migration artifact only; it has not been applied to any database.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_ar TEXT,
  name_en TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_categories_active_order ON public.categories (display_order, id) WHERE is_active;

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  name_ar TEXT,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  model TEXT NOT NULL DEFAULT '',
  condition TEXT NOT NULL DEFAULT 'new' CHECK (condition IN ('new', 'like_new')),
  price NUMERIC(12,2) CHECK (price IS NULL OR price >= 0),
  price_on_inquiry BOOLEAN NOT NULL DEFAULT FALSE,
  price_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  original_price NUMERIC(12,2) CHECK (original_price IS NULL OR original_price >= 0),
  discount_percentage NUMERIC(5,2) CHECK (discount_percentage IS NULL OR discount_percentage BETWEEN 0 AND 100),
  storage TEXT,
  color TEXT,
  color_hex TEXT,
  image_url TEXT,
  in_stock BOOLEAN NOT NULL DEFAULT FALSE,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  warranty_days INTEGER CHECK (warranty_days IS NULL OR warranty_days >= 0),
  has_tax BOOLEAN,
  show_tax_value BOOLEAN NOT NULL DEFAULT FALSE,
  is_tax_exempt BOOLEAN NOT NULL DEFAULT FALSE,
  tax_value NUMERIC(12,2) CHECK (tax_value IS NULL OR tax_value >= 0),
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_products_visible_sort ON public.products (display_order, created_at DESC, id) WHERE is_visible;
CREATE INDEX idx_products_category_visible ON public.products (category_id, display_order) WHERE is_visible;
CREATE INDEX idx_products_model ON public.products (model);
CREATE INDEX idx_products_name_trgm ON public.products USING gin (name gin_trgm_ops);
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_product_images_product_order ON public.product_images (product_id, display_order, id);
CREATE UNIQUE INDEX idx_product_images_one_primary ON public.product_images (product_id) WHERE is_primary;

-- Exhaustion is guarded by the sequence's MAXVALUE + NO CYCLE and a clear
-- migration guard, so BX-#### is never silently reused or widened.
CREATE SEQUENCE public.order_number_seq AS INTEGER MINVALUE 1 MAXVALUE 9999 NO CYCLE;
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('BX-' || lpad(nextval('public.order_number_seq')::text, 4, '0')),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  total_price NUMERIC(12,2) CHECK (total_price IS NULL OR total_price >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'not_submitted' CHECK (payment_status IN ('not_submitted', 'waiting_confirmation', 'verified', 'rejected')),
  payment_transaction_reference TEXT,
  payment_receipt_url TEXT,
  payment_rejection_reason TEXT,
  payment_verified_by TEXT,
  payment_verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT orders_payment_data_check CHECK (
    (payment_status = 'not_submitted' AND payment_transaction_reference IS NULL AND payment_receipt_url IS NULL AND payment_rejection_reason IS NULL AND payment_verified_by IS NULL AND payment_verified_at IS NULL)
    OR (payment_status = 'waiting_confirmation' AND payment_transaction_reference IS NOT NULL AND payment_receipt_url IS NOT NULL AND payment_rejection_reason IS NULL AND payment_verified_by IS NULL AND payment_verified_at IS NULL)
    OR (payment_status = 'verified' AND payment_transaction_reference IS NOT NULL AND payment_receipt_url IS NOT NULL AND payment_rejection_reason IS NULL AND payment_verified_by IS NOT NULL AND payment_verified_at IS NOT NULL)
    OR (payment_status = 'rejected' AND payment_transaction_reference IS NOT NULL AND payment_receipt_url IS NOT NULL AND payment_rejection_reason IS NOT NULL AND payment_verified_by IS NULL AND payment_verified_at IS NULL)
  )
);
CREATE INDEX idx_orders_status_created ON public.orders (status, created_at DESC);
CREATE INDEX idx_orders_phone_created ON public.orders (customer_phone, created_at DESC);
CREATE INDEX idx_orders_payment_status_created ON public.orders (payment_status, created_at DESC);
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DO $$ BEGIN
  IF (SELECT COUNT(*) FROM public.orders) > 9999 THEN
    RAISE EXCEPTION 'BX-#### order number capacity exceeded; widen the public format before continuing';
  END IF;
END $$;

CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  customer_message TEXT,
  source TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'deal_done', 'no_deal', 'follow_up')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_leads_status_created ON public.leads (status, created_at DESC, id);
CREATE INDEX idx_leads_phone_created ON public.leads (customer_phone, created_at DESC);

CREATE TABLE public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  pickup_date DATE,
  pickup_time TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reservations_status_created ON public.reservations (status, created_at DESC);

CREATE TABLE public.customer_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  customer_name TEXT,
  customer_phone TEXT,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customer_sessions_last_seen ON public.customer_sessions (last_seen DESC);

CREATE TABLE public.callback_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_callback_status_created ON public.callback_requests (status, created_at DESC);

CREATE TABLE public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_site_settings_updated_at BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.dashboard_stats (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_products INTEGER NOT NULL DEFAULT 0 CHECK (active_products >= 0),
  total_products INTEGER NOT NULL DEFAULT 0 CHECK (total_products >= 0),
  pending_orders INTEGER NOT NULL DEFAULT 0 CHECK (pending_orders >= 0),
  total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
  completed_orders INTEGER NOT NULL DEFAULT 0 CHECK (completed_orders >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.dashboard_stats (id) VALUES (1);
CREATE TRIGGER trg_dashboard_stats_updated_at BEFORE UPDATE ON public.dashboard_stats FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
