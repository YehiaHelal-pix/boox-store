-- Fresh-schema hardening: deterministic identifiers, bounded inputs, and indexes.
-- RLS is intentionally not enabled until the owner selects a role/session design.
CREATE UNIQUE INDEX idx_products_slug_lower ON public.products (lower(slug));
CREATE UNIQUE INDEX idx_categories_slug_lower ON public.categories (lower(slug));
CREATE INDEX idx_orders_public_tracking ON public.orders (order_number, payment_status, updated_at DESC);
CREATE INDEX idx_products_available_catalog ON public.products (display_order, created_at DESC) WHERE is_visible AND is_available;

ALTER TABLE public.products
  ADD CONSTRAINT products_slug_format_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE public.categories
  ADD CONSTRAINT categories_slug_format_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE public.orders
  ADD CONSTRAINT orders_number_format_check CHECK (order_number ~ '^BX-[0-9]{4}$'),
  ADD CONSTRAINT orders_payment_reference_length_check CHECK (payment_transaction_reference IS NULL OR length(payment_transaction_reference) BETWEEN 1 AND 200),
  ADD CONSTRAINT orders_receipt_url_length_check CHECK (payment_receipt_url IS NULL OR length(payment_receipt_url) <= 2048);
ALTER TABLE public.leads
  ADD CONSTRAINT leads_message_length_check CHECK (customer_message IS NULL OR length(customer_message) <= 4000);

-- The order sequence is intentionally capped at 9999 and cannot cycle.
DO $$
BEGIN
  IF (SELECT max_value FROM pg_sequences WHERE schemaname = 'public' AND sequencename = 'order_number_seq') <> 9999
     OR (SELECT cycle FROM pg_sequences WHERE schemaname = 'public' AND sequencename = 'order_number_seq') THEN
    RAISE EXCEPTION 'order_number_seq must remain MAXVALUE 9999 NO CYCLE';
  END IF;
END $$;
