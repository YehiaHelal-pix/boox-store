-- BOOX STORE v2 — commerce operations foundation
-- Adds tenant-scoped operations for delivery, repairs, returns, trade-in, installments,
-- inventory, payments, promotions, coupons, warranties and notifications.
-- Primary shop at creation: 26dce327-d386-4396-8f66-7e24fd2f01fd. Application must set transaction-local app.shop_id
-- when operating on another shop. Defaults preserve compatibility with the current single shop.
-- This migration is additive. It does not seed fictional carriers, banks, pricing or coupon offers.
-- Existing JSON coupons remain in site_settings until the application cutover is separately verified.
-- Raw payment card data, CVV, identity document bytes and unencrypted IMEI/serial data are not stored.

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.maintenance_requests ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.trade_requests ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.callback_requests ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.customer_sessions ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.customer_profiles ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.filter_definitions ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.homepage_sections ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.support_conversations ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.support_messages ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.support_handoffs ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.support_proposals ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.customer_addresses ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.inventory_movements ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.admin_activity_log ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.dashboard_stats ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.otp_codes ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.verified_otps ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.rate_limit_buckets ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;
ALTER TABLE public.support_knowledge ADD COLUMN IF NOT EXISTS shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_categories_shop_id ON public.categories(shop_id);
CREATE INDEX IF NOT EXISTS idx_products_shop_id ON public.products(shop_id);
CREATE INDEX IF NOT EXISTS idx_product_images_shop_id ON public.product_images(shop_id);
CREATE INDEX IF NOT EXISTS idx_orders_shop_status_created ON public.orders(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_shop_status_created ON public.leads(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_shop_status_created ON public.maintenance_requests(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trade_shop_status_created ON public.trade_requests(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_callback_shop_status_created ON public.callback_requests(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reservations_shop_status_created ON public.reservations(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_shop_last_seen ON public.customer_sessions(shop_id,last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_customer_profiles_shop_phone ON public.customer_profiles(shop_id,phone);
CREATE INDEX IF NOT EXISTS idx_filter_definitions_shop_category ON public.filter_definitions(shop_id,category_id,display_order);
CREATE INDEX IF NOT EXISTS idx_homepage_sections_shop_order ON public.homepage_sections(shop_id,display_order);
CREATE INDEX IF NOT EXISTS idx_support_conversations_shop_updated ON public.support_conversations(shop_id,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_messages_shop_created ON public.support_messages(shop_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_handoffs_shop_created ON public.support_handoffs(shop_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_proposals_shop_status ON public.support_proposals(shop_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_shop_session ON public.customer_addresses(shop_id,session_id,is_default DESC,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_shop_order ON public.order_items(shop_id,order_id,line_number);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_shop_product ON public.inventory_movements(shop_id,product_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_activity_log_shop_created ON public.admin_activity_log(shop_id,performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_dashboard_stats_shop ON public.dashboard_stats(shop_id);
CREATE INDEX IF NOT EXISTS idx_otp_codes_shop_phone ON public.otp_codes(shop_id);
CREATE INDEX IF NOT EXISTS idx_verified_otps_shop_phone ON public.verified_otps(shop_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_shop ON public.rate_limit_buckets(shop_id);
CREATE INDEX IF NOT EXISTS idx_support_knowledge_shop ON public.support_knowledge(shop_id);

CREATE TABLE public.store_locations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 code TEXT NOT NULL,
 name TEXT NOT NULL,
 location_type TEXT NOT NULL CHECK (location_type IN ('store','warehouse','service_center','pickup_point','returns_hub')),
 country_code CHAR(2) NOT NULL DEFAULT 'EG',
 governorate TEXT,
 city TEXT,
 district TEXT,
 address_line TEXT,
 postal_code TEXT,
 latitude NUMERIC(9,6),
 longitude NUMERIC(9,6),
 contact_name TEXT,
 contact_phone TEXT,
 opening_hours JSONB NOT NULL DEFAULT '{}'::jsonb,
 is_default_fulfillment BOOLEAN NOT NULL DEFAULT false,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT store_locations_code_unique UNIQUE(shop_id,code),
 CONSTRAINT store_locations_geo_check CHECK (((latitude IS NULL) = (longitude IS NULL)) AND (latitude IS NULL OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)))
);

CREATE TABLE public.delivery_carriers (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 carrier_code TEXT NOT NULL,
 name TEXT NOT NULL,
 integration_mode TEXT NOT NULL DEFAULT 'manual' CHECK (integration_mode IN ('manual','api','aggregator','in_house')),
 tracking_url_template TEXT,
 supports_cod BOOLEAN NOT NULL DEFAULT false,
 supports_reverse_pickup BOOLEAN NOT NULL DEFAULT false,
 configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT delivery_carriers_code_unique UNIQUE(shop_id,carrier_code)
);

CREATE TABLE public.delivery_services (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 carrier_id UUID NOT NULL REFERENCES public.delivery_carriers(id) ON DELETE RESTRICT,
 service_code TEXT NOT NULL,
 name TEXT NOT NULL,
 delivery_min_days SMALLINT,
 delivery_max_days SMALLINT,
 supports_cod BOOLEAN NOT NULL DEFAULT false,
 supports_fragile BOOLEAN NOT NULL DEFAULT false,
 max_weight_grams INTEGER,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT delivery_services_code_unique UNIQUE(shop_id,carrier_id,service_code),
 CONSTRAINT delivery_services_days_check CHECK ((delivery_min_days IS NULL OR delivery_min_days >= 0) AND (delivery_max_days IS NULL OR delivery_max_days >= delivery_min_days)),
 CONSTRAINT delivery_services_weight_check CHECK (max_weight_grams IS NULL OR max_weight_grams > 0)
);

CREATE TABLE public.delivery_zones (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 zone_code TEXT NOT NULL,
 country_code CHAR(2) NOT NULL DEFAULT 'EG',
 governorate TEXT NOT NULL,
 city TEXT,
 district TEXT,
 postal_code TEXT,
 priority SMALLINT NOT NULL DEFAULT 100,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT delivery_zones_code_unique UNIQUE(shop_id,zone_code)
);

CREATE TABLE public.delivery_rate_cards (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 delivery_service_id UUID NOT NULL REFERENCES public.delivery_services(id) ON DELETE RESTRICT,
 delivery_zone_id UUID NOT NULL REFERENCES public.delivery_zones(id) ON DELETE RESTRICT,
 base_fee_cents BIGINT NOT NULL CHECK (base_fee_cents >= 0),
 per_kg_fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (per_kg_fee_cents >= 0),
 cod_fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (cod_fee_cents >= 0),
 fuel_surcharge_cents BIGINT NOT NULL DEFAULT 0 CHECK (fuel_surcharge_cents >= 0),
 free_shipping_threshold_cents BIGINT CHECK (free_shipping_threshold_cents IS NULL OR free_shipping_threshold_cents >= 0),
 min_weight_grams INTEGER NOT NULL DEFAULT 0 CHECK (min_weight_grams >= 0),
 max_weight_grams INTEGER CHECK (max_weight_grams IS NULL OR max_weight_grams > min_weight_grams),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
 effective_until TIMESTAMPTZ,
 priority SMALLINT NOT NULL DEFAULT 100,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT delivery_rate_cards_window_check CHECK (effective_until IS NULL OR effective_until > effective_from)
);

CREATE TABLE public.shipments (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 delivery_service_id UUID REFERENCES public.delivery_services(id) ON DELETE RESTRICT,
 origin_location_id UUID REFERENCES public.store_locations(id) ON DELETE RESTRICT,
 delivery_zone_id UUID REFERENCES public.delivery_zones(id) ON DELETE RESTRICT,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready_for_pickup','picked_up','in_transit','out_for_delivery','delivered','delivery_failed','return_in_transit','returned_to_sender','cancelled')),
 tracking_number TEXT,
 carrier_reference TEXT,
 label_object_key TEXT,
 manifest_reference TEXT,
 recipient_name TEXT NOT NULL,
 recipient_phone TEXT NOT NULL,
 country_code CHAR(2) NOT NULL DEFAULT 'EG',
 governorate TEXT,
 city TEXT NOT NULL,
 district TEXT,
 address_line TEXT NOT NULL,
 postal_code TEXT,
 landmark TEXT,
 package_weight_grams INTEGER CHECK (package_weight_grams IS NULL OR package_weight_grams > 0),
 length_mm INTEGER CHECK (length_mm IS NULL OR length_mm > 0),
 width_mm INTEGER CHECK (width_mm IS NULL OR width_mm > 0),
 height_mm INTEGER CHECK (height_mm IS NULL OR height_mm > 0),
 shipping_fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (shipping_fee_cents >= 0),
 cod_due_cents BIGINT NOT NULL DEFAULT 0 CHECK (cod_due_cents >= 0),
 cod_collected_cents BIGINT NOT NULL DEFAULT 0 CHECK (cod_collected_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 expected_delivery_at TIMESTAMPTZ,
 shipped_at TIMESTAMPTZ,
 delivered_at TIMESTAMPTZ,
 cancelled_at TIMESTAMPTZ,
 idempotency_key UUID,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT shipments_shop_id_idempotency_unique UNIQUE(shop_id,idempotency_key),
 CONSTRAINT shipments_cod_check CHECK (cod_collected_cents <= cod_due_cents OR cod_due_cents = 0),
 CONSTRAINT shipments_delivered_check CHECK (status <> 'delivered' OR delivered_at IS NOT NULL)
);

CREATE UNIQUE INDEX idx_shipments_tracking_unique ON public.shipments(shop_id,tracking_number) WHERE tracking_number IS NOT NULL;
CREATE INDEX idx_shipments_shop_status_created ON public.shipments(shop_id,status,created_at DESC);
CREATE INDEX idx_shipments_order ON public.shipments(order_id);
CREATE INDEX idx_shipments_expected_delivery ON public.shipments(shop_id,expected_delivery_at) WHERE status IN ('picked_up','in_transit','out_for_delivery');
CREATE INDEX idx_shipments_delivery_zone ON public.shipments(delivery_zone_id,status);

CREATE TABLE public.shipment_items (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
 order_item_id UUID REFERENCES public.order_items(id) ON DELETE RESTRICT,
 product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
 product_name_snapshot TEXT NOT NULL,
 sku_snapshot TEXT,
 quantity INTEGER NOT NULL CHECK (quantity > 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_shipment_items_shipment ON public.shipment_items(shop_id,shipment_id);
CREATE INDEX idx_shipment_items_order_item ON public.shipment_items(order_item_id);

CREATE TABLE public.shipment_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
 source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','carrier_webhook','carrier_api','system')),
 provider_event_id TEXT,
 event_code TEXT NOT NULL,
 status_snapshot TEXT,
 description TEXT NOT NULL,
 event_city TEXT,
 event_country_code CHAR(2),
 occurred_at TIMESTAMPTZ NOT NULL,
 payload JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_shipment_events_provider_unique ON public.shipment_events(shop_id,shipment_id,provider_event_id) WHERE provider_event_id IS NOT NULL;
CREATE INDEX idx_shipment_events_timeline ON public.shipment_events(shipment_id,occurred_at DESC);

CREATE TABLE public.delivery_attempts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
 attempt_number SMALLINT NOT NULL CHECK (attempt_number > 0),
 outcome TEXT NOT NULL CHECK (outcome IN ('delivered','failed','customer_unavailable','customer_rescheduled','address_issue','refused')),
 attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 failure_code TEXT,
 notes TEXT,
 received_by TEXT,
 proof_object_key TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT delivery_attempt_number_unique UNIQUE(shipment_id,attempt_number)
);
CREATE INDEX idx_delivery_attempts_shipment ON public.delivery_attempts(shipment_id,attempted_at DESC);

CREATE TABLE public.cod_settlements (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
 carrier_id UUID REFERENCES public.delivery_carriers(id) ON DELETE RESTRICT,
 amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 status TEXT NOT NULL DEFAULT 'expected' CHECK (status IN ('expected','reported_by_carrier','received','reconciled','disputed','written_off')),
 carrier_remittance_reference TEXT,
 collected_at TIMESTAMPTZ,
 remitted_at TIMESTAMPTZ,
 reconciled_at TIMESTAMPTZ,
 notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cod_settlements_shop_status ON public.cod_settlements(shop_id,status,created_at DESC);

CREATE TABLE public.order_status_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','system','carrier','finance')),
 actor_id TEXT,
 reason_code TEXT,
 note TEXT,
 request_id TEXT,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_order_status_events_timeline ON public.order_status_events(order_id,created_at DESC);

CREATE TABLE public.return_cases (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 return_number TEXT NOT NULL,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 customer_name TEXT NOT NULL,
 customer_phone TEXT NOT NULL,
 return_type TEXT NOT NULL CHECK (return_type IN ('refund','exchange','repair','store_credit')),
 reason_code TEXT NOT NULL,
 customer_reason TEXT,
 internal_notes TEXT,
 status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','under_review','approved','rejected','pickup_scheduled','in_transit','received','inspecting','resolved','closed','cancelled')),
 resolution TEXT CHECK (resolution IS NULL OR resolution IN ('refund','exchange','repair','store_credit','rejected')),
 requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 approved_at TIMESTAMPTZ,
 received_at TIMESTAMPTZ,
 resolved_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 idempotency_key UUID,
 CONSTRAINT return_cases_number_unique UNIQUE(shop_id,return_number),
 CONSTRAINT return_cases_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_return_cases_shop_status ON public.return_cases(shop_id,status,created_at DESC);
CREATE INDEX idx_return_cases_order ON public.return_cases(order_id);

CREATE TABLE public.return_items (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 return_case_id UUID NOT NULL REFERENCES public.return_cases(id) ON DELETE RESTRICT,
 order_item_id UUID REFERENCES public.order_items(id) ON DELETE RESTRICT,
 product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
 product_name_snapshot TEXT NOT NULL,
 quantity_requested INTEGER NOT NULL CHECK (quantity_requested > 0),
 quantity_approved INTEGER NOT NULL DEFAULT 0 CHECK (quantity_approved >= 0),
 condition_on_return TEXT CHECK (condition_on_return IS NULL OR condition_on_return IN ('sealed','opened','used','damaged','incomplete')),
 disposition TEXT CHECK (disposition IS NULL OR disposition IN ('restock','quarantine','repair','scrap','supplier_return')),
 refund_amount_cents BIGINT NOT NULL DEFAULT 0 CHECK (refund_amount_cents >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT return_items_approved_quantity_check CHECK (quantity_approved <= quantity_requested)
);
CREATE INDEX idx_return_items_case ON public.return_items(return_case_id);

CREATE TABLE public.return_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 return_case_id UUID NOT NULL REFERENCES public.return_cases(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','system','carrier')),
 actor_id TEXT,
 note TEXT,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_return_events_timeline ON public.return_events(return_case_id,created_at DESC);

CREATE TABLE public.refunds (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 return_case_id UUID REFERENCES public.return_cases(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 refund_method TEXT NOT NULL CHECK (refund_method IN ('original_method','cash','instapay','vodafone_cash','bank_transfer','store_credit','manual')),
 status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','processing','processed','failed','cancelled')),
 external_reference TEXT,
 idempotency_key UUID NOT NULL,
 reason TEXT,
 requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 approved_at TIMESTAMPTZ,
 processed_at TIMESTAMPTZ,
 approved_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT refunds_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_refunds_shop_status ON public.refunds(shop_id,status,created_at DESC);
CREATE INDEX idx_refunds_order ON public.refunds(order_id);

CREATE TABLE public.inventory_locations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 store_location_id UUID NOT NULL REFERENCES public.store_locations(id) ON DELETE RESTRICT,
 code TEXT NOT NULL,
 name TEXT NOT NULL,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT inventory_locations_code_unique UNIQUE(shop_id,code),
 CONSTRAINT inventory_locations_store_location_unique UNIQUE(store_location_id)
);

CREATE TABLE public.product_stock_balances (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 on_hand_quantity INTEGER NOT NULL DEFAULT 0 CHECK (on_hand_quantity >= 0),
 reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
 damaged_quantity INTEGER NOT NULL DEFAULT 0 CHECK (damaged_quantity >= 0),
 available_quantity INTEGER GENERATED ALWAYS AS (on_hand_quantity - reserved_quantity - damaged_quantity) STORED,
 reorder_point INTEGER NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT product_stock_balance_unique UNIQUE(inventory_location_id,product_id),
 CONSTRAINT product_stock_balance_reserved_check CHECK (reserved_quantity + damaged_quantity <= on_hand_quantity)
);
CREATE INDEX idx_product_stock_balance_product ON public.product_stock_balances(shop_id,product_id);
CREATE INDEX idx_product_stock_balance_low ON public.product_stock_balances(shop_id,inventory_location_id,available_quantity) WHERE available_quantity <= reorder_point;

CREATE TABLE public.product_stock_movements (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 movement_type TEXT NOT NULL CHECK (movement_type IN ('opening','purchase','sale','reservation','release','return','transfer_in','transfer_out','adjustment','damage','write_off')),
 quantity_delta INTEGER NOT NULL CHECK (quantity_delta <> 0),
 quantity_before INTEGER NOT NULL CHECK (quantity_before >= 0),
 quantity_after INTEGER NOT NULL CHECK (quantity_after >= 0),
 source_type TEXT,
 source_id UUID,
 idempotency_key UUID,
 reason TEXT,
 performed_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT product_stock_movement_delta_check CHECK (quantity_after - quantity_before = quantity_delta),
 CONSTRAINT product_stock_movement_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_product_stock_movements_product ON public.product_stock_movements(shop_id,product_id,created_at DESC);
CREATE INDEX idx_product_stock_movements_source ON public.product_stock_movements(source_type,source_id);

CREATE TABLE public.stock_reservations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 order_item_id UUID REFERENCES public.order_items(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 quantity INTEGER NOT NULL CHECK (quantity > 0),
 status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','consumed','released','expired')),
 expires_at TIMESTAMPTZ,
 consumed_at TIMESTAMPTZ,
 released_at TIMESTAMPTZ,
 idempotency_key UUID NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT stock_reservations_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_stock_reservations_order ON public.stock_reservations(order_id,status);
CREATE INDEX idx_stock_reservations_expiry ON public.stock_reservations(expires_at) WHERE status='reserved' AND expires_at IS NOT NULL;

CREATE TABLE public.service_parts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 part_code TEXT NOT NULL,
 name TEXT NOT NULL,
 description TEXT,
 unit_cost_cents BIGINT NOT NULL DEFAULT 0 CHECK (unit_cost_cents >= 0),
 retail_price_cents BIGINT NOT NULL DEFAULT 0 CHECK (retail_price_cents >= 0),
 reorder_point INTEGER NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
 is_serialized BOOLEAN NOT NULL DEFAULT false,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT service_parts_code_unique UNIQUE(shop_id,part_code)
);

CREATE TABLE public.part_stock_balances (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 service_part_id UUID NOT NULL REFERENCES public.service_parts(id) ON DELETE RESTRICT,
 on_hand_quantity INTEGER NOT NULL DEFAULT 0 CHECK (on_hand_quantity >= 0),
 reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
 damaged_quantity INTEGER NOT NULL DEFAULT 0 CHECK (damaged_quantity >= 0),
 available_quantity INTEGER GENERATED ALWAYS AS (on_hand_quantity-reserved_quantity-damaged_quantity) STORED,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT part_stock_balance_unique UNIQUE(inventory_location_id,service_part_id),
 CONSTRAINT part_stock_balance_reserved_check CHECK (reserved_quantity+damaged_quantity <= on_hand_quantity)
);

CREATE TABLE public.part_stock_movements (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 service_part_id UUID NOT NULL REFERENCES public.service_parts(id) ON DELETE RESTRICT,
 movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase','job_use','return','transfer_in','transfer_out','adjustment','damage','write_off')),
 quantity_delta INTEGER NOT NULL CHECK (quantity_delta <> 0),
 quantity_before INTEGER NOT NULL CHECK (quantity_before >= 0),
 quantity_after INTEGER NOT NULL CHECK (quantity_after >= 0),
 source_type TEXT,
 source_id UUID,
 idempotency_key UUID,
 reason TEXT,
 performed_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT part_stock_movement_delta_check CHECK (quantity_after-quantity_before=quantity_delta),
 CONSTRAINT part_stock_movement_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_part_stock_movements_part ON public.part_stock_movements(shop_id,service_part_id,created_at DESC);

CREATE TABLE public.repair_jobs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 maintenance_request_id UUID UNIQUE REFERENCES public.maintenance_requests(id) ON DELETE RESTRICT,
 order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
 customer_profile_id UUID REFERENCES public.customer_profiles(id) ON DELETE SET NULL,
 job_number TEXT NOT NULL,
 customer_name TEXT NOT NULL,
 customer_phone TEXT NOT NULL,
 device_brand TEXT,
 device_model TEXT NOT NULL,
 device_serial_ciphertext TEXT,
 device_identifier_last4 CHAR(4),
 problem_description TEXT NOT NULL,
 intake_notes TEXT,
 intake_accessories JSONB NOT NULL DEFAULT '[]'::jsonb,
 status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','diagnosing','awaiting_customer_approval','approved','waiting_for_parts','in_repair','quality_check','ready_for_pickup','delivered','cancelled')),
 priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
 assigned_to TEXT,
 received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 estimated_completion_at TIMESTAMPTZ,
 completed_at TIMESTAMPTZ,
 delivered_at TIMESTAMPTZ,
 idempotency_key UUID,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT repair_jobs_number_unique UNIQUE(shop_id,job_number),
 CONSTRAINT repair_jobs_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_repair_jobs_shop_status ON public.repair_jobs(shop_id,status,created_at DESC);
CREATE INDEX idx_repair_jobs_customer_phone ON public.repair_jobs(shop_id,customer_phone,created_at DESC);
CREATE INDEX idx_repair_jobs_assignee ON public.repair_jobs(shop_id,assigned_to,status);

CREATE TABLE public.repair_diagnostics (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 repair_job_id UUID NOT NULL REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 diagnostic_type TEXT NOT NULL,
 result TEXT NOT NULL,
 outcome TEXT CHECK (outcome IS NULL OR outcome IN ('pass','fail','warning','not_tested')),
 performed_by TEXT,
 attachment_object_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
 performed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_repair_diagnostics_job ON public.repair_diagnostics(repair_job_id,performed_at DESC);

CREATE TABLE public.repair_quotes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 repair_job_id UUID NOT NULL REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 quote_version SMALLINT NOT NULL CHECK (quote_version > 0),
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','rejected','expired','superseded')),
 parts_subtotal_cents BIGINT NOT NULL DEFAULT 0 CHECK (parts_subtotal_cents >= 0),
 labor_subtotal_cents BIGINT NOT NULL DEFAULT 0 CHECK (labor_subtotal_cents >= 0),
 discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
 tax_cents BIGINT NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
 total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 valid_until TIMESTAMPTZ,
 customer_decision_at TIMESTAMPTZ,
 decision_note TEXT,
 created_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT repair_quotes_version_unique UNIQUE(repair_job_id,quote_version)
);
CREATE INDEX idx_repair_quotes_job_status ON public.repair_quotes(repair_job_id,status);

CREATE TABLE public.repair_quote_lines (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 repair_quote_id UUID NOT NULL REFERENCES public.repair_quotes(id) ON DELETE RESTRICT,
 line_type TEXT NOT NULL CHECK (line_type IN ('part','labor','diagnostic','fee','discount')),
 service_part_id UUID REFERENCES public.service_parts(id) ON DELETE SET NULL,
 description TEXT NOT NULL,
 quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
 unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
 line_total_cents BIGINT NOT NULL CHECK (line_total_cents >= 0),
 sort_order SMALLINT NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_repair_quote_lines_quote ON public.repair_quote_lines(repair_quote_id,sort_order);

CREATE TABLE public.repair_work_logs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 repair_job_id UUID NOT NULL REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 technician_id TEXT,
 work_type TEXT NOT NULL,
 description TEXT NOT NULL,
 duration_minutes INTEGER CHECK (duration_minutes IS NULL OR duration_minutes > 0),
 started_at TIMESTAMPTZ,
 ended_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT repair_work_log_time_check CHECK (ended_at IS NULL OR started_at IS NULL OR ended_at >= started_at)
);
CREATE INDEX idx_repair_work_logs_job ON public.repair_work_logs(repair_job_id,created_at DESC);

CREATE TABLE public.repair_job_parts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 repair_job_id UUID NOT NULL REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 service_part_id UUID NOT NULL REFERENCES public.service_parts(id) ON DELETE RESTRICT,
 quantity_reserved INTEGER NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
 quantity_used INTEGER NOT NULL DEFAULT 0 CHECK (quantity_used >= 0),
 unit_cost_cents BIGINT NOT NULL DEFAULT 0 CHECK (unit_cost_cents >= 0),
 unit_price_cents BIGINT NOT NULL DEFAULT 0 CHECK (unit_price_cents >= 0),
 status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','used','returned','released')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT repair_job_part_unique UNIQUE(repair_job_id,service_part_id),
 CONSTRAINT repair_job_part_used_check CHECK (quantity_used <= quantity_reserved OR status='used')
);
CREATE INDEX idx_repair_job_parts_job ON public.repair_job_parts(repair_job_id);

CREATE TABLE public.repair_status_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 repair_job_id UUID NOT NULL REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','technician','admin','system')),
 actor_id TEXT,
 note TEXT,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_repair_status_events_timeline ON public.repair_status_events(repair_job_id,created_at DESC);

CREATE TABLE public.warranty_policies (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 code TEXT NOT NULL,
 name TEXT NOT NULL,
 coverage_type TEXT NOT NULL CHECK (coverage_type IN ('manufacturer','store','repair_service','extended')),
 duration_days INTEGER NOT NULL CHECK (duration_days >= 0),
 terms JSONB NOT NULL DEFAULT '{}'::jsonb,
 exclusions JSONB NOT NULL DEFAULT '[]'::jsonb,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT warranty_policies_code_unique UNIQUE(shop_id,code)
);

CREATE TABLE public.warranties (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 warranty_policy_id UUID NOT NULL REFERENCES public.warranty_policies(id) ON DELETE RESTRICT,
 order_item_id UUID REFERENCES public.order_items(id) ON DELETE RESTRICT,
 product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
 repair_job_id UUID REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 customer_name TEXT NOT NULL,
 customer_phone TEXT NOT NULL,
 product_name_snapshot TEXT NOT NULL,
 serial_number_hash TEXT,
 serial_number_last4 CHAR(4),
 starts_on DATE NOT NULL,
 expires_on DATE NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','void','claimed')),
 issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT warranties_date_check CHECK (expires_on >= starts_on),
 CONSTRAINT warranties_subject_check CHECK (order_item_id IS NOT NULL OR repair_job_id IS NOT NULL)
);
CREATE INDEX idx_warranties_customer_phone ON public.warranties(shop_id,customer_phone,expires_on DESC);
CREATE INDEX idx_warranties_serial_hash ON public.warranties(shop_id,serial_number_hash) WHERE serial_number_hash IS NOT NULL;

CREATE TABLE public.warranty_claims (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 warranty_id UUID NOT NULL REFERENCES public.warranties(id) ON DELETE RESTRICT,
 repair_job_id UUID REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 claim_number TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','approved','rejected','in_repair','resolved','closed')),
 issue_description TEXT NOT NULL,
 decision_reason TEXT,
 covered_amount_cents BIGINT NOT NULL DEFAULT 0 CHECK (covered_amount_cents >= 0),
 submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 decided_at TIMESTAMPTZ,
 resolved_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT warranty_claim_number_unique UNIQUE(shop_id,claim_number)
);
CREATE INDEX idx_warranty_claims_status ON public.warranty_claims(shop_id,status,created_at DESC);

CREATE TABLE public.trade_in_assessments (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 trade_request_id UUID NOT NULL REFERENCES public.trade_requests(id) ON DELETE RESTRICT,
 assessor_id TEXT,
 device_brand TEXT,
 device_model TEXT NOT NULL,
 storage_capacity TEXT,
 color TEXT,
 condition_grade TEXT CHECK (condition_grade IS NULL OR condition_grade IN ('A','B','C','D','parts_only')),
 battery_health SMALLINT CHECK (battery_health IS NULL OR battery_health BETWEEN 0 AND 100),
 serial_number_hash TEXT,
 serial_number_last4 CHAR(4),
 screen_state TEXT,
 body_state TEXT,
 functionality JSONB NOT NULL DEFAULT '{}'::jsonb,
 originality JSONB NOT NULL DEFAULT '{}'::jsonb,
 accessories JSONB NOT NULL DEFAULT '[]'::jsonb,
 estimated_market_value_cents BIGINT CHECK (estimated_market_value_cents IS NULL OR estimated_market_value_cents >= 0),
 internal_assessment JSONB NOT NULL DEFAULT '{}'::jsonb,
 assessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_trade_assessments_request ON public.trade_in_assessments(trade_request_id,assessed_at DESC);

CREATE TABLE public.trade_in_quotes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 assessment_id UUID NOT NULL REFERENCES public.trade_in_assessments(id) ON DELETE RESTRICT,
 quote_number TEXT NOT NULL,
 offered_value_cents BIGINT NOT NULL CHECK (offered_value_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','rejected','expired','superseded')),
 valid_until TIMESTAMPTZ,
 customer_decision_at TIMESTAMPTZ,
 decision_note TEXT,
 created_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT trade_in_quote_number_unique UNIQUE(shop_id,quote_number)
);
CREATE INDEX idx_trade_in_quotes_assessment ON public.trade_in_quotes(assessment_id,status);

CREATE TABLE public.trade_in_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 trade_request_id UUID NOT NULL REFERENCES public.trade_requests(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','assessor','system')),
 actor_id TEXT,
 note TEXT,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_trade_in_events_timeline ON public.trade_in_events(trade_request_id,created_at DESC);

CREATE TABLE public.trade_in_credits (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 trade_in_quote_id UUID NOT NULL REFERENCES public.trade_in_quotes(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 credit_amount_cents BIGINT NOT NULL CHECK (credit_amount_cents > 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 applied_by TEXT,
 CONSTRAINT trade_in_credit_quote_order_unique UNIQUE(trade_in_quote_id,order_id)
);
CREATE INDEX idx_trade_in_credits_order ON public.trade_in_credits(order_id);

CREATE TABLE public.finance_providers (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 provider_code TEXT NOT NULL,
 provider_type TEXT NOT NULL CHECK (provider_type IN ('bank','card_issuer','finance_company','bnpl','internal')),
 name TEXT NOT NULL,
 country_code CHAR(2) NOT NULL DEFAULT 'EG',
 website_url TEXT,
 support_phone TEXT,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT finance_providers_code_unique UNIQUE(shop_id,provider_code)
);

CREATE TABLE public.installment_programs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 finance_provider_id UUID NOT NULL REFERENCES public.finance_providers(id) ON DELETE RESTRICT,
 program_code TEXT NOT NULL,
 name TEXT NOT NULL,
 eligible_card_networks TEXT[] NOT NULL DEFAULT '{}',
 tenor_months SMALLINT NOT NULL CHECK (tenor_months BETWEEN 2 AND 120),
 min_order_amount_cents BIGINT NOT NULL DEFAULT 0 CHECK (min_order_amount_cents >= 0),
 max_order_amount_cents BIGINT CHECK (max_order_amount_cents IS NULL OR max_order_amount_cents >= min_order_amount_cents),
 down_payment_type TEXT NOT NULL DEFAULT 'none' CHECK (down_payment_type IN ('none','fixed','percentage')),
 down_payment_value NUMERIC(10,4) NOT NULL DEFAULT 0 CHECK (down_payment_value >= 0),
 customer_interest_rate NUMERIC(8,5) NOT NULL DEFAULT 0 CHECK (customer_interest_rate >= 0),
 merchant_fee_rate NUMERIC(8,5) NOT NULL DEFAULT 0 CHECK (merchant_fee_rate >= 0),
 admin_fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (admin_fee_cents >= 0),
 requires_bank_approval BOOLEAN NOT NULL DEFAULT true,
 requires_documents BOOLEAN NOT NULL DEFAULT true,
 terms_text TEXT,
 terms_url TEXT,
 effective_from TIMESTAMPTZ,
 effective_until TIMESTAMPTZ,
 is_active BOOLEAN NOT NULL DEFAULT false,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT installment_program_code_unique UNIQUE(shop_id,program_code),
 CONSTRAINT installment_program_window_check CHECK (effective_until IS NULL OR effective_from IS NULL OR effective_until > effective_from),
 CONSTRAINT installment_program_downpayment_check CHECK ((down_payment_type <> 'percentage' OR down_payment_value <= 100))
);
CREATE INDEX idx_installment_programs_provider_active ON public.installment_programs(shop_id,finance_provider_id,is_active,tenor_months);

CREATE TABLE public.installment_applications (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 finance_provider_id UUID NOT NULL REFERENCES public.finance_providers(id) ON DELETE RESTRICT,
 installment_program_id UUID REFERENCES public.installment_programs(id) ON DELETE RESTRICT,
 application_number TEXT NOT NULL,
 customer_name TEXT NOT NULL,
 customer_phone TEXT NOT NULL,
 requested_amount_cents BIGINT NOT NULL CHECK (requested_amount_cents > 0),
 down_payment_cents BIGINT NOT NULL DEFAULT 0 CHECK (down_payment_cents >= 0),
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','documents_required','under_review','approved','rejected','cancelled','contracted')),
 provider_application_reference TEXT,
 admin_notes TEXT,
 submitted_at TIMESTAMPTZ,
 decision_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT installment_application_number_unique UNIQUE(shop_id,application_number),
 CONSTRAINT installment_application_downpayment_check CHECK (down_payment_cents <= requested_amount_cents)
);
CREATE INDEX idx_installment_applications_order ON public.installment_applications(order_id,created_at DESC);
CREATE INDEX idx_installment_applications_status ON public.installment_applications(shop_id,status,created_at DESC);

CREATE TABLE public.installment_documents (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 application_id UUID NOT NULL REFERENCES public.installment_applications(id) ON DELETE RESTRICT,
 document_type TEXT NOT NULL CHECK (document_type IN ('national_id_front','national_id_back','proof_of_income','bank_statement','card_front_masked','consent','contract','other')),
 storage_object_key TEXT NOT NULL,
 sha256_hex CHAR(64),
 content_type TEXT NOT NULL,
 file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
 verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','rejected','expired')),
 uploaded_by TEXT,
 reviewed_by TEXT,
 reviewed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_installment_documents_application ON public.installment_documents(application_id,created_at DESC);

CREATE TABLE public.installment_contracts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 application_id UUID NOT NULL UNIQUE REFERENCES public.installment_applications(id) ON DELETE RESTRICT,
 provider_contract_reference TEXT,
 approved_principal_cents BIGINT NOT NULL CHECK (approved_principal_cents > 0),
 down_payment_cents BIGINT NOT NULL DEFAULT 0 CHECK (down_payment_cents >= 0),
 fees_cents BIGINT NOT NULL DEFAULT 0 CHECK (fees_cents >= 0),
 total_payable_cents BIGINT NOT NULL CHECK (total_payable_cents >= approved_principal_cents),
 tenor_months SMALLINT NOT NULL CHECK (tenor_months BETWEEN 2 AND 120),
 annual_percentage_rate NUMERIC(8,5) NOT NULL DEFAULT 0 CHECK (annual_percentage_rate >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 status TEXT NOT NULL DEFAULT 'pending_signature' CHECK (status IN ('pending_signature','active','completed','defaulted','cancelled')),
 signed_document_object_key TEXT,
 signed_at TIMESTAMPTZ,
 first_due_date DATE,
 activated_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_installment_contracts_status ON public.installment_contracts(shop_id,status);

CREATE TABLE public.installment_schedule (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 contract_id UUID NOT NULL REFERENCES public.installment_contracts(id) ON DELETE RESTRICT,
 installment_number SMALLINT NOT NULL CHECK (installment_number > 0),
 due_date DATE NOT NULL,
 principal_cents BIGINT NOT NULL DEFAULT 0 CHECK (principal_cents >= 0),
 fees_cents BIGINT NOT NULL DEFAULT 0 CHECK (fees_cents >= 0),
 amount_due_cents BIGINT NOT NULL CHECK (amount_due_cents > 0),
 amount_paid_cents BIGINT NOT NULL DEFAULT 0 CHECK (amount_paid_cents >= 0),
 status TEXT NOT NULL DEFAULT 'due' CHECK (status IN ('due','partially_paid','paid','overdue','waived')),
 paid_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT installment_schedule_number_unique UNIQUE(contract_id,installment_number),
 CONSTRAINT installment_schedule_paid_check CHECK (amount_paid_cents <= amount_due_cents)
);
CREATE INDEX idx_installment_schedule_due ON public.installment_schedule(shop_id,status,due_date);

CREATE TABLE public.promotions (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 promotion_code TEXT,
 name TEXT NOT NULL,
 description TEXT,
 promotion_type TEXT NOT NULL CHECK (promotion_type IN ('percentage','fixed_amount','free_shipping','bundle_price','buy_x_get_y')),
 discount_percent NUMERIC(7,4) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
 discount_amount_cents BIGINT CHECK (discount_amount_cents IS NULL OR discount_amount_cents >= 0),
 max_discount_cents BIGINT CHECK (max_discount_cents IS NULL OR max_discount_cents >= 0),
 minimum_order_cents BIGINT NOT NULL DEFAULT 0 CHECK (minimum_order_cents >= 0),
 priority SMALLINT NOT NULL DEFAULT 100,
 is_stackable BOOLEAN NOT NULL DEFAULT false,
 total_redemption_limit INTEGER CHECK (total_redemption_limit IS NULL OR total_redemption_limit > 0),
 per_customer_limit INTEGER CHECK (per_customer_limit IS NULL OR per_customer_limit > 0),
 conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
 starts_at TIMESTAMPTZ,
 ends_at TIMESTAMPTZ,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','active','paused','ended','archived')),
 created_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT promotions_window_check CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
 CONSTRAINT promotions_discount_value_check CHECK ((promotion_type <> 'percentage' OR discount_percent IS NOT NULL) AND (promotion_type <> 'fixed_amount' OR discount_amount_cents IS NOT NULL))
);
CREATE INDEX idx_promotions_active_window ON public.promotions(shop_id,status,starts_at,ends_at);

CREATE TABLE public.promotion_products (
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 promotion_id UUID NOT NULL REFERENCES public.promotions(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(promotion_id,product_id)
);
CREATE INDEX idx_promotion_products_product ON public.promotion_products(shop_id,product_id);

CREATE TABLE public.promotion_categories (
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 promotion_id UUID NOT NULL REFERENCES public.promotions(id) ON DELETE RESTRICT,
 category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(promotion_id,category_id)
);
CREATE INDEX idx_promotion_categories_category ON public.promotion_categories(shop_id,category_id);

CREATE TABLE public.coupons (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 promotion_id UUID REFERENCES public.promotions(id) ON DELETE RESTRICT,
 code TEXT NOT NULL,
 description TEXT,
 usage_limit_total INTEGER CHECK (usage_limit_total IS NULL OR usage_limit_total > 0),
 usage_limit_per_customer INTEGER CHECK (usage_limit_per_customer IS NULL OR usage_limit_per_customer > 0),
 starts_at TIMESTAMPTZ,
 expires_at TIMESTAMPTZ,
 is_active BOOLEAN NOT NULL DEFAULT false,
 created_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT coupons_code_format_check CHECK (code ~ '^[A-Za-z0-9_-]{3,32}$'),
 CONSTRAINT coupons_window_check CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);
CREATE UNIQUE INDEX idx_coupons_shop_code_unique ON public.coupons(shop_id,upper(code));
CREATE INDEX idx_coupons_active_expiry ON public.coupons(shop_id,is_active,expires_at);

CREATE TABLE public.coupon_redemptions (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
 promotion_id UUID REFERENCES public.promotions(id) ON DELETE RESTRICT,
 order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
 customer_phone TEXT NOT NULL,
 discount_amount_cents BIGINT NOT NULL CHECK (discount_amount_cents >= 0),
 status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','redeemed','voided')),
 reserved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 redeemed_at TIMESTAMPTZ,
 voided_at TIMESTAMPTZ,
 CONSTRAINT coupon_redemption_order_unique UNIQUE(coupon_id,order_id)
);
CREATE INDEX idx_coupon_redemptions_customer ON public.coupon_redemptions(shop_id,coupon_id,customer_phone);
CREATE INDEX idx_coupon_redemptions_order ON public.coupon_redemptions(order_id);

CREATE TABLE public.payment_transactions (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
 repair_job_id UUID REFERENCES public.repair_jobs(id) ON DELETE RESTRICT,
 installment_schedule_id UUID REFERENCES public.installment_schedule(id) ON DELETE RESTRICT,
 shipment_id UUID REFERENCES public.shipments(id) ON DELETE RESTRICT,
 refund_id UUID REFERENCES public.refunds(id) ON DELETE RESTRICT,
 transaction_type TEXT NOT NULL CHECK (transaction_type IN ('collection','repair_charge','installment_payment','refund','cod_remittance','deposit','adjustment')),
 payment_method TEXT NOT NULL CHECK (payment_method IN ('cash','card','bank_transfer','instapay','vodafone_cash','cash_on_delivery','credit_card_installment','store_credit','other')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('initiated','pending','succeeded','failed','reversed','cancelled')),
 amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 provider_name TEXT,
 provider_reference TEXT,
 idempotency_key UUID NOT NULL,
 proof_object_key TEXT,
 notes TEXT,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 settled_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT payment_transactions_idempotency_unique UNIQUE(shop_id,idempotency_key),
 CONSTRAINT payment_transactions_subject_check CHECK (num_nonnulls(order_id,repair_job_id,installment_schedule_id,shipment_id,refund_id) >= 1)
);
CREATE INDEX idx_payment_transactions_order ON public.payment_transactions(order_id,occurred_at DESC);
CREATE INDEX idx_payment_transactions_status ON public.payment_transactions(shop_id,status,occurred_at DESC);
CREATE UNIQUE INDEX idx_payment_transactions_provider_ref ON public.payment_transactions(shop_id,provider_name,provider_reference) WHERE provider_reference IS NOT NULL;

CREATE TABLE public.notification_outbox (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 channel TEXT NOT NULL CHECK (channel IN ('email','sms','whatsapp','push','in_app')),
 recipient TEXT NOT NULL,
 template_key TEXT NOT NULL,
 payload JSONB NOT NULL DEFAULT '{}'::jsonb,
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','sent','failed','cancelled')),
 deduplication_key TEXT,
 scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 locked_at TIMESTAMPTZ,
 sent_at TIMESTAMPTZ,
 last_error_code TEXT,
 attempts_count SMALLINT NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT notification_outbox_dedupe_unique UNIQUE(shop_id,deduplication_key)
);
CREATE INDEX idx_notification_outbox_due ON public.notification_outbox(scheduled_at,created_at) WHERE status IN ('pending','failed');

CREATE TABLE public.notification_attempts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL DEFAULT '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid REFERENCES public.shops(id) ON DELETE RESTRICT,
 notification_id UUID NOT NULL REFERENCES public.notification_outbox(id) ON DELETE RESTRICT,
 attempt_number SMALLINT NOT NULL CHECK (attempt_number > 0),
 provider_reference TEXT,
 status TEXT NOT NULL CHECK (status IN ('sent','failed','accepted')),
 error_code TEXT,
 attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT notification_attempt_unique UNIQUE(notification_id,attempt_number)
);
CREATE INDEX idx_notification_attempts_notification ON public.notification_attempts(notification_id,attempted_at DESC);

CREATE INDEX idx_shipments_shop_id ON public.shipments(shop_id);
CREATE INDEX idx_store_locations_shop_active ON public.store_locations(shop_id,is_active,location_type);
CREATE INDEX idx_delivery_services_shop_active ON public.delivery_services(shop_id,is_active);
CREATE INDEX idx_delivery_zones_shop_active ON public.delivery_zones(shop_id,is_active,governorate,city);
CREATE INDEX idx_delivery_rate_cards_zone_service ON public.delivery_rate_cards(shop_id,delivery_zone_id,delivery_service_id,is_active);
CREATE INDEX idx_return_items_product ON public.return_items(product_id);
CREATE INDEX idx_repair_jobs_maintenance_request ON public.repair_jobs(maintenance_request_id);
CREATE INDEX idx_repair_jobs_order ON public.repair_jobs(order_id);
CREATE INDEX idx_warranties_order_item ON public.warranties(order_item_id);
CREATE INDEX idx_warranty_claims_warranty ON public.warranty_claims(warranty_id);
CREATE INDEX idx_installment_schedule_contract_due ON public.installment_schedule(contract_id,due_date);
CREATE INDEX idx_notification_outbox_shop_status ON public.notification_outbox(shop_id,status,scheduled_at);

CREATE TRIGGER trg_store_locations_updated_at BEFORE UPDATE ON public.store_locations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_delivery_carriers_updated_at BEFORE UPDATE ON public.delivery_carriers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_delivery_services_updated_at BEFORE UPDATE ON public.delivery_services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_delivery_zones_updated_at BEFORE UPDATE ON public.delivery_zones FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_shipments_updated_at BEFORE UPDATE ON public.shipments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_cod_settlements_updated_at BEFORE UPDATE ON public.cod_settlements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_return_cases_updated_at BEFORE UPDATE ON public.return_cases FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_refunds_updated_at BEFORE UPDATE ON public.refunds FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_service_parts_updated_at BEFORE UPDATE ON public.service_parts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_repair_jobs_updated_at BEFORE UPDATE ON public.repair_jobs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_repair_quotes_updated_at BEFORE UPDATE ON public.repair_quotes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_repair_job_parts_updated_at BEFORE UPDATE ON public.repair_job_parts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_warranty_policies_updated_at BEFORE UPDATE ON public.warranty_policies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_installment_applications_updated_at BEFORE UPDATE ON public.installment_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_installment_contracts_updated_at BEFORE UPDATE ON public.installment_contracts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_installment_schedule_updated_at BEFORE UPDATE ON public.installment_schedule FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_finance_providers_updated_at BEFORE UPDATE ON public.finance_providers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_installment_programs_updated_at BEFORE UPDATE ON public.installment_programs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_promotions_updated_at BEFORE UPDATE ON public.promotions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_cod_settlements_carrier_id_fk ON public.cod_settlements(carrier_id);
CREATE INDEX idx_cod_settlements_shipment_id_fk ON public.cod_settlements(shipment_id);
CREATE INDEX idx_coupon_redemptions_promotion_id_fk ON public.coupon_redemptions(promotion_id);
CREATE INDEX idx_coupons_promotion_id_fk ON public.coupons(promotion_id);
CREATE INDEX idx_delivery_attempts_shop_id_fk ON public.delivery_attempts(shop_id);
CREATE INDEX idx_delivery_rate_cards_delivery_service_id_fk ON public.delivery_rate_cards(delivery_service_id);
CREATE INDEX idx_delivery_rate_cards_delivery_zone_id_fk ON public.delivery_rate_cards(delivery_zone_id);
CREATE INDEX idx_delivery_services_carrier_id_fk ON public.delivery_services(carrier_id);
CREATE INDEX idx_installment_applications_finance_provider_id_fk ON public.installment_applications(finance_provider_id);
CREATE INDEX idx_installment_applications_installment_program_id_fk ON public.installment_applications(installment_program_id);
CREATE INDEX idx_installment_documents_shop_id_fk ON public.installment_documents(shop_id);
CREATE INDEX idx_installment_programs_finance_provider_id_fk ON public.installment_programs(finance_provider_id);
CREATE INDEX idx_notification_attempts_shop_id_fk ON public.notification_attempts(shop_id);
CREATE INDEX idx_order_status_events_shop_id_fk ON public.order_status_events(shop_id);
CREATE INDEX idx_part_stock_balances_service_part_id_fk ON public.part_stock_balances(service_part_id);
CREATE INDEX idx_part_stock_balances_shop_id_fk ON public.part_stock_balances(shop_id);
CREATE INDEX idx_part_stock_movements_inventory_location_id_fk ON public.part_stock_movements(inventory_location_id);
CREATE INDEX idx_part_stock_movements_service_part_id_fk ON public.part_stock_movements(service_part_id);
CREATE INDEX idx_payment_transactions_installment_schedule_id_fk ON public.payment_transactions(installment_schedule_id);
CREATE INDEX idx_payment_transactions_refund_id_fk ON public.payment_transactions(refund_id);
CREATE INDEX idx_payment_transactions_repair_job_id_fk ON public.payment_transactions(repair_job_id);
CREATE INDEX idx_payment_transactions_shipment_id_fk ON public.payment_transactions(shipment_id);
CREATE INDEX idx_product_stock_balances_product_id_fk ON public.product_stock_balances(product_id);
CREATE INDEX idx_product_stock_movements_inventory_location_id_fk ON public.product_stock_movements(inventory_location_id);
CREATE INDEX idx_product_stock_movements_product_id_fk ON public.product_stock_movements(product_id);
CREATE INDEX idx_promotion_categories_category_id_fk ON public.promotion_categories(category_id);
CREATE INDEX idx_promotion_products_product_id_fk ON public.promotion_products(product_id);
CREATE INDEX idx_refunds_return_case_id_fk ON public.refunds(return_case_id);
CREATE INDEX idx_repair_diagnostics_shop_id_fk ON public.repair_diagnostics(shop_id);
CREATE INDEX idx_repair_job_parts_service_part_id_fk ON public.repair_job_parts(service_part_id);
CREATE INDEX idx_repair_job_parts_shop_id_fk ON public.repair_job_parts(shop_id);
CREATE INDEX idx_repair_jobs_customer_profile_id_fk ON public.repair_jobs(customer_profile_id);
CREATE INDEX idx_repair_quote_lines_service_part_id_fk ON public.repair_quote_lines(service_part_id);
CREATE INDEX idx_repair_quote_lines_shop_id_fk ON public.repair_quote_lines(shop_id);
CREATE INDEX idx_repair_quotes_shop_id_fk ON public.repair_quotes(shop_id);
CREATE INDEX idx_repair_status_events_shop_id_fk ON public.repair_status_events(shop_id);
CREATE INDEX idx_repair_work_logs_shop_id_fk ON public.repair_work_logs(shop_id);
CREATE INDEX idx_return_events_shop_id_fk ON public.return_events(shop_id);
CREATE INDEX idx_return_items_order_item_id_fk ON public.return_items(order_item_id);
CREATE INDEX idx_return_items_shop_id_fk ON public.return_items(shop_id);
CREATE INDEX idx_shipment_items_product_id_fk ON public.shipment_items(product_id);
CREATE INDEX idx_shipment_items_shipment_id_fk ON public.shipment_items(shipment_id);
CREATE INDEX idx_shipments_delivery_service_id_fk ON public.shipments(delivery_service_id);
CREATE INDEX idx_shipments_origin_location_id_fk ON public.shipments(origin_location_id);
CREATE INDEX idx_stock_reservations_inventory_location_id_fk ON public.stock_reservations(inventory_location_id);
CREATE INDEX idx_stock_reservations_order_item_id_fk ON public.stock_reservations(order_item_id);
CREATE INDEX idx_stock_reservations_product_id_fk ON public.stock_reservations(product_id);
CREATE INDEX idx_trade_in_assessments_shop_id_fk ON public.trade_in_assessments(shop_id);
CREATE INDEX idx_trade_in_credits_shop_id_fk ON public.trade_in_credits(shop_id);
CREATE INDEX idx_trade_in_events_shop_id_fk ON public.trade_in_events(shop_id);
CREATE INDEX idx_warranties_product_id_fk ON public.warranties(product_id);
CREATE INDEX idx_warranties_repair_job_id_fk ON public.warranties(repair_job_id);
CREATE INDEX idx_warranties_warranty_policy_id_fk ON public.warranties(warranty_policy_id);
CREATE INDEX idx_warranty_claims_repair_job_id_fk ON public.warranty_claims(repair_job_id);

GRANT USAGE ON SCHEMA public TO boox_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.categories, public.products, public.product_images, public.orders, public.order_items, public.inventory_movements, public.leads, public.maintenance_requests, public.trade_requests, public.callback_requests, public.reservations, public.customer_sessions, public.customer_profiles, public.filter_definitions, public.homepage_sections, public.support_conversations, public.support_messages, public.support_handoffs, public.support_proposals, public.customer_addresses, public.admin_activity_log, public.dashboard_stats, public.otp_codes, public.verified_otps, public.rate_limit_buckets, public.support_knowledge, public.admin_users, public.store_locations, public.delivery_carriers, public.delivery_services, public.delivery_zones, public.delivery_rate_cards, public.shipments, public.shipment_items, public.shipment_events, public.delivery_attempts, public.cod_settlements, public.order_status_events, public.return_cases, public.return_items, public.return_events, public.refunds, public.inventory_locations, public.product_stock_balances, public.product_stock_movements, public.stock_reservations, public.service_parts, public.part_stock_balances, public.part_stock_movements, public.repair_jobs, public.repair_diagnostics, public.repair_quotes, public.repair_quote_lines, public.repair_work_logs, public.repair_job_parts, public.repair_status_events, public.warranty_policies, public.warranties, public.warranty_claims, public.trade_in_assessments, public.trade_in_quotes, public.trade_in_events, public.trade_in_credits, public.finance_providers, public.installment_programs, public.installment_applications, public.installment_documents, public.installment_contracts, public.installment_schedule, public.promotions, public.promotion_products, public.promotion_categories, public.coupons, public.coupon_redemptions, public.payment_transactions, public.notification_outbox, public.notification_attempts TO boox_app;
DROP POLICY IF EXISTS app_access ON public.categories;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.categories FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.products;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.products FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.product_images;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.product_images FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.orders;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.orders FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.order_items;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.order_items FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.inventory_movements;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.inventory_movements FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.leads;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.leads FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.maintenance_requests;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.maintenance_requests FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.trade_requests;
ALTER TABLE public.trade_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.trade_requests FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.callback_requests;
ALTER TABLE public.callback_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.callback_requests FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.reservations;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.reservations FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.customer_sessions;
ALTER TABLE public.customer_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.customer_sessions FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.customer_profiles;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.customer_profiles FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.filter_definitions;
ALTER TABLE public.filter_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.filter_definitions FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.homepage_sections;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.homepage_sections FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.support_conversations;
ALTER TABLE public.support_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.support_conversations FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.support_messages;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.support_messages FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.support_handoffs;
ALTER TABLE public.support_handoffs ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.support_handoffs FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.support_proposals;
ALTER TABLE public.support_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.support_proposals FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS customer_addresses_signed_session ON public.customer_addresses;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.customer_addresses FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid AND session_id = NULLIF(current_setting('app.customer_session_id', true), '')) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid AND session_id = NULLIF(current_setting('app.customer_session_id', true), ''));
DROP POLICY IF EXISTS app_access ON public.admin_activity_log;
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.admin_activity_log FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.dashboard_stats;
ALTER TABLE public.dashboard_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.dashboard_stats FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.otp_codes;
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.otp_codes FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.verified_otps;
ALTER TABLE public.verified_otps ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.verified_otps FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.rate_limit_buckets;
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.rate_limit_buckets FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.support_knowledge;
ALTER TABLE public.support_knowledge ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.support_knowledge FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.admin_users;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.admin_users FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.store_locations;
ALTER TABLE public.store_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.store_locations FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.delivery_carriers;
ALTER TABLE public.delivery_carriers ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.delivery_carriers FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.delivery_services;
ALTER TABLE public.delivery_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.delivery_services FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.delivery_zones;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.delivery_zones FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.delivery_rate_cards;
ALTER TABLE public.delivery_rate_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.delivery_rate_cards FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.shipments;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.shipments FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.shipment_items;
ALTER TABLE public.shipment_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.shipment_items FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.shipment_events;
ALTER TABLE public.shipment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.shipment_events FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.delivery_attempts;
ALTER TABLE public.delivery_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.delivery_attempts FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.cod_settlements;
ALTER TABLE public.cod_settlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.cod_settlements FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.order_status_events;
ALTER TABLE public.order_status_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.order_status_events FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.return_cases;
ALTER TABLE public.return_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.return_cases FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.return_items;
ALTER TABLE public.return_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.return_items FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.return_events;
ALTER TABLE public.return_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.return_events FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.refunds;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.refunds FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.inventory_locations;
ALTER TABLE public.inventory_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.inventory_locations FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.product_stock_balances;
ALTER TABLE public.product_stock_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.product_stock_balances FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.product_stock_movements;
ALTER TABLE public.product_stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.product_stock_movements FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.stock_reservations;
ALTER TABLE public.stock_reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.stock_reservations FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.service_parts;
ALTER TABLE public.service_parts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.service_parts FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.part_stock_balances;
ALTER TABLE public.part_stock_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.part_stock_balances FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.part_stock_movements;
ALTER TABLE public.part_stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.part_stock_movements FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_jobs;
ALTER TABLE public.repair_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_jobs FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_diagnostics;
ALTER TABLE public.repair_diagnostics ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_diagnostics FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_quotes;
ALTER TABLE public.repair_quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_quotes FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_quote_lines;
ALTER TABLE public.repair_quote_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_quote_lines FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_work_logs;
ALTER TABLE public.repair_work_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_work_logs FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_job_parts;
ALTER TABLE public.repair_job_parts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_job_parts FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.repair_status_events;
ALTER TABLE public.repair_status_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.repair_status_events FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.warranty_policies;
ALTER TABLE public.warranty_policies ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.warranty_policies FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.warranties;
ALTER TABLE public.warranties ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.warranties FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.warranty_claims;
ALTER TABLE public.warranty_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.warranty_claims FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.trade_in_assessments;
ALTER TABLE public.trade_in_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.trade_in_assessments FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.trade_in_quotes;
ALTER TABLE public.trade_in_quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.trade_in_quotes FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.trade_in_events;
ALTER TABLE public.trade_in_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.trade_in_events FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.trade_in_credits;
ALTER TABLE public.trade_in_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.trade_in_credits FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.finance_providers;
ALTER TABLE public.finance_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.finance_providers FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.installment_programs;
ALTER TABLE public.installment_programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_programs FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.installment_applications;
ALTER TABLE public.installment_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_applications FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.installment_documents;
ALTER TABLE public.installment_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_documents FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.installment_contracts;
ALTER TABLE public.installment_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_contracts FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.installment_schedule;
ALTER TABLE public.installment_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_schedule FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.promotions;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.promotions FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.promotion_products;
ALTER TABLE public.promotion_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.promotion_products FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.promotion_categories;
ALTER TABLE public.promotion_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.promotion_categories FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.coupons;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.coupons FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.coupon_redemptions;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.coupon_redemptions FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.payment_transactions;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.payment_transactions FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.notification_outbox;
ALTER TABLE public.notification_outbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.notification_outbox FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);
DROP POLICY IF EXISTS app_access ON public.notification_attempts;
ALTER TABLE public.notification_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.notification_attempts FOR ALL TO boox_app USING (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid) WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id', true), '')::uuid);

REVOKE UPDATE, DELETE ON TABLE public.admin_activity_log, public.order_items, public.inventory_movements, public.product_stock_movements, public.part_stock_movements, public.shipment_events, public.order_status_events, public.return_events, public.repair_diagnostics, public.repair_status_events, public.trade_in_events, public.notification_attempts FROM boox_app;



-- Fail-closed inserts: existing rows were backfilled above; every new row must carry
-- an explicit authenticated shop_id. Never silently write new tenants into BOOX Store.
ALTER TABLE public.admin_activity_log ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.admin_users ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.callback_requests ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.categories ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.cod_settlements ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.coupon_redemptions ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.coupons ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.customer_addresses ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.customer_profiles ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.customer_sessions ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.dashboard_stats ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.delivery_attempts ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.delivery_carriers ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.delivery_rate_cards ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.delivery_services ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.delivery_zones ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.filter_definitions ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.finance_providers ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.homepage_sections ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.installment_applications ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.installment_contracts ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.installment_documents ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.installment_programs ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.installment_schedule ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.inventory_locations ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.inventory_movements ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.leads ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.maintenance_requests ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.notification_attempts ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.notification_outbox ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.order_items ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.order_status_events ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.orders ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.otp_codes ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.part_stock_balances ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.part_stock_movements ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.payment_transactions ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.product_images ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.product_stock_balances ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.product_stock_movements ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.products ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.promotion_categories ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.promotion_products ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.promotions ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.rate_limit_buckets ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.refunds ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_diagnostics ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_job_parts ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_jobs ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_quote_lines ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_quotes ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_status_events ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.repair_work_logs ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.reservations ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.return_cases ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.return_events ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.return_items ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.service_parts ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.shipment_events ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.shipment_items ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.shipments ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.stock_reservations ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.store_locations ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.support_conversations ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.support_handoffs ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.support_knowledge ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.support_messages ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.support_proposals ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.trade_in_assessments ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.trade_in_credits ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.trade_in_events ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.trade_in_quotes ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.trade_requests ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.verified_otps ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.warranties ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.warranty_claims ALTER COLUMN shop_id DROP DEFAULT;
ALTER TABLE public.warranty_policies ALTER COLUMN shop_id DROP DEFAULT;

-- Composite tenant keys prevent cross-shop references even if a caller knows a foreign UUID.
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_shop_id ON public.products(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_delivery_carriers_shop_id ON public.delivery_carriers(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_shipments_shop_id ON public.shipments(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_coupons_shop_id ON public.coupons(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_shop_id ON public.orders(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_promotions_shop_id ON public.promotions(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_sessions_shop_session_id ON public.customer_sessions(shop_id,session_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_delivery_services_shop_id ON public.delivery_services(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_delivery_zones_shop_id ON public.delivery_zones(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_shop_id ON public.categories(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_finance_providers_shop_id ON public.finance_providers(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_installment_programs_shop_id ON public.installment_programs(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_installment_applications_shop_id ON public.installment_applications(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_installment_contracts_shop_id ON public.installment_contracts(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_store_locations_shop_id ON public.store_locations(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_notification_outbox_shop_id ON public.notification_outbox(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_inventory_locations_shop_id ON public.inventory_locations(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_service_parts_shop_id ON public.service_parts(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_installment_schedule_shop_id ON public.installment_schedule(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_refunds_shop_id ON public.refunds(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_repair_jobs_shop_id ON public.repair_jobs(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_return_cases_shop_id ON public.return_cases(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_profiles_shop_id ON public.customer_profiles(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_maintenance_requests_shop_id ON public.maintenance_requests(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_repair_quotes_shop_id ON public.repair_quotes(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_items_shop_id ON public.order_items(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_support_conversations_shop_id ON public.support_conversations(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_trade_requests_shop_id ON public.trade_requests(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_trade_in_quotes_shop_id ON public.trade_in_quotes(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_trade_in_assessments_shop_id ON public.trade_in_assessments(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_warranty_policies_shop_id ON public.warranty_policies(shop_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_warranties_shop_id ON public.warranties(shop_id,id);
ALTER TABLE public.callback_requests ADD CONSTRAINT fk_callback_requests_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.cod_settlements ADD CONSTRAINT fk_cod_settlements_carrier_id_same_shop FOREIGN KEY (shop_id,carrier_id) REFERENCES public.delivery_carriers(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.cod_settlements ADD CONSTRAINT fk_cod_settlements_shipment_id_same_shop FOREIGN KEY (shop_id,shipment_id) REFERENCES public.shipments(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.coupon_redemptions ADD CONSTRAINT fk_coupon_redemptions_coupon_id_same_shop FOREIGN KEY (shop_id,coupon_id) REFERENCES public.coupons(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.coupon_redemptions ADD CONSTRAINT fk_coupon_redemptions_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.coupon_redemptions ADD CONSTRAINT fk_coupon_redemptions_promotion_id_same_shop FOREIGN KEY (shop_id,promotion_id) REFERENCES public.promotions(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.coupons ADD CONSTRAINT fk_coupons_promotion_id_same_shop FOREIGN KEY (shop_id,promotion_id) REFERENCES public.promotions(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.customer_addresses ADD CONSTRAINT fk_customer_addresses_session_id_same_shop FOREIGN KEY (shop_id,session_id) REFERENCES public.customer_sessions(shop_id,session_id) ON DELETE CASCADE;
ALTER TABLE public.delivery_attempts ADD CONSTRAINT fk_delivery_attempts_shipment_id_same_shop FOREIGN KEY (shop_id,shipment_id) REFERENCES public.shipments(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.delivery_rate_cards ADD CONSTRAINT fk_delivery_rate_cards_delivery_service_id_same_shop FOREIGN KEY (shop_id,delivery_service_id) REFERENCES public.delivery_services(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.delivery_rate_cards ADD CONSTRAINT fk_delivery_rate_cards_delivery_zone_id_same_shop FOREIGN KEY (shop_id,delivery_zone_id) REFERENCES public.delivery_zones(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.delivery_services ADD CONSTRAINT fk_delivery_services_carrier_id_same_shop FOREIGN KEY (shop_id,carrier_id) REFERENCES public.delivery_carriers(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.filter_definitions ADD CONSTRAINT fk_filter_definitions_category_id_same_shop FOREIGN KEY (shop_id,category_id) REFERENCES public.categories(shop_id,id) ON DELETE SET NULL (category_id);
ALTER TABLE public.installment_applications ADD CONSTRAINT fk_installment_applications_finance_provider_id_same_shop FOREIGN KEY (shop_id,finance_provider_id) REFERENCES public.finance_providers(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.installment_applications ADD CONSTRAINT fk_installment_applications_installment_program_id_same_shop FOREIGN KEY (shop_id,installment_program_id) REFERENCES public.installment_programs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.installment_applications ADD CONSTRAINT fk_installment_applications_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.installment_contracts ADD CONSTRAINT fk_installment_contracts_application_id_same_shop FOREIGN KEY (shop_id,application_id) REFERENCES public.installment_applications(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.installment_documents ADD CONSTRAINT fk_installment_documents_application_id_same_shop FOREIGN KEY (shop_id,application_id) REFERENCES public.installment_applications(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.installment_programs ADD CONSTRAINT fk_installment_programs_finance_provider_id_same_shop FOREIGN KEY (shop_id,finance_provider_id) REFERENCES public.finance_providers(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.installment_schedule ADD CONSTRAINT fk_installment_schedule_contract_id_same_shop FOREIGN KEY (shop_id,contract_id) REFERENCES public.installment_contracts(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.inventory_locations ADD CONSTRAINT fk_inventory_locations_store_location_id_same_shop FOREIGN KEY (shop_id,store_location_id) REFERENCES public.store_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.inventory_movements ADD CONSTRAINT fk_inventory_movements_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.inventory_movements ADD CONSTRAINT fk_inventory_movements_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.leads ADD CONSTRAINT fk_leads_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.notification_attempts ADD CONSTRAINT fk_notification_attempts_notification_id_same_shop FOREIGN KEY (shop_id,notification_id) REFERENCES public.notification_outbox(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.order_items ADD CONSTRAINT fk_order_items_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE CASCADE;
ALTER TABLE public.order_items ADD CONSTRAINT fk_order_items_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.order_status_events ADD CONSTRAINT fk_order_status_events_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.orders ADD CONSTRAINT fk_orders_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.part_stock_balances ADD CONSTRAINT fk_part_stock_balances_inventory_location_id_same_shop FOREIGN KEY (shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.part_stock_balances ADD CONSTRAINT fk_part_stock_balances_service_part_id_same_shop FOREIGN KEY (shop_id,service_part_id) REFERENCES public.service_parts(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.part_stock_movements ADD CONSTRAINT fk_part_stock_movements_inventory_location_id_same_shop FOREIGN KEY (shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.part_stock_movements ADD CONSTRAINT fk_part_stock_movements_service_part_id_same_shop FOREIGN KEY (shop_id,service_part_id) REFERENCES public.service_parts(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT fk_payment_transactions_installment_schedule_id_same_shop FOREIGN KEY (shop_id,installment_schedule_id) REFERENCES public.installment_schedule(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT fk_payment_transactions_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT fk_payment_transactions_refund_id_same_shop FOREIGN KEY (shop_id,refund_id) REFERENCES public.refunds(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT fk_payment_transactions_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.payment_transactions ADD CONSTRAINT fk_payment_transactions_shipment_id_same_shop FOREIGN KEY (shop_id,shipment_id) REFERENCES public.shipments(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.product_images ADD CONSTRAINT fk_product_images_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE CASCADE;
ALTER TABLE public.product_stock_balances ADD CONSTRAINT fk_product_stock_balances_inventory_location_id_same_shop FOREIGN KEY (shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.product_stock_balances ADD CONSTRAINT fk_product_stock_balances_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.product_stock_movements ADD CONSTRAINT fk_product_stock_movements_inventory_location_id_same_shop FOREIGN KEY (shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.product_stock_movements ADD CONSTRAINT fk_product_stock_movements_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.products ADD CONSTRAINT fk_products_category_id_same_shop FOREIGN KEY (shop_id,category_id) REFERENCES public.categories(shop_id,id) ON DELETE SET NULL (category_id);
ALTER TABLE public.promotion_categories ADD CONSTRAINT fk_promotion_categories_category_id_same_shop FOREIGN KEY (shop_id,category_id) REFERENCES public.categories(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.promotion_categories ADD CONSTRAINT fk_promotion_categories_promotion_id_same_shop FOREIGN KEY (shop_id,promotion_id) REFERENCES public.promotions(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.promotion_products ADD CONSTRAINT fk_promotion_products_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.promotion_products ADD CONSTRAINT fk_promotion_products_promotion_id_same_shop FOREIGN KEY (shop_id,promotion_id) REFERENCES public.promotions(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.refunds ADD CONSTRAINT fk_refunds_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.refunds ADD CONSTRAINT fk_refunds_return_case_id_same_shop FOREIGN KEY (shop_id,return_case_id) REFERENCES public.return_cases(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_diagnostics ADD CONSTRAINT fk_repair_diagnostics_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_job_parts ADD CONSTRAINT fk_repair_job_parts_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_job_parts ADD CONSTRAINT fk_repair_job_parts_service_part_id_same_shop FOREIGN KEY (shop_id,service_part_id) REFERENCES public.service_parts(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_jobs ADD CONSTRAINT fk_repair_jobs_customer_profile_id_same_shop FOREIGN KEY (shop_id,customer_profile_id) REFERENCES public.customer_profiles(shop_id,id) ON DELETE SET NULL (customer_profile_id);
ALTER TABLE public.repair_jobs ADD CONSTRAINT fk_repair_jobs_maintenance_request_id_same_shop FOREIGN KEY (shop_id,maintenance_request_id) REFERENCES public.maintenance_requests(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_jobs ADD CONSTRAINT fk_repair_jobs_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_quote_lines ADD CONSTRAINT fk_repair_quote_lines_repair_quote_id_same_shop FOREIGN KEY (shop_id,repair_quote_id) REFERENCES public.repair_quotes(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_quote_lines ADD CONSTRAINT fk_repair_quote_lines_service_part_id_same_shop FOREIGN KEY (shop_id,service_part_id) REFERENCES public.service_parts(shop_id,id) ON DELETE SET NULL (service_part_id);
ALTER TABLE public.repair_quotes ADD CONSTRAINT fk_repair_quotes_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_status_events ADD CONSTRAINT fk_repair_status_events_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.repair_work_logs ADD CONSTRAINT fk_repair_work_logs_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.reservations ADD CONSTRAINT fk_reservations_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.return_cases ADD CONSTRAINT fk_return_cases_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.return_events ADD CONSTRAINT fk_return_events_return_case_id_same_shop FOREIGN KEY (shop_id,return_case_id) REFERENCES public.return_cases(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.return_items ADD CONSTRAINT fk_return_items_order_item_id_same_shop FOREIGN KEY (shop_id,order_item_id) REFERENCES public.order_items(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.return_items ADD CONSTRAINT fk_return_items_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.return_items ADD CONSTRAINT fk_return_items_return_case_id_same_shop FOREIGN KEY (shop_id,return_case_id) REFERENCES public.return_cases(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipment_events ADD CONSTRAINT fk_shipment_events_shipment_id_same_shop FOREIGN KEY (shop_id,shipment_id) REFERENCES public.shipments(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipment_items ADD CONSTRAINT fk_shipment_items_order_item_id_same_shop FOREIGN KEY (shop_id,order_item_id) REFERENCES public.order_items(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipment_items ADD CONSTRAINT fk_shipment_items_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.shipment_items ADD CONSTRAINT fk_shipment_items_shipment_id_same_shop FOREIGN KEY (shop_id,shipment_id) REFERENCES public.shipments(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipments ADD CONSTRAINT fk_shipments_delivery_service_id_same_shop FOREIGN KEY (shop_id,delivery_service_id) REFERENCES public.delivery_services(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipments ADD CONSTRAINT fk_shipments_delivery_zone_id_same_shop FOREIGN KEY (shop_id,delivery_zone_id) REFERENCES public.delivery_zones(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipments ADD CONSTRAINT fk_shipments_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.shipments ADD CONSTRAINT fk_shipments_origin_location_id_same_shop FOREIGN KEY (shop_id,origin_location_id) REFERENCES public.store_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.stock_reservations ADD CONSTRAINT fk_stock_reservations_inventory_location_id_same_shop FOREIGN KEY (shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.stock_reservations ADD CONSTRAINT fk_stock_reservations_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.stock_reservations ADD CONSTRAINT fk_stock_reservations_order_item_id_same_shop FOREIGN KEY (shop_id,order_item_id) REFERENCES public.order_items(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.stock_reservations ADD CONSTRAINT fk_stock_reservations_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.support_conversations ADD CONSTRAINT fk_support_conversations_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE SET NULL (order_id);
ALTER TABLE public.support_handoffs ADD CONSTRAINT fk_support_handoffs_conversation_id_same_shop FOREIGN KEY (shop_id,conversation_id) REFERENCES public.support_conversations(shop_id,id) ON DELETE CASCADE;
ALTER TABLE public.support_messages ADD CONSTRAINT fk_support_messages_conversation_id_same_shop FOREIGN KEY (shop_id,conversation_id) REFERENCES public.support_conversations(shop_id,id) ON DELETE CASCADE;
ALTER TABLE public.support_proposals ADD CONSTRAINT fk_support_proposals_conversation_id_same_shop FOREIGN KEY (shop_id,conversation_id) REFERENCES public.support_conversations(shop_id,id) ON DELETE SET NULL (conversation_id);
ALTER TABLE public.trade_in_assessments ADD CONSTRAINT fk_trade_in_assessments_trade_request_id_same_shop FOREIGN KEY (shop_id,trade_request_id) REFERENCES public.trade_requests(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.trade_in_credits ADD CONSTRAINT fk_trade_in_credits_order_id_same_shop FOREIGN KEY (shop_id,order_id) REFERENCES public.orders(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.trade_in_credits ADD CONSTRAINT fk_trade_in_credits_trade_in_quote_id_same_shop FOREIGN KEY (shop_id,trade_in_quote_id) REFERENCES public.trade_in_quotes(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.trade_in_events ADD CONSTRAINT fk_trade_in_events_trade_request_id_same_shop FOREIGN KEY (shop_id,trade_request_id) REFERENCES public.trade_requests(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.trade_in_quotes ADD CONSTRAINT fk_trade_in_quotes_assessment_id_same_shop FOREIGN KEY (shop_id,assessment_id) REFERENCES public.trade_in_assessments(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.warranties ADD CONSTRAINT fk_warranties_order_item_id_same_shop FOREIGN KEY (shop_id,order_item_id) REFERENCES public.order_items(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.warranties ADD CONSTRAINT fk_warranties_product_id_same_shop FOREIGN KEY (shop_id,product_id) REFERENCES public.products(shop_id,id) ON DELETE SET NULL (product_id);
ALTER TABLE public.warranties ADD CONSTRAINT fk_warranties_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.warranties ADD CONSTRAINT fk_warranties_warranty_policy_id_same_shop FOREIGN KEY (shop_id,warranty_policy_id) REFERENCES public.warranty_policies(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.warranty_claims ADD CONSTRAINT fk_warranty_claims_repair_job_id_same_shop FOREIGN KEY (shop_id,repair_job_id) REFERENCES public.repair_jobs(shop_id,id) ON DELETE RESTRICT;
ALTER TABLE public.warranty_claims ADD CONSTRAINT fk_warranty_claims_warranty_id_same_shop FOREIGN KEY (shop_id,warranty_id) REFERENCES public.warranties(shop_id,id) ON DELETE RESTRICT;



COMMENT ON COLUMN public.delivery_carriers.configuration IS 'Non-secret configuration only. Store API credentials in the deployment secret manager, never in this JSON.';
COMMENT ON COLUMN public.installment_documents.storage_object_key IS 'Private object-storage key only, document bytes must stay in private encrypted storage.';
COMMENT ON COLUMN public.repair_jobs.device_serial_ciphertext IS 'Application-encrypted device identifier, never store raw IMEI or serial values here.';
COMMENT ON COLUMN public.trade_in_assessments.serial_number_hash IS 'Store a keyed HMAC digest, not a raw or unsalted device identifier.';
COMMENT ON COLUMN public.payment_transactions.proof_object_key IS 'Private object-storage key only, never store a public receipt URL or file bytes.';


-- Tenant-owned settings are separate from the legacy platform settings table.
CREATE TABLE public.shop_settings (
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 setting_key TEXT NOT NULL CHECK (char_length(setting_key) BETWEEN 1 AND 120),
 value JSONB NOT NULL DEFAULT '{}'::jsonb,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY (shop_id,setting_key)
);
CREATE INDEX idx_shop_settings_updated ON public.shop_settings(shop_id,updated_at DESC);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.shop_settings TO boox_app;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS app_access ON public.shop_settings;
CREATE POLICY app_access ON public.shop_settings FOR ALL TO boox_app
 USING (shop_id = NULLIF(current_setting('app.shop_id',true),'')::uuid)
 WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id',true),'')::uuid);
CREATE TRIGGER trg_shop_settings_updated_at BEFORE UPDATE ON public.shop_settings
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Tenant bootstrap records are visible only after the server establishes the
-- authenticated shop context. A shop cannot enumerate other shop identities.
DROP POLICY IF EXISTS app_access ON public.shops;
CREATE POLICY app_access ON public.shops FOR ALL TO boox_app
 USING (id = NULLIF(current_setting('app.shop_id',true),'')::uuid)
 WITH CHECK (id = NULLIF(current_setting('app.shop_id',true),'')::uuid);

-- smart_invoice_data is keyed by the owning shop ID.
DROP POLICY IF EXISTS app_access ON public.smart_invoice_data;
CREATE POLICY app_access ON public.smart_invoice_data FOR ALL TO boox_app
 USING (id = NULLIF(current_setting('app.shop_id',true),'')::uuid)
 WITH CHECK (id = NULLIF(current_setting('app.shop_id',true),'')::uuid);

-- Keep legacy site_settings available only to the original Boox Store while
-- old routes are migrated to shop_settings. Other shops cannot read/write it.
DROP POLICY IF EXISTS app_access ON public.site_settings;
CREATE POLICY legacy_boox_store_settings ON public.site_settings FOR ALL TO boox_app
 USING (NULLIF(current_setting('app.shop_id',true),'')::uuid = '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid)
 WITH CHECK (NULLIF(current_setting('app.shop_id',true),'')::uuid = '26dce327-d386-4396-8f66-7e24fd2f01fd'::uuid);

ALTER TABLE public.admin_users ALTER COLUMN shop_id SET NOT NULL;
