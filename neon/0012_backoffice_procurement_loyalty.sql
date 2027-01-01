-- BOOX STORE v2 — purchasing, finance events and retention extension.
-- Depends on 0008, 0009, v2/0010 and 0011.
-- No supplier, bank, carrier, price, reward or financing data is seeded.
-- All new rows require an explicit server-resolved shop_id; tenant policies fail closed.

CREATE TABLE public.suppliers (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_code TEXT NOT NULL,
 legal_name TEXT NOT NULL,
 display_name TEXT,
 tax_registration_number TEXT,
 contact_name TEXT,
 email TEXT,
 phone TEXT,
 country_code CHAR(2) NOT NULL DEFAULT 'EG',
 address JSONB NOT NULL DEFAULT '{}'::jsonb,
 payment_terms_days SMALLINT NOT NULL DEFAULT 0 CHECK (payment_terms_days >= 0),
 credit_limit_cents BIGINT CHECK (credit_limit_cents IS NULL OR credit_limit_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','blocked')),
 notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT suppliers_code_unique UNIQUE(shop_id,supplier_code)
);

CREATE TABLE public.supplier_products (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 supplier_sku TEXT,
 supplier_product_name TEXT,
 last_cost_cents BIGINT CHECK (last_cost_cents IS NULL OR last_cost_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 lead_time_days SMALLINT CHECK (lead_time_days IS NULL OR lead_time_days >= 0),
 minimum_order_quantity INTEGER NOT NULL DEFAULT 1 CHECK (minimum_order_quantity > 0),
 is_preferred BOOLEAN NOT NULL DEFAULT false,
 is_active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT supplier_products_supplier_product_unique UNIQUE(supplier_id,product_id)
);
CREATE INDEX idx_supplier_products_shop_supplier ON public.supplier_products(shop_id,supplier_id,is_active);
CREATE INDEX idx_supplier_products_product ON public.supplier_products(shop_id,product_id);

CREATE TABLE public.purchase_orders (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
 purchase_order_number TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','partially_received','received','cancelled','closed')),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 subtotal_cents BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
 discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
 tax_cents BIGINT NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
 shipping_cents BIGINT NOT NULL DEFAULT 0 CHECK (shipping_cents >= 0),
 total_cents BIGINT NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
 expected_at TIMESTAMPTZ,
 submitted_at TIMESTAMPTZ,
 approved_at TIMESTAMPTZ,
 received_at TIMESTAMPTZ,
 supplier_reference TEXT,
 notes TEXT,
 idempotency_key UUID,
 created_by TEXT,
 approved_by TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT purchase_orders_number_unique UNIQUE(shop_id,purchase_order_number),
 CONSTRAINT purchase_orders_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_purchase_orders_shop_status ON public.purchase_orders(shop_id,status,created_at DESC);
CREATE INDEX idx_purchase_orders_supplier ON public.purchase_orders(shop_id,supplier_id,created_at DESC);

CREATE TABLE public.purchase_order_lines (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 supplier_product_id UUID REFERENCES public.supplier_products(id) ON DELETE SET NULL,
 line_number SMALLINT NOT NULL CHECK (line_number > 0),
 product_name_snapshot TEXT NOT NULL,
 supplier_sku_snapshot TEXT,
 quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0),
 quantity_received INTEGER NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
 unit_cost_cents BIGINT NOT NULL CHECK (unit_cost_cents >= 0),
 line_total_cents BIGINT NOT NULL CHECK (line_total_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT purchase_order_lines_number_unique UNIQUE(purchase_order_id,line_number),
 CONSTRAINT purchase_order_lines_received_check CHECK (quantity_received <= quantity_ordered)
);
CREATE INDEX idx_purchase_order_lines_product ON public.purchase_order_lines(shop_id,product_id);

CREATE TABLE public.goods_receipts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 receipt_number TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','inspecting','accepted','partially_accepted','rejected','posted','cancelled')),
 received_at TIMESTAMPTZ,
 received_by TEXT,
 supplier_delivery_note TEXT,
 notes TEXT,
 idempotency_key UUID,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT goods_receipts_number_unique UNIQUE(shop_id,receipt_number),
 CONSTRAINT goods_receipts_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_goods_receipts_po ON public.goods_receipts(shop_id,purchase_order_id,created_at DESC);

CREATE TABLE public.goods_receipt_lines (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 goods_receipt_id UUID NOT NULL REFERENCES public.goods_receipts(id) ON DELETE RESTRICT,
 purchase_order_line_id UUID NOT NULL REFERENCES public.purchase_order_lines(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 quantity_received INTEGER NOT NULL CHECK (quantity_received > 0),
 quantity_accepted INTEGER NOT NULL DEFAULT 0 CHECK (quantity_accepted >= 0),
 quantity_rejected INTEGER NOT NULL DEFAULT 0 CHECK (quantity_rejected >= 0),
 rejection_reason TEXT,
 unit_cost_cents BIGINT NOT NULL CHECK (unit_cost_cents >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT goods_receipt_line_quantities_check CHECK (quantity_accepted + quantity_rejected <= quantity_received)
);
CREATE INDEX idx_goods_receipt_lines_product ON public.goods_receipt_lines(shop_id,product_id);

CREATE TABLE public.supplier_invoices (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
 purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE RESTRICT,
 invoice_number TEXT NOT NULL,
 supplier_invoice_number TEXT,
 status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','under_review','approved','partially_paid','paid','disputed','void')),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 subtotal_cents BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
 tax_cents BIGINT NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
 total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
 amount_paid_cents BIGINT NOT NULL DEFAULT 0 CHECK (amount_paid_cents >= 0),
 issued_at DATE,
 due_at DATE,
 approved_at TIMESTAMPTZ,
 notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT supplier_invoices_number_unique UNIQUE(shop_id,invoice_number),
 CONSTRAINT supplier_invoices_paid_check CHECK (amount_paid_cents <= total_cents)
);
CREATE INDEX idx_supplier_invoices_status_due ON public.supplier_invoices(shop_id,status,due_at);
CREATE INDEX idx_supplier_invoices_supplier ON public.supplier_invoices(shop_id,supplier_id,issued_at DESC);

CREATE TABLE public.supplier_invoice_lines (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_invoice_id UUID NOT NULL REFERENCES public.supplier_invoices(id) ON DELETE RESTRICT,
 purchase_order_line_id UUID REFERENCES public.purchase_order_lines(id) ON DELETE RESTRICT,
 product_id UUID REFERENCES public.products(id) ON DELETE RESTRICT,
 description TEXT NOT NULL,
 quantity NUMERIC(12,3) NOT NULL DEFAULT 1 CHECK (quantity > 0),
 unit_cost_cents BIGINT NOT NULL CHECK (unit_cost_cents >= 0),
 line_total_cents BIGINT NOT NULL CHECK (line_total_cents >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_supplier_invoice_lines_invoice ON public.supplier_invoice_lines(shop_id,supplier_invoice_id);

CREATE TABLE public.supplier_payments (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_invoice_id UUID NOT NULL REFERENCES public.supplier_invoices(id) ON DELETE RESTRICT,
 payment_number TEXT NOT NULL,
 amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 payment_method TEXT NOT NULL CHECK (payment_method IN ('cash','bank_transfer','instapay','vodafone_cash','card','other')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','paid','failed','reversed','cancelled')),
 payment_reference TEXT,
 paid_at TIMESTAMPTZ,
 approved_by TEXT,
 notes TEXT,
 idempotency_key UUID NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT supplier_payments_number_unique UNIQUE(shop_id,payment_number),
 CONSTRAINT supplier_payments_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_supplier_payments_invoice ON public.supplier_payments(shop_id,supplier_invoice_id,status);

CREATE TABLE public.supplier_payment_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 supplier_payment_id UUID NOT NULL REFERENCES public.supplier_payments(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('admin','finance','system')),
 actor_id TEXT,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_supplier_payment_events_timeline ON public.supplier_payment_events(supplier_payment_id,created_at DESC);

CREATE TABLE public.stock_transfers (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 transfer_number TEXT NOT NULL,
 from_inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 to_inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','in_transit','partially_received','received','cancelled')),
 requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 dispatched_at TIMESTAMPTZ,
 received_at TIMESTAMPTZ,
 requested_by TEXT,
 approved_by TEXT,
 idempotency_key UUID,
 notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT stock_transfers_number_unique UNIQUE(shop_id,transfer_number),
 CONSTRAINT stock_transfers_idempotency_unique UNIQUE(shop_id,idempotency_key),
 CONSTRAINT stock_transfers_different_locations CHECK (from_inventory_location_id <> to_inventory_location_id)
);
CREATE INDEX idx_stock_transfers_status ON public.stock_transfers(shop_id,status,created_at DESC);

CREATE TABLE public.stock_transfer_lines (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 stock_transfer_id UUID NOT NULL REFERENCES public.stock_transfers(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 quantity_requested INTEGER NOT NULL CHECK (quantity_requested > 0),
 quantity_dispatched INTEGER NOT NULL DEFAULT 0 CHECK (quantity_dispatched >= 0),
 quantity_received INTEGER NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT stock_transfer_line_quantities_check CHECK (quantity_received <= quantity_dispatched AND quantity_dispatched <= quantity_requested)
);
CREATE INDEX idx_stock_transfer_lines_product ON public.stock_transfer_lines(shop_id,product_id);

CREATE TABLE public.stock_counts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 inventory_location_id UUID NOT NULL REFERENCES public.inventory_locations(id) ON DELETE RESTRICT,
 count_number TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_progress','counted','reviewed','posted','cancelled')),
 count_started_at TIMESTAMPTZ,
 counted_at TIMESTAMPTZ,
 posted_at TIMESTAMPTZ,
 counted_by TEXT,
 reviewed_by TEXT,
 notes TEXT,
 idempotency_key UUID,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT stock_counts_number_unique UNIQUE(shop_id,count_number),
 CONSTRAINT stock_counts_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_stock_counts_location_status ON public.stock_counts(shop_id,inventory_location_id,status);

CREATE TABLE public.stock_count_lines (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 stock_count_id UUID NOT NULL REFERENCES public.stock_counts(id) ON DELETE RESTRICT,
 product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
 expected_quantity INTEGER NOT NULL CHECK (expected_quantity >= 0),
 counted_quantity INTEGER CHECK (counted_quantity IS NULL OR counted_quantity >= 0),
 variance_quantity INTEGER GENERATED ALWAYS AS (COALESCE(counted_quantity,expected_quantity) - expected_quantity) STORED,
 counted_by TEXT,
 counted_at TIMESTAMPTZ,
 notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT stock_count_line_product_unique UNIQUE(stock_count_id,product_id)
);
CREATE INDEX idx_stock_count_lines_product ON public.stock_count_lines(shop_id,product_id);

CREATE TABLE public.payment_transaction_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 payment_transaction_id UUID NOT NULL REFERENCES public.payment_transactions(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 event_type TEXT NOT NULL,
 provider_event_id TEXT,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','finance','provider','system')),
 actor_id TEXT,
 payload JSONB NOT NULL DEFAULT '{}'::jsonb,
 occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_payment_transaction_events_provider_unique ON public.payment_transaction_events(shop_id,payment_transaction_id,provider_event_id) WHERE provider_event_id IS NOT NULL;
CREATE INDEX idx_payment_transaction_events_timeline ON public.payment_transaction_events(payment_transaction_id,occurred_at DESC);

CREATE TABLE public.refund_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 refund_id UUID NOT NULL REFERENCES public.refunds(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('admin','finance','provider','system')),
 actor_id TEXT,
 external_reference TEXT,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refund_events_timeline ON public.refund_events(refund_id,created_at DESC);

CREATE TABLE public.cod_settlement_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 cod_settlement_id UUID NOT NULL REFERENCES public.cod_settlements(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('admin','finance','carrier','system')),
 actor_id TEXT,
 remittance_reference TEXT,
 amount_cents BIGINT CHECK (amount_cents IS NULL OR amount_cents >= 0),
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cod_settlement_events_timeline ON public.cod_settlement_events(cod_settlement_id,created_at DESC);

CREATE TABLE public.installment_application_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 application_id UUID NOT NULL REFERENCES public.installment_applications(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','finance_provider','system')),
 actor_id TEXT,
 provider_reference TEXT,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_installment_application_events_timeline ON public.installment_application_events(application_id,created_at DESC);

CREATE TABLE public.installment_contract_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 contract_id UUID NOT NULL REFERENCES public.installment_contracts(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','finance_provider','system')),
 actor_id TEXT,
 provider_reference TEXT,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_installment_contract_events_timeline ON public.installment_contract_events(contract_id,created_at DESC);

CREATE TABLE public.warranty_claim_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 warranty_claim_id UUID NOT NULL REFERENCES public.warranty_claims(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','technician','admin','system')),
 actor_id TEXT,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_warranty_claim_events_timeline ON public.warranty_claim_events(warranty_claim_id,created_at DESC);

CREATE TABLE public.coupon_redemption_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 coupon_redemption_id UUID NOT NULL REFERENCES public.coupon_redemptions(id) ON DELETE RESTRICT,
 from_status TEXT,
 to_status TEXT NOT NULL,
 actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('customer','admin','system')),
 actor_id TEXT,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_coupon_redemption_events_timeline ON public.coupon_redemption_events(coupon_redemption_id,created_at DESC);

CREATE TABLE public.carrier_webhook_inbox (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 carrier_id UUID NOT NULL REFERENCES public.delivery_carriers(id) ON DELETE RESTRICT,
 provider_event_id TEXT NOT NULL,
 event_type TEXT NOT NULL,
 signature_verified BOOLEAN NOT NULL DEFAULT false,
 processing_status TEXT NOT NULL DEFAULT 'received' CHECK (processing_status IN ('received','verified','processing','processed','rejected','failed')),
 payload JSONB NOT NULL,
 received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 processed_at TIMESTAMPTZ,
 error_code TEXT,
 CONSTRAINT carrier_webhook_provider_event_unique UNIQUE(shop_id,carrier_id,provider_event_id)
);
CREATE INDEX idx_carrier_webhook_inbox_due ON public.carrier_webhook_inbox(shop_id,processing_status,received_at);

CREATE TABLE public.loyalty_programs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 program_code TEXT NOT NULL,
 name TEXT NOT NULL,
 points_per_currency_unit NUMERIC(12,4) NOT NULL DEFAULT 0 CHECK (points_per_currency_unit >= 0),
 redemption_value_cents BIGINT NOT NULL DEFAULT 0 CHECK (redemption_value_cents >= 0),
 minimum_redemption_points INTEGER NOT NULL DEFAULT 0 CHECK (minimum_redemption_points >= 0),
 points_expire_after_days INTEGER CHECK (points_expire_after_days IS NULL OR points_expire_after_days > 0),
 is_active BOOLEAN NOT NULL DEFAULT false,
 starts_at TIMESTAMPTZ,
 ends_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT loyalty_program_code_unique UNIQUE(shop_id,program_code),
 CONSTRAINT loyalty_program_window_check CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE public.loyalty_accounts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 customer_profile_id UUID REFERENCES public.customer_profiles(id) ON DELETE RESTRICT,
 customer_name TEXT,
 customer_phone TEXT NOT NULL,
 points_balance BIGINT NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
 joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_loyalty_accounts_profile_unique ON public.loyalty_accounts(shop_id,customer_profile_id) WHERE customer_profile_id IS NOT NULL;
CREATE UNIQUE INDEX idx_loyalty_accounts_phone_unique ON public.loyalty_accounts(shop_id,customer_phone);

CREATE TABLE public.loyalty_ledger (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 loyalty_account_id UUID NOT NULL REFERENCES public.loyalty_accounts(id) ON DELETE RESTRICT,
 entry_type TEXT NOT NULL CHECK (entry_type IN ('earn','redeem','expire','adjustment','reversal')),
 points_delta BIGINT NOT NULL CHECK (points_delta <> 0),
 points_before BIGINT NOT NULL CHECK (points_before >= 0),
 points_after BIGINT NOT NULL CHECK (points_after >= 0),
 order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
 source_reference TEXT,
 idempotency_key UUID NOT NULL,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT loyalty_ledger_balance_check CHECK (points_after - points_before = points_delta),
 CONSTRAINT loyalty_ledger_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_loyalty_ledger_account ON public.loyalty_ledger(shop_id,loyalty_account_id,created_at DESC);

CREATE TABLE public.store_credit_accounts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 customer_profile_id UUID REFERENCES public.customer_profiles(id) ON DELETE RESTRICT,
 customer_phone TEXT NOT NULL,
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_store_credit_accounts_profile_unique ON public.store_credit_accounts(shop_id,customer_profile_id) WHERE customer_profile_id IS NOT NULL;
CREATE UNIQUE INDEX idx_store_credit_accounts_phone_unique ON public.store_credit_accounts(shop_id,customer_phone);

CREATE TABLE public.store_credit_ledger (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 store_credit_account_id UUID NOT NULL REFERENCES public.store_credit_accounts(id) ON DELETE RESTRICT,
 entry_type TEXT NOT NULL CHECK (entry_type IN ('issue','redeem','refund','trade_in','adjustment','reversal','expiry')),
 amount_delta_cents BIGINT NOT NULL CHECK (amount_delta_cents <> 0),
 balance_before_cents BIGINT NOT NULL CHECK (balance_before_cents >= 0),
 balance_after_cents BIGINT NOT NULL CHECK (balance_after_cents >= 0),
 order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
 refund_id UUID REFERENCES public.refunds(id) ON DELETE RESTRICT,
 source_reference TEXT,
 idempotency_key UUID NOT NULL,
 note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT store_credit_ledger_balance_check CHECK (balance_after_cents - balance_before_cents = amount_delta_cents),
 CONSTRAINT store_credit_ledger_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_store_credit_ledger_account ON public.store_credit_ledger(shop_id,store_credit_account_id,created_at DESC);

CREATE TABLE public.gift_cards (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 code_hash TEXT NOT NULL,
 code_last4 CHAR(4) NOT NULL,
 initial_value_cents BIGINT NOT NULL CHECK (initial_value_cents > 0),
 balance_cents BIGINT NOT NULL CHECK (balance_cents >= 0),
 currency_code CHAR(3) NOT NULL DEFAULT 'EGP',
 status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','redeemed','expired','suspended','cancelled')),
 recipient_email TEXT,
 recipient_phone TEXT,
 issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 expires_at TIMESTAMPTZ,
 created_by TEXT,
 CONSTRAINT gift_cards_code_hash_unique UNIQUE(shop_id,code_hash),
 CONSTRAINT gift_cards_balance_check CHECK (balance_cents <= initial_value_cents)
);

CREATE TABLE public.gift_card_transactions (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 gift_card_id UUID NOT NULL REFERENCES public.gift_cards(id) ON DELETE RESTRICT,
 transaction_type TEXT NOT NULL CHECK (transaction_type IN ('issue','redeem','refund','adjustment','reversal','expiry')),
 amount_delta_cents BIGINT NOT NULL CHECK (amount_delta_cents <> 0),
 balance_before_cents BIGINT NOT NULL CHECK (balance_before_cents >= 0),
 balance_after_cents BIGINT NOT NULL CHECK (balance_after_cents >= 0),
 order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
 idempotency_key UUID NOT NULL,
 reference TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT gift_card_transaction_balance_check CHECK (balance_after_cents - balance_before_cents = amount_delta_cents),
 CONSTRAINT gift_card_transaction_idempotency_unique UNIQUE(shop_id,idempotency_key)
);
CREATE INDEX idx_gift_card_transactions_card ON public.gift_card_transactions(shop_id,gift_card_id,created_at DESC);

CREATE TABLE public.customer_notification_preferences (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 customer_profile_id UUID REFERENCES public.customer_profiles(id) ON DELETE RESTRICT,
 recipient TEXT NOT NULL,
 channel TEXT NOT NULL CHECK (channel IN ('email','sms','whatsapp','push')),
 purpose TEXT NOT NULL CHECK (purpose IN ('transactional','marketing','service_updates')),
 is_enabled BOOLEAN NOT NULL DEFAULT true,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT customer_notification_preference_unique UNIQUE(shop_id,recipient,channel,purpose)
);
CREATE INDEX idx_customer_notification_preferences_profile ON public.customer_notification_preferences(shop_id,customer_profile_id);

CREATE TABLE public.customer_consents (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 customer_profile_id UUID REFERENCES public.customer_profiles(id) ON DELETE RESTRICT,
 recipient TEXT NOT NULL,
 consent_type TEXT NOT NULL CHECK (consent_type IN ('marketing_email','marketing_sms','marketing_whatsapp','data_processing','installment_data_sharing','warranty_terms','repair_data_access')),
 consent_status TEXT NOT NULL CHECK (consent_status IN ('granted','withdrawn','expired')),
 source TEXT NOT NULL CHECK (source IN ('checkout','account','admin','support','offline_form')),
 evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
 occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 recorded_by TEXT
);
CREATE INDEX idx_customer_consents_recipient ON public.customer_consents(shop_id,recipient,consent_type,occurred_at DESC);

CREATE TABLE public.shipment_packages (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
 package_number SMALLINT NOT NULL CHECK (package_number > 0),
 tracking_number TEXT,
 weight_grams INTEGER CHECK (weight_grams IS NULL OR weight_grams > 0),
 length_mm INTEGER CHECK (length_mm IS NULL OR length_mm > 0),
 width_mm INTEGER CHECK (width_mm IS NULL OR width_mm > 0),
 height_mm INTEGER CHECK (height_mm IS NULL OR height_mm > 0),
 label_object_key TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT shipment_package_number_unique UNIQUE(shipment_id,package_number)
);
CREATE INDEX idx_shipment_packages_shipment ON public.shipment_packages(shop_id,shipment_id);

ALTER TABLE public.shipment_items ADD COLUMN shipment_package_id UUID;
ALTER TABLE public.shipment_items ADD CONSTRAINT shipment_items_package_fkey
 FOREIGN KEY (shipment_package_id) REFERENCES public.shipment_packages(id) ON DELETE SET NULL;
CREATE INDEX idx_shipment_items_package ON public.shipment_items(shop_id,shipment_package_id) WHERE shipment_package_id IS NOT NULL;

-- All extension entities are explicitly tenant scoped and fail closed.
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE
 public.suppliers,public.supplier_products,public.purchase_orders,public.purchase_order_lines,
 public.goods_receipts,public.goods_receipt_lines,public.supplier_invoices,public.supplier_invoice_lines,
 public.supplier_payments,public.stock_transfers,public.stock_transfer_lines,public.stock_counts,
 public.stock_count_lines,public.payment_transaction_events,public.refund_events,public.cod_settlement_events,
 public.installment_application_events,public.installment_contract_events,public.warranty_claim_events,
 public.coupon_redemption_events,public.carrier_webhook_inbox,public.loyalty_programs,public.loyalty_accounts,
 public.store_credit_accounts,public.gift_cards,public.customer_notification_preferences,
 public.shipment_packages TO boox_app;

GRANT SELECT,INSERT ON TABLE
 public.supplier_payment_events,public.loyalty_ledger,public.store_credit_ledger,
 public.gift_card_transactions,public.customer_consents TO boox_app;

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.suppliers FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.supplier_products FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.purchase_orders FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.purchase_order_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.purchase_order_lines FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.goods_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.goods_receipts FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.goods_receipt_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.goods_receipt_lines FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.supplier_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.supplier_invoices FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.supplier_invoice_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.supplier_invoice_lines FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.supplier_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.supplier_payments FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.supplier_payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.supplier_payment_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.stock_transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.stock_transfers FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.stock_transfer_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.stock_transfer_lines FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.stock_counts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.stock_counts FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.stock_count_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.stock_count_lines FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.payment_transaction_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.payment_transaction_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.refund_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.refund_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.cod_settlement_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.cod_settlement_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.installment_application_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_application_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.installment_contract_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_contract_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.warranty_claim_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.warranty_claim_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.coupon_redemption_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.coupon_redemption_events FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.carrier_webhook_inbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.carrier_webhook_inbox FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.loyalty_programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.loyalty_programs FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.loyalty_accounts FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.loyalty_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.loyalty_ledger FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.store_credit_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.store_credit_accounts FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.store_credit_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.store_credit_ledger FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.gift_cards FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.gift_card_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.gift_card_transactions FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.customer_notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.customer_notification_preferences FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.customer_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.customer_consents FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);
ALTER TABLE public.shipment_packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.shipment_packages FOR ALL TO boox_app USING (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid) WITH CHECK (shop_id=NULLIF(current_setting('app.shop_id',true),'')::uuid);

-- Index every FK for joins, deletes and bounded history queries.
CREATE INDEX idx_carrier_webhook_inbox_carrier_id_fk ON public.carrier_webhook_inbox(carrier_id,shop_id);
CREATE INDEX idx_customer_consents_customer_profile_id_fk ON public.customer_consents(customer_profile_id,shop_id);
CREATE INDEX idx_customer_notification_preferences_customer_profile_id_fk ON public.customer_notification_preferences(customer_profile_id,shop_id);
CREATE INDEX idx_gift_card_transactions_gift_card_id_fk ON public.gift_card_transactions(gift_card_id,shop_id);
CREATE INDEX idx_gift_card_transactions_order_id_fk ON public.gift_card_transactions(order_id,shop_id);
CREATE INDEX idx_goods_receipt_lines_goods_receipt_id_fk ON public.goods_receipt_lines(goods_receipt_id,shop_id);
CREATE INDEX idx_goods_receipt_lines_product_id_fk ON public.goods_receipt_lines(product_id,shop_id);
CREATE INDEX idx_goods_receipt_lines_purchase_order_line_id_fk ON public.goods_receipt_lines(purchase_order_line_id,shop_id);
CREATE INDEX idx_goods_receipts_inventory_location_id_fk ON public.goods_receipts(inventory_location_id,shop_id);
CREATE INDEX idx_goods_receipts_purchase_order_id_fk ON public.goods_receipts(purchase_order_id,shop_id);
CREATE INDEX idx_loyalty_accounts_customer_profile_id_fk ON public.loyalty_accounts(customer_profile_id,shop_id);
CREATE INDEX idx_loyalty_ledger_loyalty_account_id_fk ON public.loyalty_ledger(loyalty_account_id,shop_id);
CREATE INDEX idx_loyalty_ledger_order_id_fk ON public.loyalty_ledger(order_id,shop_id);
CREATE INDEX idx_purchase_order_lines_product_id_fk ON public.purchase_order_lines(product_id,shop_id);
CREATE INDEX idx_purchase_order_lines_supplier_product_id_fk ON public.purchase_order_lines(supplier_product_id,shop_id);
CREATE INDEX idx_purchase_orders_supplier_id_fk ON public.purchase_orders(supplier_id,shop_id);
CREATE INDEX idx_shipment_items_shipment_package_id_fk ON public.shipment_items(shipment_package_id,shop_id);
CREATE INDEX idx_stock_count_lines_product_id_fk ON public.stock_count_lines(product_id,shop_id);
CREATE INDEX idx_stock_counts_inventory_location_id_fk ON public.stock_counts(inventory_location_id,shop_id);
CREATE INDEX idx_stock_transfer_lines_product_id_fk ON public.stock_transfer_lines(product_id,shop_id);
CREATE INDEX idx_stock_transfer_lines_stock_transfer_id_fk ON public.stock_transfer_lines(stock_transfer_id,shop_id);
CREATE INDEX idx_stock_transfers_from_inventory_location_id_fk ON public.stock_transfers(from_inventory_location_id,shop_id);
CREATE INDEX idx_stock_transfers_to_inventory_location_id_fk ON public.stock_transfers(to_inventory_location_id,shop_id);
CREATE INDEX idx_store_credit_accounts_customer_profile_id_fk ON public.store_credit_accounts(customer_profile_id,shop_id);
CREATE INDEX idx_store_credit_ledger_order_id_fk ON public.store_credit_ledger(order_id,shop_id);
CREATE INDEX idx_store_credit_ledger_refund_id_fk ON public.store_credit_ledger(refund_id,shop_id);
CREATE INDEX idx_store_credit_ledger_store_credit_account_id_fk ON public.store_credit_ledger(store_credit_account_id,shop_id);
CREATE INDEX idx_supplier_invoice_lines_product_id_fk ON public.supplier_invoice_lines(product_id,shop_id);
CREATE INDEX idx_supplier_invoice_lines_purchase_order_line_id_fk ON public.supplier_invoice_lines(purchase_order_line_id,shop_id);
CREATE INDEX idx_supplier_invoice_lines_supplier_invoice_id_fk ON public.supplier_invoice_lines(supplier_invoice_id,shop_id);
CREATE INDEX idx_supplier_invoices_purchase_order_id_fk ON public.supplier_invoices(purchase_order_id,shop_id);
CREATE INDEX idx_supplier_invoices_supplier_id_fk ON public.supplier_invoices(supplier_id,shop_id);
CREATE INDEX idx_supplier_payments_supplier_invoice_id_fk ON public.supplier_payments(supplier_invoice_id,shop_id);
CREATE INDEX idx_supplier_products_product_id_fk ON public.supplier_products(product_id,shop_id);
CREATE INDEX idx_suppliers_shop_status ON public.suppliers(shop_id,status,created_at DESC);
CREATE INDEX idx_purchase_order_lines_po ON public.purchase_order_lines(shop_id,purchase_order_id,line_number);
CREATE INDEX idx_goods_receipts_location ON public.goods_receipts(shop_id,inventory_location_id,received_at DESC);
CREATE INDEX idx_goods_receipt_lines_receipt ON public.goods_receipt_lines(shop_id,goods_receipt_id);
CREATE INDEX idx_supplier_invoice_lines_product ON public.supplier_invoice_lines(shop_id,product_id);
CREATE INDEX idx_supplier_payments_status ON public.supplier_payments(shop_id,status,created_at DESC);
CREATE INDEX idx_supplier_payment_events_shop ON public.supplier_payment_events(shop_id,supplier_payment_id,created_at DESC);
CREATE INDEX idx_stock_transfer_lines_transfer ON public.stock_transfer_lines(shop_id,stock_transfer_id);
CREATE INDEX idx_stock_count_lines_count ON public.stock_count_lines(shop_id,stock_count_id);
CREATE INDEX idx_payment_transaction_events_shop ON public.payment_transaction_events(shop_id,payment_transaction_id,occurred_at DESC);
CREATE INDEX idx_refund_events_shop ON public.refund_events(shop_id,refund_id,created_at DESC);
CREATE INDEX idx_cod_settlement_events_shop ON public.cod_settlement_events(shop_id,cod_settlement_id,created_at DESC);
CREATE INDEX idx_installment_application_events_shop ON public.installment_application_events(shop_id,application_id,created_at DESC);
CREATE INDEX idx_installment_contract_events_shop ON public.installment_contract_events(shop_id,contract_id,created_at DESC);
CREATE INDEX idx_warranty_claim_events_shop ON public.warranty_claim_events(shop_id,warranty_claim_id,created_at DESC);
CREATE INDEX idx_coupon_redemption_events_shop ON public.coupon_redemption_events(shop_id,coupon_redemption_id,created_at DESC);
CREATE INDEX idx_loyalty_accounts_shop_status ON public.loyalty_accounts(shop_id,status);
CREATE INDEX idx_loyalty_ledger_shop_account ON public.loyalty_ledger(shop_id,loyalty_account_id,created_at DESC);
CREATE INDEX idx_store_credit_accounts_shop_status ON public.store_credit_accounts(shop_id,status);
CREATE INDEX idx_store_credit_ledger_shop_account ON public.store_credit_ledger(shop_id,store_credit_account_id,created_at DESC);
CREATE INDEX idx_gift_cards_shop_status ON public.gift_cards(shop_id,status,expires_at);
CREATE INDEX idx_customer_consents_shop_status ON public.customer_consents(shop_id,recipient,consent_type,occurred_at DESC);
CREATE INDEX idx_shipment_packages_shop_shipment ON public.shipment_packages(shop_id,shipment_id,package_number);

CREATE UNIQUE INDEX uq_cod_settlements_shop_id ON public.cod_settlements(shop_id,id);
CREATE UNIQUE INDEX uq_coupon_redemptions_shop_id ON public.coupon_redemptions(shop_id,id);
CREATE UNIQUE INDEX uq_warranty_claims_shop_id ON public.warranty_claims(shop_id,id);
CREATE UNIQUE INDEX uq_payment_transactions_shop_id ON public.payment_transactions(shop_id,id);
CREATE UNIQUE INDEX uq_suppliers_shop_id ON public.suppliers(shop_id,id);
CREATE UNIQUE INDEX uq_supplier_products_shop_id ON public.supplier_products(shop_id,id);
CREATE UNIQUE INDEX uq_purchase_orders_shop_id ON public.purchase_orders(shop_id,id);
CREATE UNIQUE INDEX uq_purchase_order_lines_shop_id ON public.purchase_order_lines(shop_id,id);
CREATE UNIQUE INDEX uq_goods_receipts_shop_id ON public.goods_receipts(shop_id,id);
CREATE UNIQUE INDEX uq_supplier_invoices_shop_id ON public.supplier_invoices(shop_id,id);
CREATE UNIQUE INDEX uq_supplier_payments_shop_id ON public.supplier_payments(shop_id,id);
CREATE UNIQUE INDEX uq_stock_transfers_shop_id ON public.stock_transfers(shop_id,id);
CREATE UNIQUE INDEX uq_stock_counts_shop_id ON public.stock_counts(shop_id,id);
CREATE UNIQUE INDEX uq_loyalty_accounts_shop_id ON public.loyalty_accounts(shop_id,id);
CREATE UNIQUE INDEX uq_store_credit_accounts_shop_id ON public.store_credit_accounts(shop_id,id);
CREATE UNIQUE INDEX uq_gift_cards_shop_id ON public.gift_cards(shop_id,id);
CREATE UNIQUE INDEX uq_shipment_packages_shop_id ON public.shipment_packages(shop_id,id);

ALTER TABLE public.supplier_products ADD CONSTRAINT fk_supplier_products_supplier_same_shop FOREIGN KEY(shop_id,supplier_id) REFERENCES public.suppliers(shop_id,id);
ALTER TABLE public.supplier_products ADD CONSTRAINT fk_supplier_products_product_same_shop FOREIGN KEY(shop_id,product_id) REFERENCES public.products(shop_id,id);
ALTER TABLE public.purchase_orders ADD CONSTRAINT fk_purchase_orders_supplier_same_shop FOREIGN KEY(shop_id,supplier_id) REFERENCES public.suppliers(shop_id,id);
ALTER TABLE public.purchase_order_lines ADD CONSTRAINT fk_purchase_order_lines_order_same_shop FOREIGN KEY(shop_id,purchase_order_id) REFERENCES public.purchase_orders(shop_id,id);
ALTER TABLE public.purchase_order_lines ADD CONSTRAINT fk_purchase_order_lines_product_same_shop FOREIGN KEY(shop_id,product_id) REFERENCES public.products(shop_id,id);
ALTER TABLE public.purchase_order_lines ADD CONSTRAINT fk_purchase_order_lines_supplier_product_same_shop FOREIGN KEY(shop_id,supplier_product_id) REFERENCES public.supplier_products(shop_id,id) ON DELETE SET NULL (supplier_product_id);
ALTER TABLE public.goods_receipts ADD CONSTRAINT fk_goods_receipts_purchase_order_same_shop FOREIGN KEY(shop_id,purchase_order_id) REFERENCES public.purchase_orders(shop_id,id);
ALTER TABLE public.goods_receipts ADD CONSTRAINT fk_goods_receipts_inventory_location_same_shop FOREIGN KEY(shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id);
ALTER TABLE public.goods_receipt_lines ADD CONSTRAINT fk_goods_receipt_lines_receipt_same_shop FOREIGN KEY(shop_id,goods_receipt_id) REFERENCES public.goods_receipts(shop_id,id);
ALTER TABLE public.goods_receipt_lines ADD CONSTRAINT fk_goods_receipt_lines_po_line_same_shop FOREIGN KEY(shop_id,purchase_order_line_id) REFERENCES public.purchase_order_lines(shop_id,id);
ALTER TABLE public.goods_receipt_lines ADD CONSTRAINT fk_goods_receipt_lines_product_same_shop FOREIGN KEY(shop_id,product_id) REFERENCES public.products(shop_id,id);
ALTER TABLE public.supplier_invoices ADD CONSTRAINT fk_supplier_invoices_supplier_same_shop FOREIGN KEY(shop_id,supplier_id) REFERENCES public.suppliers(shop_id,id);
ALTER TABLE public.supplier_invoices ADD CONSTRAINT fk_supplier_invoices_po_same_shop FOREIGN KEY(shop_id,purchase_order_id) REFERENCES public.purchase_orders(shop_id,id);
ALTER TABLE public.supplier_invoice_lines ADD CONSTRAINT fk_supplier_invoice_lines_invoice_same_shop FOREIGN KEY(shop_id,supplier_invoice_id) REFERENCES public.supplier_invoices(shop_id,id);
ALTER TABLE public.supplier_invoice_lines ADD CONSTRAINT fk_supplier_invoice_lines_po_line_same_shop FOREIGN KEY(shop_id,purchase_order_line_id) REFERENCES public.purchase_order_lines(shop_id,id);
ALTER TABLE public.supplier_invoice_lines ADD CONSTRAINT fk_supplier_invoice_lines_product_same_shop FOREIGN KEY(shop_id,product_id) REFERENCES public.products(shop_id,id);
ALTER TABLE public.supplier_payments ADD CONSTRAINT fk_supplier_payments_invoice_same_shop FOREIGN KEY(shop_id,supplier_invoice_id) REFERENCES public.supplier_invoices(shop_id,id);
ALTER TABLE public.supplier_payment_events ADD CONSTRAINT fk_supplier_payment_events_payment_same_shop FOREIGN KEY(shop_id,supplier_payment_id) REFERENCES public.supplier_payments(shop_id,id);
ALTER TABLE public.stock_transfers ADD CONSTRAINT fk_stock_transfers_from_location_same_shop FOREIGN KEY(shop_id,from_inventory_location_id) REFERENCES public.inventory_locations(shop_id,id);
ALTER TABLE public.stock_transfers ADD CONSTRAINT fk_stock_transfers_to_location_same_shop FOREIGN KEY(shop_id,to_inventory_location_id) REFERENCES public.inventory_locations(shop_id,id);
ALTER TABLE public.stock_transfer_lines ADD CONSTRAINT fk_stock_transfer_lines_transfer_same_shop FOREIGN KEY(shop_id,stock_transfer_id) REFERENCES public.stock_transfers(shop_id,id);
ALTER TABLE public.stock_transfer_lines ADD CONSTRAINT fk_stock_transfer_lines_product_same_shop FOREIGN KEY(shop_id,product_id) REFERENCES public.products(shop_id,id);
ALTER TABLE public.stock_counts ADD CONSTRAINT fk_stock_counts_location_same_shop FOREIGN KEY(shop_id,inventory_location_id) REFERENCES public.inventory_locations(shop_id,id);
ALTER TABLE public.stock_count_lines ADD CONSTRAINT fk_stock_count_lines_count_same_shop FOREIGN KEY(shop_id,stock_count_id) REFERENCES public.stock_counts(shop_id,id);
ALTER TABLE public.stock_count_lines ADD CONSTRAINT fk_stock_count_lines_product_same_shop FOREIGN KEY(shop_id,product_id) REFERENCES public.products(shop_id,id);
ALTER TABLE public.payment_transaction_events ADD CONSTRAINT fk_payment_transaction_events_payment_same_shop FOREIGN KEY(shop_id,payment_transaction_id) REFERENCES public.payment_transactions(shop_id,id);
ALTER TABLE public.refund_events ADD CONSTRAINT fk_refund_events_refund_same_shop FOREIGN KEY(shop_id,refund_id) REFERENCES public.refunds(shop_id,id);
ALTER TABLE public.cod_settlement_events ADD CONSTRAINT fk_cod_settlement_events_settlement_same_shop FOREIGN KEY(shop_id,cod_settlement_id) REFERENCES public.cod_settlements(shop_id,id);
ALTER TABLE public.installment_application_events ADD CONSTRAINT fk_installment_application_events_app_same_shop FOREIGN KEY(shop_id,application_id) REFERENCES public.installment_applications(shop_id,id);
ALTER TABLE public.installment_contract_events ADD CONSTRAINT fk_installment_contract_events_contract_same_shop FOREIGN KEY(shop_id,contract_id) REFERENCES public.installment_contracts(shop_id,id);
ALTER TABLE public.warranty_claim_events ADD CONSTRAINT fk_warranty_claim_events_claim_same_shop FOREIGN KEY(shop_id,warranty_claim_id) REFERENCES public.warranty_claims(shop_id,id);
ALTER TABLE public.coupon_redemption_events ADD CONSTRAINT fk_coupon_redemption_events_redemption_same_shop FOREIGN KEY(shop_id,coupon_redemption_id) REFERENCES public.coupon_redemptions(shop_id,id);
ALTER TABLE public.loyalty_accounts ADD CONSTRAINT fk_loyalty_accounts_customer_same_shop FOREIGN KEY(shop_id,customer_profile_id) REFERENCES public.customer_profiles(shop_id,id) ON DELETE SET NULL (customer_profile_id);
ALTER TABLE public.loyalty_ledger ADD CONSTRAINT fk_loyalty_ledger_account_same_shop FOREIGN KEY(shop_id,loyalty_account_id) REFERENCES public.loyalty_accounts(shop_id,id);
ALTER TABLE public.loyalty_ledger ADD CONSTRAINT fk_loyalty_ledger_order_same_shop FOREIGN KEY(shop_id,order_id) REFERENCES public.orders(shop_id,id);
ALTER TABLE public.store_credit_accounts ADD CONSTRAINT fk_store_credit_accounts_customer_same_shop FOREIGN KEY(shop_id,customer_profile_id) REFERENCES public.customer_profiles(shop_id,id) ON DELETE SET NULL (customer_profile_id);
ALTER TABLE public.store_credit_ledger ADD CONSTRAINT fk_store_credit_ledger_account_same_shop FOREIGN KEY(shop_id,store_credit_account_id) REFERENCES public.store_credit_accounts(shop_id,id);
ALTER TABLE public.store_credit_ledger ADD CONSTRAINT fk_store_credit_ledger_order_same_shop FOREIGN KEY(shop_id,order_id) REFERENCES public.orders(shop_id,id);
ALTER TABLE public.store_credit_ledger ADD CONSTRAINT fk_store_credit_ledger_refund_same_shop FOREIGN KEY(shop_id,refund_id) REFERENCES public.refunds(shop_id,id);
ALTER TABLE public.gift_card_transactions ADD CONSTRAINT fk_gift_card_transactions_card_same_shop FOREIGN KEY(shop_id,gift_card_id) REFERENCES public.gift_cards(shop_id,id);
ALTER TABLE public.gift_card_transactions ADD CONSTRAINT fk_gift_card_transactions_order_same_shop FOREIGN KEY(shop_id,order_id) REFERENCES public.orders(shop_id,id);
ALTER TABLE public.customer_notification_preferences ADD CONSTRAINT fk_customer_notification_preferences_customer_same_shop FOREIGN KEY(shop_id,customer_profile_id) REFERENCES public.customer_profiles(shop_id,id) ON DELETE SET NULL (customer_profile_id);
ALTER TABLE public.customer_consents ADD CONSTRAINT fk_customer_consents_customer_same_shop FOREIGN KEY(shop_id,customer_profile_id) REFERENCES public.customer_profiles(shop_id,id) ON DELETE SET NULL (customer_profile_id);
ALTER TABLE public.shipment_packages ADD CONSTRAINT fk_shipment_packages_shipment_same_shop FOREIGN KEY(shop_id,shipment_id) REFERENCES public.shipments(shop_id,id);
ALTER TABLE public.shipment_items ADD CONSTRAINT fk_shipment_items_package_same_shop FOREIGN KEY(shop_id,shipment_package_id) REFERENCES public.shipment_packages(shop_id,id) ON DELETE SET NULL (shipment_package_id);

REVOKE UPDATE,DELETE ON TABLE
 public.supplier_payment_events,public.payment_transaction_events,public.refund_events,
 public.cod_settlement_events,public.installment_application_events,public.installment_contract_events,
 public.warranty_claim_events,public.coupon_redemption_events,public.loyalty_ledger,
 public.store_credit_ledger,public.gift_card_transactions,public.customer_consents
FROM boox_app;

CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_supplier_products_updated_at BEFORE UPDATE ON public.supplier_products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_purchase_orders_updated_at BEFORE UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_purchase_order_lines_updated_at BEFORE UPDATE ON public.purchase_order_lines FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_goods_receipts_updated_at BEFORE UPDATE ON public.goods_receipts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_supplier_invoices_updated_at BEFORE UPDATE ON public.supplier_invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_supplier_payments_updated_at BEFORE UPDATE ON public.supplier_payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_stock_transfers_updated_at BEFORE UPDATE ON public.stock_transfers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_stock_counts_updated_at BEFORE UPDATE ON public.stock_counts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_loyalty_accounts_updated_at BEFORE UPDATE ON public.loyalty_accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_store_credit_accounts_updated_at BEFORE UPDATE ON public.store_credit_accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
