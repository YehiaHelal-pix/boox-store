-- 0008: owner-registration prerequisites, idempotent and additive.
-- Live failure 2027-01-01: POST /api/auth/register on the separate
-- admin deployment failed at the slug-availability check
-- (SELECT id FROM public.shops WHERE slug = $1).
-- 0007 already created shops and granted boox_app SELECT/INSERT/DELETE,
-- so this file re-asserts every object the register flow touches
-- (shops, smart_invoice_data, admin_users.shop_id, RLS app_access
-- policies, boox_app grants) in case the admin deployment's
-- DATABASE_URL reaches a database where 0007's objects are absent
-- or grants drifted. Safe to run repeatedly; deletes nothing.
BEGIN;

-- Fingerprint guard: refuse any database that is not the reconciled
-- Boox production database (0007 objects present), so this file can
-- never seed shops into the wrong project (split-brain owner).
DO $$
BEGIN
  IF to_regclass('public.products') IS NULL
     OR to_regclass('public.support_conversations') IS NULL
     OR to_regclass('public.admin_users') IS NULL THEN
    RAISE EXCEPTION '0008: not the reconciled Boox database - aborting';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  owner_email TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_shops_owner_email_lower
  ON public.shops (LOWER(owner_email));

CREATE TABLE IF NOT EXISTS public.smart_invoice_data (
  id UUID PRIMARY KEY REFERENCES public.shops (id) ON DELETE CASCADE,
  invoices JSONB NOT NULL DEFAULT '[]'::jsonb,
  customers JSONB NOT NULL DEFAULT '[]'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS shop_id UUID REFERENCES public.shops (id) ON DELETE CASCADE;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['shops', 'smart_invoice_data'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND policyname = 'app_access'
    ) THEN
      EXECUTE format(
        'CREATE POLICY app_access ON public.%I FOR ALL TO boox_app USING (true) WITH CHECK (true)', t);
    END IF;
  END LOOP;
END $$;

GRANT USAGE ON SCHEMA public TO boox_app;
GRANT SELECT, INSERT, DELETE ON public.shops TO boox_app;
GRANT SELECT, INSERT ON public.smart_invoice_data TO boox_app;
GRANT SELECT, INSERT ON public.admin_users TO boox_app;

COMMIT;
