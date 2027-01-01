-- 0013 — Public installment enquiries
-- This table records an enquiry only. It does not represent a credit application,
-- bank approval, financing offer, or agreement.
-- No card credentials, CVV, OTP, national-ID images, or bank documents are collected.

CREATE TABLE public.installment_leads (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
 lead_number TEXT NOT NULL DEFAULT (
   'IL-' || to_char(clock_timestamp(),'YYMMDD') || '-' ||
   upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))
 ),
 customer_name TEXT NOT NULL CHECK (char_length(btrim(customer_name)) BETWEEN 2 AND 100),
 customer_phone TEXT NOT NULL CHECK (customer_phone ~ '^01[0125][0-9]{8}$'),
 product_id UUID,
 product_name_snapshot TEXT,
 preferred_card_issuer TEXT CHECK (
   preferred_card_issuer IS NULL OR preferred_card_issuer IN (
     'nbe','banque_misr','cib','qnb','banque_du_caire','alexbank','other'
   )
 ),
 preferred_tenor_months SMALLINT CHECK (
   preferred_tenor_months IS NULL OR preferred_tenor_months IN (6,9,12,18,24,36)
 ),
 customer_message TEXT CHECK (
   customer_message IS NULL OR char_length(customer_message) <= 500
 ),
 status TEXT NOT NULL DEFAULT 'new' CHECK (
   status IN ('new','contacted','qualified','awaiting_program','converted','declined','closed')
 ),
 consented_at TIMESTAMPTZ NOT NULL,
 consent_version TEXT NOT NULL DEFAULT 'installments-contact-v1',
 source TEXT NOT NULL DEFAULT 'installments_page' CHECK (source = 'installments_page'),
 assigned_to TEXT,
 internal_notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT installment_leads_number_unique UNIQUE(shop_id,lead_number)
);

CREATE INDEX idx_installment_leads_shop_created
 ON public.installment_leads(shop_id,created_at DESC);
CREATE INDEX idx_installment_leads_shop_status
 ON public.installment_leads(shop_id,status,created_at DESC);
CREATE INDEX idx_installment_leads_shop_phone
 ON public.installment_leads(shop_id,customer_phone,created_at DESC);
CREATE INDEX idx_installment_leads_product
 ON public.installment_leads(shop_id,product_id)
 WHERE product_id IS NOT NULL;
-- Separate leading-key index supports the product_id foreign-key lookup/restrict path.
CREATE INDEX idx_installment_leads_product_fk
 ON public.installment_leads(product_id,shop_id)
 WHERE product_id IS NOT NULL;

CREATE UNIQUE INDEX uq_installment_leads_shop_id
 ON public.installment_leads(shop_id,id);

ALTER TABLE public.installment_leads
 ADD CONSTRAINT fk_installment_leads_product_same_shop
 FOREIGN KEY(shop_id,product_id)
 REFERENCES public.products(shop_id,id)
 ON DELETE SET NULL (product_id);

ALTER TABLE public.installment_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.installment_leads
 FOR ALL TO boox_app
 USING (shop_id = NULLIF(current_setting('app.shop_id',true),'')::uuid)
 WITH CHECK (shop_id = NULLIF(current_setting('app.shop_id',true),'')::uuid);

GRANT SELECT,INSERT ON public.installment_leads TO boox_app;
REVOKE UPDATE,DELETE ON public.installment_leads FROM boox_app;

CREATE TRIGGER trg_installment_leads_updated_at
 BEFORE UPDATE ON public.installment_leads
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.installment_leads IS
 'Customer enquiry only. Never treat a row as a bank credit application or approval.';
COMMENT ON COLUMN public.installment_leads.preferred_tenor_months IS
 'Customer preference for follow-up only; it is not an available bank program or financing promise.';
COMMENT ON COLUMN public.installment_leads.preferred_card_issuer IS
 'Customer-declared card issuer preference only; it does not imply a bank partnership or eligibility.';
