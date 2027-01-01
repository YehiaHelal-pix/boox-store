-- ============================================================================
-- Boox Store — 0007: production reconciliation (additive, idempotent)
-- Target: Neon project boox-store-v2 (blue-fog-95735392), branch
--         production, database neondb. The older still-grass project is
--         NOT a target of this file.
-- Prepared 2027-01-01 from a read-only production schema export
-- (21 tables; products/admin_users/orders = 0 rows; support_knowledge
-- = 4 rows; site_settings empty) compared against every query in src/
-- at commit fe2215f and neon/0001-0006.
--
-- Why this file exists: production does NOT match 0001-0006. It is a
-- hardened variant (RLS + app_access policies for role boox_app,
-- least-privilege grants, tighter CHECKs) that is missing tables,
-- columns and grants the current code requires. Confirmed root cause
-- of support chat answering persisted:false: boox_app has only
-- SELECT/UPDATE on support_conversations (no INSERT, so creating a
-- conversation is permission-denied) and only SELECT on
-- support_proposals (no INSERT/UPDATE for unmatched-phrase learning).
--
-- Rules honoured by this file:
--   * Additive only. No table/column/data is dropped or deleted and
--     no existing data value is changed (the one backfill fills the
--     brand-new performed_at column from created_at), the
--     order_number_seq sequence is not
--     reset or re-created, and 0004 is not re-run (its columns,
--     checks and payment_method from 0005 already exist in prod).
--   * The ONLY statements using the DROP keyword loosen constraints
--     the code contract requires (products.condition and
--     products.is_tax_exempt must accept NULL = "unknown, never
--     invented", per src/lib/products.ts and the 0006 seed design;
--     the condition CHECK is widened to the four code values the
--     admin form offers). They remove no data and no object.
--   * Idempotent: safe to re-run. Seeds insert only missing
--     rows/keys and never overwrite an existing row, so owner edits
--     (price, stock, visibility, settings, knowledge answers) are
--     preserved. Two honest limits: if the owner deletes a seeded
--     model row, a re-run re-inserts it quote-only; and site_config
--     is seeded only when the whole row is absent — a partial owner
--     config is left exactly as-is, gaps are not filled.
--   * No invented prices, stock, condition, network or tax status:
--     the 47 model rows are quote-only (price NULL,
--     price_on_inquiry = true, condition/network/is_tax_exempt NULL).
--   * Least privilege: boox_app receives only the exact table
--     privileges src/ exercises — never DELETE on products/orders,
--     never DDL.
--
-- Do NOT run neon/0006_model_catalog_seed.sql on production: it was
-- written against the 0001 column set and its repair UPDATE must not
-- touch live rows. Section 7 below is the production-adapted seed
-- (same 47 models / 164 photos, actual production columns).
--
-- PRE-APPLY GATES — verify and record each BEFORE running this file.
-- This file cannot check them itself and asserts none of them:
--   G1. ALLOW_ADMIN_REGISTRATION in Vercel Production is NOT 'true'.
--       Verify it in the Vercel dashboard / env listing for the
--       Production environment and record who checked and when.
--       Do not assume its current value. Creating the shops table
--       makes the register flow functional end-to-end; if that
--       variable were 'true', anyone on the internet could register
--       a shop and become an admin over the whole store (no table
--       is shop-scoped). If it is 'true', set it to 'false' and
--       redeploy BEFORE applying this file.
--   G2. Read the current support_knowledge intents and record them:
--         SELECT intent, is_active FROM public.support_knowledge
--          ORDER BY intent;
--       Section 6 inserts a seed intent only when that intent is
--       absent in ANY state, so a deliberately disabled intent is
--       never revived and no semantic duplicate is created — but
--       the operator must know the starting set to verify the end
--       state.
--   G3. A Neon snapshot/branch backup of production exists and its
--       restore path is known.
--
-- Export blind spots (what the 2027-01-01 read-only export did NOT
-- show, so this file treats defensively): existing triggers and
-- functions (set_updated_at is created only if absent and verified
-- if present, section 0), default privileges, schema-level grants,
-- sequence privileges and last value (only USAGE is granted; the
-- sequence is never reset), the content of the 4 knowledge rows,
-- and Neon Auth users (admin identity is an owner step, end of
-- file). If production has drifted since the export, the section 0
-- fingerprint and the pre-COMMIT assertions fail closed.
--
-- Apply as the Neon owner role (DDL), never as boox_app, in one go:
--   psql "$OWNER_DATABASE_URL" -v ON_ERROR_STOP=1 -f neon/0007_production_reconciliation.sql
-- The whole file runs in a single transaction: it either lands
-- completely or not at all.
-- ============================================================================

BEGIN;

-- Local, transaction-scoped safety limits (tables are tiny; these
-- only guard against a wedged lock or a runaway statement).
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

-- --------------------------------------------------------------------------
-- 0. Guards: refuse to run against the wrong database. The
--    fingerprint below is specific to the exported production
--    schema and survives this file's own first application (nothing
--    here removes it), so a re-run still passes while a database
--    built from neon/0001-0005 — or the older still-grass project —
--    is rejected: the four auth/rate-limit tables no migration file
--    creates, dashboard_stats.id as SMALLINT (0001 used INTEGER),
--    and the categories slug-format CHECK from the export.
-- --------------------------------------------------------------------------
DO $$
DECLARE
  missing TEXT := '';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'boox_app') THEN
    missing := missing || ' role:boox_app';
  END IF;
  IF to_regclass('public.otp_codes') IS NULL THEN
    missing := missing || ' table:otp_codes';
  END IF;
  IF to_regclass('public.rate_limit_buckets') IS NULL THEN
    missing := missing || ' table:rate_limit_buckets';
  END IF;
  IF to_regclass('public.verified_otps') IS NULL THEN
    missing := missing || ' table:verified_otps';
  END IF;
  IF to_regclass('public.customer_profiles') IS NULL THEN
    missing := missing || ' table:customer_profiles';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'dashboard_stats'
      AND column_name = 'id' AND data_type = 'smallint'
  ) THEN
    missing := missing || ' dashboard_stats.id-not-smallint';
  END IF;
  -- to_regclass first: a bare 'public.categories'::regclass cast
  -- would raise "relation does not exist" on an empty database
  -- before the fingerprint message below can fire.
  IF to_regclass('public.categories') IS NULL OR NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'categories_slug_format_check'
      AND conrelid = to_regclass('public.categories')
      AND pg_get_constraintdef(oid) LIKE '%a-z0-9%'
  ) THEN
    missing := missing || ' categories-slug-format-check';
  END IF;
  IF to_regclass('public.products') IS NULL
     OR to_regclass('public.support_conversations') IS NULL
     OR to_regclass('public.site_settings') IS NULL THEN
    missing := missing || ' core-tables';
  END IF;
  IF missing <> '' THEN
    RAISE EXCEPTION 'production fingerprint mismatch (%), aborting — wrong database', missing;
  END IF;
END $$;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- updated_at trigger function: create it only if absent. If
-- production already carries a function with this name, verify it
-- is the expected updated_at stamper and refuse to silently replace
-- a different definition (unknown triggers may depend on it — the
-- export did not show them).
DO $$
BEGIN
  IF to_regprocedure('public.set_updated_at()') IS NULL THEN
    EXECUTE $fn$
      CREATE FUNCTION public.set_updated_at()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $body$
      BEGIN
        NEW.updated_at = now();
        RETURN NEW;
      END;
      $body$
    $fn$;
  ELSIF pg_get_functiondef('public.set_updated_at()'::regprocedure)
        NOT LIKE '%NEW.updated_at = now()%' THEN
    RAISE EXCEPTION 'public.set_updated_at() exists with an unexpected definition — refusing to replace it silently; review manually';
  END IF;
END $$;

-- --------------------------------------------------------------------------
-- 1. Missing tables the code queries (definitions from 0001/0003,
--    hardened to match the production style: status CHECKs, FK
--    indexes, RLS + app_access policy for boox_app in section 5).
--    Production today has none of: maintenance_requests,
--    trade_requests, shops, smart_invoice_data, filter_definitions,
--    homepage_sections — so /api/maintenance, /api/trade, /api/track,
--    /auth/register, admin login (shops join), /api/share/invoice,
--    /api/admin/filters and /api/admin/homepage all fail on prod.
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
CREATE INDEX IF NOT EXISTS idx_maintenance_phone_created
  ON public.maintenance_requests (customer_phone, created_at DESC);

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
CREATE INDEX IF NOT EXISTS idx_trade_phone_created
  ON public.trade_requests (customer_phone, created_at DESC);

-- shops: required by admin identity resolution
-- (src/lib/auth/admin.ts joins admin_users -> shops) and by the
-- register flow. Creating the table invents no shop row; the owner
-- row is created by the owner step documented at the end of file.
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  owner_email TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- 0003: owner_email is the admin identity join key, so it must be
-- unique case-insensitively.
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

CREATE TABLE IF NOT EXISTS public.filter_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories (id) ON DELETE SET NULL,
  field_name TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  filter_type TEXT CHECK (filter_type IS NULL OR filter_type IN ('select', 'multi_select', 'range', 'boolean', 'chips')),
  filter_options JSONB,
  display_order INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS idx_filter_definitions_category
  ON public.filter_definitions (category_id, display_order);

CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title_ar TEXT,
  subtitle_ar TEXT,
  display_order INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  config JSONB
);

-- updated_at triggers for the new tables (idempotent).
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['maintenance_requests', 'trade_requests', 'shops', 'smart_invoice_data']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgname = 'trg_' || t || '_updated_at'
        AND tgrelid = ('public.' || t)::regclass
        AND NOT tgisinternal
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I BEFORE UPDATE ON public.%I '
        'FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
        'trg_' || t || '_updated_at', t);
    END IF;
  END LOOP;
END $$;

-- --------------------------------------------------------------------------
-- 2. Missing columns the code reads/writes.
--    products: PRODUCT_WRITE_COLUMNS (src/lib/products.ts) writes
--    storage_size, battery_health, network, images, views_count,
--    category and grade; the storefront/brain filter on category,
--    storage_size and battery_health. None exist in production, so
--    product create/update and filtered listing fail there today.
--    Owner-form columns (brand, internal/purchase price, badge_*,
--    meta_*) are added too: the admin form collects them and the
--    separate owner site will write them; without the columns the
--    owner's entered purchase price would be silently dropped.
--    Cost columns stay admin-only in code (normalizeProductRow).
-- --------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS brand TEXT,
  ADD COLUMN IF NOT EXISTS internal_price NUMERIC(12,2)
    CHECK (internal_price IS NULL OR internal_price >= 0),
  ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(12,2)
    CHECK (purchase_price IS NULL OR purchase_price >= 0),
  ADD COLUMN IF NOT EXISTS badge_text TEXT,
  ADD COLUMN IF NOT EXISTS badge_color TEXT,
  ADD COLUMN IF NOT EXISTS meta_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS storage_size TEXT,
  ADD COLUMN IF NOT EXISTS battery_health SMALLINT
    CHECK (battery_health IS NULL OR (battery_health >= 0 AND battery_health <= 100)),
  ADD COLUMN IF NOT EXISTS network TEXT
    CHECK (network IS NULL OR network IN ('unlocked', 'vodafone', 'orange', 'etisalat', 'we')),
  ADD COLUMN IF NOT EXISTS images TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS views_count INTEGER NOT NULL DEFAULT 0
    CHECK (views_count >= 0),
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS grade TEXT,
  ADD COLUMN IF NOT EXISTS is_new_arrival BOOLEAN NOT NULL DEFAULT false;

-- admin_users.shop_id (0003): register inserts it and admin identity
-- resolution prefers it. Nullable on purpose: the owner row is an
-- owner step (end of file) and must not be forced by this migration.
ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS shop_id UUID REFERENCES public.shops (id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_admin_users_shop_id
  ON public.admin_users (shop_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email_lower
  ON public.admin_users (LOWER(email));

-- customer_sessions: the guest-session route upserts
-- name/phone/viewed_products/favorite_ids; production only has
-- customer_name/customer_phone, so every session sync fails there.
ALTER TABLE public.customer_sessions
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS viewed_products TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS favorite_ids TEXT[] NOT NULL DEFAULT '{}';

-- admin_activity_log: the admin activity list orders by performed_at
-- (0001 column); production renamed it to created_at. Add the column
-- nullable, backfill it from created_at (existing rows keep their
-- real timestamp, not the migration time), then default + NOT NULL
-- — all inside this transaction.
ALTER TABLE public.admin_activity_log
  ADD COLUMN IF NOT EXISTS performed_at TIMESTAMPTZ;
UPDATE public.admin_activity_log
   SET performed_at = created_at
 WHERE performed_at IS NULL;
ALTER TABLE public.admin_activity_log
  ALTER COLUMN performed_at SET DEFAULT now(),
  ALTER COLUMN performed_at SET NOT NULL;

-- --------------------------------------------------------------------------
-- 3. Constraint loosening required by the code contract (see header:
--    these are the only DROP-keyword statements; no data/object loss).
--    - condition: NULL means "no condition chosen yet" for seeded
--      model rows and partial admin edits; production forces
--      NOT NULL DEFAULT 'new', which would invent a grade for every
--      model row. The CHECK is widened to the four values the code
--      type and admin form can send ('new','like_new','good',
--      'fair') so an admin save can never fail on the constraint;
--      that is a storage acceptance rule only — the owner's display
--      rule (only جديد / كسر زيرو are shown as grades, everything
--      else quote-only) lives in the code, and this seed never sets
--      any condition at all.
--    - is_tax_exempt: NULL means tax status unknown; the code writes
--      explicit NULL, production forces NOT NULL DEFAULT false,
--      which would silently claim "not exempt". Both the NOT NULL
--      and the default are removed so unknown stays unknown.
-- --------------------------------------------------------------------------
ALTER TABLE public.products ALTER COLUMN condition DROP NOT NULL;
ALTER TABLE public.products ALTER COLUMN condition DROP DEFAULT;
ALTER TABLE public.products ALTER COLUMN is_tax_exempt DROP NOT NULL;
ALTER TABLE public.products ALTER COLUMN is_tax_exempt DROP DEFAULT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_condition_check'
      AND conrelid = 'public.products'::regclass
  ) THEN
    -- Constraint absent (drift): add the code-contract CHECK
    -- instead of failing open.
    ALTER TABLE public.products
      ADD CONSTRAINT products_condition_check
      CHECK (condition IS NULL OR condition IN ('new', 'like_new', 'good', 'fair'));
  ELSIF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_condition_check'
      AND conrelid = 'public.products'::regclass
      AND pg_get_constraintdef(oid) NOT LIKE '%good%'
  ) THEN
    ALTER TABLE public.products DROP CONSTRAINT products_condition_check;
    ALTER TABLE public.products
      ADD CONSTRAINT products_condition_check
      CHECK (condition IS NULL OR condition IN ('new', 'like_new', 'good', 'fair'));
  END IF;
END $$;

-- --------------------------------------------------------------------------
-- 4. Missing indexes for hot code paths (production already carries
--    the rest of the 0001/0002 index set).
--    - products.model trigram: the support brain looks models up by
--      ILIKE signature on every price/availability question.
--    - products.color: DISTINCT colors for entity extraction.
--    - products.category text: storefront category filter and
--      similar-products lookup.
--    - support_conversations.updated_at: admin inbox ordering.
--    - admin_activity_log performed_at/entity: admin activity list.
-- --------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_model_trgm
  ON public.products USING gin (model gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_color
  ON public.products (color);
CREATE INDEX IF NOT EXISTS idx_products_category_text_visible
  ON public.products (category, created_at DESC)
  WHERE is_visible AND is_available;
CREATE INDEX IF NOT EXISTS idx_support_conversations_updated
  ON public.support_conversations (updated_at DESC, id);
CREATE INDEX IF NOT EXISTS idx_admin_log_performed
  ON public.admin_activity_log (performed_at DESC, id);
CREATE INDEX IF NOT EXISTS idx_admin_log_entity
  ON public.admin_activity_log (entity_type, entity_id);

-- --------------------------------------------------------------------------
-- 5. RLS + least-privilege grants for boox_app.
--    New tables get the same app_access policy shape production
--    already uses on its 21 tables. Existing-table grants add ONLY
--    the privileges src/ exercises that production is missing:
--      support_conversations INSERT   (chat create — persisted:false)
--      support_proposals INSERT/UPDATE (unmatched-phrase upsert,
--                                       approve/reject)
--      support_knowledge INSERT/UPDATE/DELETE (admin knowledge CRUD
--                                       + proposal approval)
--      site_settings INSERT           (settings/announcement upsert)
--      admin_users INSERT             (register flow link row)
--      categories INSERT/UPDATE/DELETE (admin category CRUD)
--      admin_activity_log DELETE      (admin activity purge)
--      order_number_seq USAGE         (order_number default nextval;
--                                       sequence itself untouched)
-- --------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'maintenance_requests', 'trade_requests', 'shops',
    'smart_invoice_data', 'filter_definitions', 'homepage_sections'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND policyname = 'app_access'
    ) THEN
      EXECUTE format(
        'CREATE POLICY app_access ON public.%I FOR ALL TO boox_app '
        'USING (true) WITH CHECK (true)', t);
    END IF;
  END LOOP;
END $$;

GRANT INSERT ON public.support_conversations TO boox_app;
GRANT INSERT, UPDATE ON public.support_proposals TO boox_app;
GRANT INSERT, UPDATE, DELETE ON public.support_knowledge TO boox_app;
GRANT INSERT ON public.site_settings TO boox_app;
GRANT INSERT ON public.admin_users TO boox_app;
GRANT INSERT, UPDATE, DELETE ON public.categories TO boox_app;
GRANT DELETE ON public.admin_activity_log TO boox_app;
GRANT USAGE ON SEQUENCE public.order_number_seq TO boox_app;

-- New tables: exactly what the routes exercise.
-- DELETE on shops is the widest grant here and is granted only
-- because the register flow rolls back a just-created shop on
-- failure (src/app/api/auth/register/route.ts). Its blast radius is
-- real: deleting a shop cascades to smart_invoice_data and to
-- admin_users rows linked by shop_id. No route deletes an
-- established shop; if the register flow is ever removed, revoke
-- this DELETE in the same change.
GRANT SELECT, INSERT, UPDATE ON public.maintenance_requests TO boox_app;
GRANT SELECT, INSERT, UPDATE ON public.trade_requests TO boox_app;
GRANT SELECT, INSERT, DELETE ON public.shops TO boox_app;
GRANT SELECT, INSERT ON public.smart_invoice_data TO boox_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.filter_definitions TO boox_app;
GRANT SELECT, UPDATE ON public.homepage_sections TO boox_app;

-- --------------------------------------------------------------------------
-- 6. Settings + knowledge seeds (insert-only; never overwrite).
--    site_config: production site_settings is empty, so
--    /api/payment-methods returns no methods and the chat brain has
--    no payment number/address to fill its templates with. Values
--    below are the owner-documented ones already in the codebase
--    (AGENTS.md payments rule + src/lib/site-links.ts, owner-provided
--    2026-12-31): Vodafone Cash + InstaPay transfer number
--    01113614021 (local format, as customers dial it), WhatsApp
--    201113614021 (international format — wa.me links and the chat
--    template need it), shop address as published on the site. No account
--    name and no opening hours are seeded — those are owner data
--    this file must not invent; the admin settings screen sets them.
--    ON CONFLICT DO NOTHING: if the owner has since saved settings,
--    this seed changes nothing.
-- --------------------------------------------------------------------------
INSERT INTO public.site_settings ("key", value)
VALUES (
  'site_config',
  jsonb_build_object(
    'payment_number', '01113614021',
    'vodafone_cash_number', '01113614021',
    'vodafone_cash_enabled', true,
    'instapay_address', '01113614021',
    'instapay_enabled', true,
    'whatsapp_number', '201113614021',
    'shop_address', 'عند موقف معرض المراتب، كورنيش النيل، الجلاتمة، منشأة القناطر، الجيزة 12964',
    'maps_url', 'https://maps.app.goo.gl/QkhFxSiTQYrEumoH6'
  )
)
ON CONFLICT ("key") DO NOTHING;

-- Support knowledge: the five 0002 seed intents. Production already
-- holds 4 knowledge rows (gate G2 records which). A seed row is
-- inserted only when its intent is absent in ANY state
-- (WHERE NOT EXISTS on intent): an existing answer is never edited,
-- a deliberately disabled intent is never revived, and no semantic
-- duplicate is created. ON CONFLICT DO NOTHING remains as a belt
-- against an id collision.
INSERT INTO public.support_knowledge (id, intent, trigger_phrases, answer_template)
SELECT v.id::uuid, v.intent, v.trigger_phrases::text[], v.answer_template
FROM (VALUES
  ('00000000-0000-4000-8000-000000000101', 'greeting',
   ARRAY['السلام عليكم', 'اهلا', 'أهلا', 'مرحبا', 'هاي', 'hello', 'hi', 'مساء الخير', 'صباح الخير', 'good morning', 'good evening'],
   'أهلاً بيك في Boox Store — ملك التفاح. أقدر أساعدك إزاي؟ ممكن تسألني عن سعر جهاز، أو توفر لون ومساحة، أو حالة طلبك، أو الصيانة والتقسيط والتوصيل.'),
  ('00000000-0000-4000-8000-000000000102', 'payment_methods',
   ARRAY['طرق الدفع', 'ادفع ازاي', 'الدفع', 'فودافون كاش', 'انستا باي', 'انستاباي', 'payment', 'how to pay', 'vodafone cash', 'instapay'],
   'الدفع تحويل مباشر: فودافون كاش أو إنستا باي على الرقم {payment_number}. بعد التحويل ابعت رقم العملية وصورة الإثبات، وطلبك بيتأكد بعد مراجعة الإدارة — ومش بيتسجل مدفوع قبل تأكيدها.'),
  ('00000000-0000-4000-8000-000000000103', 'delivery',
   ARRAY['التوصيل', 'توصيل', 'الشحن', 'توصل', 'delivery', 'shipping', 'do you deliver'],
   'التوصيل متاح من المحل في {shop_address}. التكلفة والمواعيد حسب العنوان، والإدارة بتأكدهالك قبل ما نأكد الطلب.'),
  ('00000000-0000-4000-8000-000000000104', 'warranty',
   ARRAY['الضمان', 'ضمان', 'warranty', 'guarantee'],
   'الضمان حسب حالة الجهاز ونوعه، والتفاصيل بتتأكد مع الإدارة للجهاز اللي اخترته قبل الشراء.'),
  ('00000000-0000-4000-8000-000000000105', 'human',
   ARRAY['عايز اكلم حد', 'عايز حد', 'موظف', 'حد يرد', 'كلم الادارة', 'human', 'agent', 'talk to someone', 'support', 'عايز انسان'],
   'حاضر — حولت محادثتك للإدارة، وهيرد عليك موظف من المتجر في أقرب وقت. لو مستعجل، تقدر تبعت واتساب على {whatsapp_number}.')
) AS v(id, intent, trigger_phrases, answer_template)
WHERE NOT EXISTS (
  SELECT 1 FROM public.support_knowledge k WHERE k.intent = v.intent
)
ON CONFLICT DO NOTHING;

-- Dashboard single row must exist (already present in production).
INSERT INTO public.dashboard_stats (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- --------------------------------------------------------------------------
-- 7. Model catalog seed: 47 iPhone models, 164 photos, quote-only.
--    Same generated data as neon/0006_model_catalog_seed.sql
--    (scripts/generate-model-catalog.cjs from the photo manifest),
--    adapted to the actual production columns: image_url mirrors
--    the first photo for raw readers, display_order preserves
--    catalog order, and every unknown stays NULL (price, condition,
--    network, tax). Entering a real non-hidden price in the admin
--    publishes it (src/lib/products.ts applyOwnerPricing).
--    ON CONFLICT (slug) DO NOTHING: re-running never touches owner
--    edits. product_images rows are not seeded — the images array
--    is the code's source of truth (normalizeProductRow).
-- --------------------------------------------------------------------------
INSERT INTO public.categories (name, name_ar, name_en, slug, display_order)
VALUES ('iPhone', 'آيفون', 'iPhone', 'iphone', 1)
ON CONFLICT (slug) DO NOTHING;

WITH seed(slug, name, model, color, images, ord) AS (
  VALUES
  ('model-iphone-duo', 'iPhone Duo', 'iPhone Duo', '', ARRAY['/images/iphone-extra/iphone-duo/multi/duo-colors-800x462.jpg']::text[], 1),
  ('model-iphone-18-pro', 'iPhone 18 Pro', 'iPhone 18 Pro', '', ARRAY['/images/iphone-extra/iphone-18-pro/burgundy/18-design-800x717.jpg', '/images/iphone-extra/iphone-18-pro/burgundy/18promax-2.jpg', '/images/iphone-extra/iphone-18-pro/burgundy/18pro-camera-800x800.jpg', '/images/iphone-extra/iphone-18-pro/multi/18-colors.jpg']::text[], 2),
  ('model-iphone-18-pro-max', 'iPhone 18 Pro Max', 'iPhone 18 Pro Max', '', ARRAY['/images/iphone-extra/iphone-18-pro-max/burgundy/18promax-design.jpg', '/images/iphone-extra/iphone-18-pro-max/burgundy/18pro-design-800x800.jpg', '/images/iphone-extra/iphone-18-pro-max/sky-blue/18-blue2.jpg', '/images/iphone-extra/iphone-18-pro-max/sky-blue/18-blue3.jpg']::text[], 3),
  ('model-iphone-17e', 'iPhone 17e', 'iPhone 17e', '', ARRAY['/images/iphone-extra/iphone-17e/white/Apple-iPhone-17e-BackDes.jpg', '/images/iphone-extra/iphone-17e/white/Apple-iPhone-17e-BackCam.jpg', '/images/iphone-extra/iphone-17e/black/Apple-iPhone-17e-BackCamera.jpg', '/images/iphone-extra/iphone-17e/multi/Apple-iPhone-17e-Colors.jpg']::text[], 4),
  ('model-iphone-17', 'iPhone 17', 'iPhone 17', '', ARRAY['/images/iphone-extra/iphone-17/lavender/17-camera-800x667.jpg', '/images/iphone-extra/iphone-17/sage/17-camera2.jpg', '/images/iphone-extra/iphone-17/multi/17-colors2-800x617.jpg', '/images/iphone-extra/iphone-17/multi/17-design2.jpg']::text[], 5),
  ('model-iphone-air', 'iPhone Air', 'iPhone Air', '', ARRAY['/images/iphone-extra/iphone-air/blue/17air-camera-800x662.jpg', '/images/iphone-extra/iphone-air/white/17air-design3.jpg', '/images/iphone-extra/iphone-air/white/17air-camera2.jpg', '/images/iphone-extra/iphone-air/multi/17air-colors-800x576.jpg', '/images/iphone-extra/iphone-air/uncertain/17air-design2-800x442.jpg']::text[], 6),
  ('model-iphone-17-pro', 'iPhone 17 Pro', 'iPhone 17 Pro', '', ARRAY['/images/iphone-extra/iphone-17-pro/cosmic-orange/17pro-camera2-800x677.jpg', '/images/iphone-extra/iphone-17-pro/cosmic-orange/17pro-camera2-1.jpg', '/images/iphone-extra/iphone-17-pro/grey/17pro-camera-800x687.jpg', '/images/iphone-extra/iphone-17-pro/silver/17pro-design2.jpg', '/images/iphone-extra/iphone-17-pro/multi/17pro-colors.jpg']::text[], 7),
  ('model-iphone-17-pro-max', 'iPhone 17 Pro Max', 'iPhone 17 Pro Max', '', ARRAY['/images/iphone-extra/iphone-17-pro-max/cosmic-orange/17promax-camera2-1.jpg']::text[], 8),
  ('model-iphone-16e', 'iPhone 16e', 'iPhone 16e', '', ARRAY['/images/iphone-extra/iphone-16e/white/Apple-iPhone-16e-Camera.jpg', '/images/iphone-extra/iphone-16e/white/Apple-iPhone-16e-Cam.jpg', '/images/iphone-extra/iphone-16e/white/Apple-iPhone-16e-BackCamera.jpg', '/images/iphone-extra/iphone-16e/multi/Apple-iPhone-16e-Colors.jpg']::text[], 9),
  ('model-iphone-16-pro-max', 'iPhone 16 Pro Max', 'iPhone 16 Pro Max', '', ARRAY['/images/iphone-extra/iphone-16-pro-max/desert-titanium/16promax-camera-1-800x800.jpg', '/images/iphone-extra/iphone-16-pro-max/desert-titanium/16promax-cameracontrol-1-800x740.jpg', '/images/iphone-extra/iphone-16-pro-max/desert-titanium/16promax-design.jpg', '/images/iphone-extra/iphone-16-pro-max/multi/16promax-colors.jpg']::text[], 10),
  ('model-iphone-16-pro', 'iPhone 16 Pro', 'iPhone 16 Pro', '', ARRAY['/images/iphone-extra/iphone-16-pro/desert-titanium/16pro-camera.jpg']::text[], 11),
  ('model-iphone-16', 'iPhone 16', 'iPhone 16', '', ARRAY['/images/iphone-extra/iphone-16/ultramarine/iphone16-design.jpg', '/images/iphone-extra/iphone-16/ultramarine/iphone16-design2.jpg', '/images/iphone-extra/iphone-16/ultramarine/iphone16-camera.jpg', '/images/iphone-extra/iphone-16/ultramarine/iphone16-cameracontroll2.jpg', '/images/iphone-extra/iphone-16/multi/16-colors.jpg']::text[], 12),
  ('model-iphone-15-pro-max', 'iPhone 15 Pro Max', 'iPhone 15 Pro Max', '', ARRAY['/images/iphone-extra/iphone-15-pro-max/natural-titanium/iphone15promax-camera.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/iphone15promax-design2.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/15promax-typec.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/15promax-design.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/15promax-camera-800x586.jpg', '/images/iphone-extra/iphone-15-pro-max/multi/iphone15promax-colors.jpg']::text[], 13),
  ('model-iphone-15-pro', 'iPhone 15 Pro', 'iPhone 15 Pro', '', ARRAY['/images/iphone-extra/iphone-15-pro/natural-titanium/iphone15pro-camera2.jpg', '/images/iphone-extra/iphone-15-pro/black-titanium/15pro-design.jpg', '/images/iphone-extra/iphone-15-pro/black-titanium/15pro-design3.jpg', '/images/iphone-extra/iphone-15-pro/white-titanium/15pro-design2.jpg', '/images/iphone-extra/iphone-15-pro/uncertain/iphone15pro-usbc3.jpg', '/images/iphone-extra/iphone-15-pro/multi/15pro-design4.jpg']::text[], 14),
  ('model-iphone-15-plus', 'iPhone 15 Plus', 'iPhone 15 Plus', '', ARRAY['/images/iphone-extra/iphone-15-plus/pink/iphone15plus-usbc-800x560.jpg', '/images/iphone-extra/iphone-15-plus/pink/iphone15plus-design2.jpg', '/images/iphone-extra/iphone-15-plus/blue/15plus-design.jpg']::text[], 15),
  ('model-iphone-16-plus', 'iPhone 16 Plus', 'iPhone 16 Plus', '', ARRAY['/images/iphone-extra/iphone-16-plus/teal/16plus-design.jpg', '/images/iphone-extra/iphone-16-plus/black/16plus-camera.jpg', '/images/iphone-extra/iphone-16-plus/white/16plus-dimn.jpg', '/images/iphone-extra/iphone-16-plus/multi/16plus-colors.jpg', '/images/iphone-extra/iphone-16-plus/uncertain/16plus-display.jpg']::text[], 16),
  ('model-iphone-15', 'iPhone 15', 'iPhone 15', '', ARRAY['/images/iphone-extra/iphone-15/green/iphone15-dynamicisland.jpg', '/images/iphone-extra/iphone-15/green/iphone15-design3.jpg', '/images/iphone-extra/iphone-15/pink/15-design.jpg', '/images/iphone-extra/iphone-15/multi/iphone15-colors.jpg']::text[], 17),
  ('model-iphone-14-pro-max', 'iPhone 14 Pro Max', 'iPhone 14 Pro Max', '', ARRAY['/images/iphone-extra/iphone-14-pro-max/deep-purple/Apple-iPhone-14-Pro-Max-Camera.jpg', '/images/iphone-extra/iphone-14-pro-max/deep-purple/Apple-iPhone-14-Pro-Max-BackCamera.jpg', '/images/iphone-extra/iphone-14-pro-max/multi/Apple-iPhone-14-Pro-Max-Colors-1.jpg']::text[], 18),
  ('model-iphone-14-pro', 'iPhone 14 Pro', 'iPhone 14 Pro', '', ARRAY['/images/iphone-extra/iphone-14-pro/deep-purple/Apple-iPhone-14-Pro.jpg', '/images/iphone-extra/iphone-14-pro/deep-purple/Apple-iPhone-14-Pro-Back-Camera.jpg', '/images/iphone-extra/iphone-14-pro/deep-purple/Apple-iPhone-14-Pro-Camera.jpg', '/images/iphone-extra/iphone-14-pro/gold/iphone-14-pro-design.jpg', '/images/iphone-extra/iphone-14-pro/silver/iphone-14-pro-camera-800x786.jpg']::text[], 19),
  ('model-iphone-14-plus', 'iPhone 14 Plus', 'iPhone 14 Plus', '', ARRAY['/images/iphone-extra/iphone-14-plus/starlight/Apple-iPhone-14-Plus-Bottom.jpg', '/images/iphone-extra/iphone-14-plus/purple/Apple-iPhone-14-Plus-Camera.jpg', '/images/iphone-extra/iphone-14-plus/midnight/Apple-iPhone-14-Plus-Cam.jpg', '/images/iphone-extra/iphone-14-plus/blue/Apple-iPhone-14-Plus-Back-Camera.jpg', '/images/iphone-extra/iphone-14-plus/multi/Apple-iPhone-14-Plus-Colors.jpg']::text[], 20),
  ('model-iphone-14', 'iPhone 14', 'iPhone 14', '', ARRAY['/images/iphone-extra/iphone-14/purple/Apple-iPhone-14-Camera.jpg', '/images/iphone-extra/iphone-14/uncertain/Apple-iPhone-14-Display.jpg', '/images/iphone-extra/iphone-14/multi/Apple-iPhone-14-Colors.jpg']::text[], 21),
  ('model-iphone-se-2022', 'iPhone SE 2022', 'iPhone SE 2022', '', ARRAY['/images/iphone-extra/iphone-se-2022/starlight/Apple-iPhone-SE-2022-Desgin.jpg', '/images/iphone-extra/iphone-se-2022/starlight/Apple-iPhone-SE-2022-Top.jpg', '/images/iphone-extra/iphone-se-2022/midnight/Apple-iPhone-SE-2022-Camera.jpg', '/images/iphone-extra/iphone-se-2022/red/Apple-iPhone-SE-2022-Cam.jpg', '/images/iphone-extra/iphone-se-2022/multi/Apple-iPhone-SE-2022-Colors.jpg']::text[], 22),
  ('model-iphone-13-pro-max', 'iPhone 13 Pro Max', 'iPhone 13 Pro Max', '', ARRAY['/images/iphone-extra/iphone-13-pro-max/silver/iPhone-13-Pro-Max-Camera.jpg', '/images/iphone-extra/iphone-13-pro-max/sierra-blue/iPhone-13-Pro-Max-Came.jpg', '/images/iphone-extra/iphone-13-pro-max/sierra-blue/iPhone-13-Pro-Max-Cam.jpg', '/images/iphone-extra/iphone-13-pro-max/multi/iPhone-13-Pro-Max-Desgin.jpg', '/images/iphone-extra/iphone-13-pro-max/multi/iphone-13-pro-max-colors.jpg']::text[], 23),
  ('model-iphone-13-pro', 'iPhone 13 Pro', 'iPhone 13 Pro', '', ARRAY['/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Camera.jpg', '/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Came.jpg', '/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Cam.jpg', '/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Battery.jpg', '/images/iphone-extra/iphone-13-pro/multi/iphone-13-pro-colors.jpg']::text[], 24),
  ('model-iphone-13', 'iPhone 13', 'iPhone 13', '', ARRAY['/images/iphone-extra/iphone-13/pink/IPhone-13-Desgin.jpg', '/images/iphone-extra/iphone-13/blue/IPhone-13-Camera.jpg', '/images/iphone-extra/iphone-13/starlight/IPhone-13-Cam.jpg', '/images/iphone-extra/iphone-13/midnight/IPhone-13-Battery.jpg', '/images/iphone-extra/iphone-13/multi/IPhone-13-Colors.jpg']::text[], 25),
  ('model-iphone-13-mini', 'iPhone 13 Mini', 'iPhone 13 Mini', '', ARRAY['/images/iphone-extra/iphone-13-mini/starlight/iPhone-13-mini-BackCam.jpg', '/images/iphone-extra/iphone-13-mini/midnight/iPhone-13-mini-Camera.jpg']::text[], 26),
  ('model-iphone-12-pro', 'iPhone 12 Pro', 'iPhone 12 Pro', '', ARRAY['/images/iphone-extra/iphone-12-pro/pacific-blue/Apple-iPhone-12-Pro-Camera.jpg', '/images/iphone-extra/iphone-12-pro/pacific-blue/12-pro-design.jpg', '/images/iphone-extra/iphone-12-pro/pacific-blue/iPhone-12-Pro-Camera.jpg', '/images/iphone-extra/iphone-12-pro/pacific-blue/12-pro-camera.jpg', '/images/iphone-extra/iphone-12-pro/silver/Apple-iPhone-12-Pro.jpg', '/images/iphone-extra/iphone-12-pro/gold/Apple-iPhone-12-Pro-Desgin.jpg', '/images/iphone-extra/iphone-12-pro/multi/Apple-iPhone-12-Pro-Colors.jpg', '/images/iphone-extra/iphone-12-pro/multi/Apple-iPhone-12-Pro-Color.jpg', '/images/iphone-extra/iphone-12-pro/uncertain/Apple-iPhone-12-Pro-MagSafe.jpg']::text[], 27),
  ('model-iphone-12', 'iPhone 12', 'iPhone 12', '', ARRAY['/images/iphone-extra/iphone-12/white/12-frame.jpg', '/images/iphone-extra/iphone-12/white/12-white.jpg', '/images/iphone-extra/iphone-12/white/12-speaker-800x483.jpg', '/images/iphone-extra/iphone-12/multi/Apple-iPhone-12-Colors.jpg']::text[], 28),
  ('model-iphone-12-pro-max', 'iPhone 12 Pro Max', 'iPhone 12 Pro Max', '', ARRAY['/images/iphone-extra/iphone-12-pro-max/pacific-blue/12pro-max-handson.jpg', '/images/iphone-extra/iphone-12-pro-max/pacific-blue/iPhone-12-Pro-Cam-1.jpg', '/images/iphone-extra/iphone-12-pro-max/pacific-blue/Apple-iPhone-12-Pro-Max-Cam.jpg', '/images/iphone-extra/iphone-12-pro-max/gold/12pro-max-gold.jpg', '/images/iphone-extra/iphone-12-pro-max/multi/Apple-iPhone-12-Pro-Max-Colors.jpg', '/images/iphone-extra/iphone-12-pro-max/multi/Apple-iPhone-12-Pro-Max-Camera.jpg']::text[], 29),
  ('model-iphone-12-mini', 'iPhone 12 Mini', 'iPhone 12 Mini', '', ARRAY['/images/iphone-extra/iphone-12-mini/blue/12-mini-design.jpg', '/images/iphone-extra/iphone-12-mini/black/Apple-iPhone-12-Mini-Cam.jpg']::text[], 30),
  ('model-iphone-se-2020', 'iPhone SE 2020', 'iPhone SE 2020', '', ARRAY['/images/iphone-extra/iphone-se-2020/white/Apple-iPhone-SE-2020-Desgin.jpg', '/images/iphone-extra/iphone-se-2020/red/Apple-iPhone-SE-2020-Battery.jpg', '/images/iphone-extra/iphone-se-2020/red/iPhone-SE-2020-Camera.jpg', '/images/iphone-extra/iphone-se-2020/black/Apple-iPhone-SE-2020-Cam.jpg', '/images/iphone-extra/iphone-se-2020/uncertain/Apple-iPhone-SE-2020-Display.jpg', '/images/iphone-extra/iphone-se-2020/multi/Apple-iPhone-SE-2020-Colors.jpg']::text[], 31),
  ('model-iphone-11-pro', 'iPhone 11 Pro', 'iPhone 11 Pro', '', ARRAY['/images/iphone-extra/iphone-11-pro/midnight-green/iPhone-11-Pro-Camera.jpg', '/images/iphone-extra/iphone-11-pro/midnight-green/iPhone-11-Pro-Back-Camera.jpg', '/images/iphone-extra/iphone-11-pro/midnight-green/Apple-iPhone-11-Pro-Back-Camera.jpg', '/images/iphone-extra/iphone-11-pro/silver/Apple-iPhone-11-Pro-Camera.jpg', '/images/iphone-extra/iphone-11-pro/silver/Apple-iPhone-11-Pro-Max-Battery.jpg', '/images/iphone-extra/iphone-11-pro/multi/Apple-iPhone-11-Pro-Colors.jpg']::text[], 32),
  ('model-iphone-11-pro-max', 'iPhone 11 Pro Max', 'iPhone 11 Pro Max', '', ARRAY['/images/iphone-extra/iphone-11-pro-max/midnight-green/Apple-iPhone-11-Pro-Max-Camera.jpg', '/images/iphone-extra/iphone-11-pro-max/midnight-green/Apple-iPhone-11-Pro-Max-Back-Camera.jpg', '/images/iphone-extra/iphone-11-pro-max/multi/Apple-iPhone-11-Pro-Max-Colors.jpg', '/images/iphone-extra/iphone-11-pro-max/multi/iPhone-11-Pro-Max-Colors.jpg', '/images/iphone-extra/iphone-11-pro-max/multi/iPhone-11-Pro-Max-Color.jpg']::text[], 33),
  ('model-iphone-11', 'iPhone 11', 'iPhone 11', '', ARRAY['/images/iphone-extra/iphone-11/green/Apple-iPhone-11-Camera.jpg', '/images/iphone-extra/iphone-11/green/Apple-iPhone-11-Battery.jpg', '/images/iphone-extra/iphone-11/multi/Apple-iPhone-11-Colors.jpg', '/images/iphone-extra/iphone-11/multi/Apple-iPhone-11-Color.jpg']::text[], 34),
  ('model-iphone-xs', 'iPhone XS', 'iPhone XS', '', ARRAY['/images/iphone-extra/iphone-xs/silver/Back-Apple-iPhone-XS.jpg', '/images/iphone-extra/iphone-xs/multi/xs-colors-1.jpg']::text[], 35),
  ('model-iphone-xs-max', 'iPhone XS Max', 'iPhone XS Max', '', ARRAY['/images/iphone-extra/iphone-xs-max/silver/Camera-Apple-iPhone-XS-Max.jpg']::text[], 36),
  ('model-iphone-xr', 'iPhone XR', 'iPhone XR', '', ARRAY['/images/iphone-extra/iphone-xr/yellow/Notch-iphone-xr.jpg', '/images/iphone-extra/iphone-xr/multi/Colors-Apple-iPhone-XR.jpg', '/images/iphone-extra/iphone-xr/multi/camera-Apple-iPhone-XR.jpg']::text[], 37),
  ('model-iphone-x', 'iPhone X', 'iPhone X', '', ARRAY['/images/iphone-extra/iphone-x/silver/iphone-x-camera.png', '/images/iphone-extra/iphone-x/silver/iphone-x-design.jpg', '/images/iphone-extra/iphone-x/multi/iphone-x-colors.jpg']::text[], 38),
  ('model-iphone-7-plus', 'iPhone 7 Plus', 'iPhone 7 Plus', '', '{}'::text[], 39),
  ('model-iphone-8-plus', 'iPhone 8 Plus', 'iPhone 8 Plus', '', ARRAY['/images/iphone-extra/iphone-8-plus/multi/iphone-8-plus-colors-800x800.jpg']::text[], 40),
  ('model-iphone-8', 'iPhone 8', 'iPhone 8', '', ARRAY['/images/iphone-extra/iphone-8/gold/iphone-8-camera.jpg']::text[], 41),
  ('model-iphone-7', 'iPhone 7', 'iPhone 7', '', '{}'::text[], 42),
  ('model-iphone-6', 'iPhone 6', 'iPhone 6', '', '{}'::text[], 43),
  ('model-iphone-6-plus', 'iPhone 6 Plus', 'iPhone 6 Plus', '', ARRAY['/images/iphone-extra/iphone-6-plus/silver/iphone-6-plus-cam.jpg']::text[], 44),
  ('model-iphone-6s', 'iPhone 6s', 'iPhone 6s', '', ARRAY['/images/iphone-extra/iphone-6s/rose-gold/iphone6scamera-800x595.jpg', '/images/iphone-extra/iphone-6s/rose-gold/910201511527AM_635_apple_iphone_6s.jpeg']::text[], 45),
  ('model-iphone-6s-plus', 'iPhone 6s Plus', 'iPhone 6s Plus', '', ARRAY['/images/iphone-extra/iphone-6s-plus/silver/iphone6s-plus-silver-select-2015-1-800x630.jpg', '/images/iphone-extra/iphone-6s-plus/multi/iphone-6s-lineup.jpg']::text[], 46),
  ('model-iphone-5s', 'iPhone 5s', 'iPhone 5s', '', ARRAY['/images/iphone-extra/iphone-5s/silver/iphone5s-gallery4-2013_3c70-800x600.jpg', '/images/iphone-extra/iphone-5s/multi/iphone5s-gallery2-2013_6fff-800x600.jpg']::text[], 47)
)
INSERT INTO public.products (
  slug, name, model, color, images, image_url, category, category_id,
  price, price_on_inquiry, price_hidden, condition, network,
  is_tax_exempt, is_featured, storage, storage_size,
  in_stock, stock_quantity, is_visible, is_available, display_order
)
SELECT
  s.slug, s.name, s.model, s.color, s.images, s.images[1], 'iphone',
  (SELECT id FROM public.categories WHERE slug = 'iphone'),
  NULL, true, false, NULL, NULL,
  NULL, false, '', NULL,
  false, 0, true, true, s.ord
FROM seed s
ON CONFLICT (slug) DO NOTHING;

-- --------------------------------------------------------------------------
-- 8. Pre-COMMIT assertion gate: any drift raises and the whole
--    transaction rolls back — a half-reconciled production is worse
--    than an untouched one. Assertions are scoped so legitimate
--    owner edits after the first apply do not block a re-run:
--    pricing a model (with or without the quote-only flag, a state
--    the code supports), adding photos, adding a model row, or a
--    WhatsApp number in another format passes with at most a
--    WARNING; a missing seeded model, a duplicated active
--    knowledge intent, or a new table without RLS / without its
--    app_access policy for boox_app fails. On a first apply against
--    the exported state the exact expectations are 47 model rows,
--    164 photos, 0 priced rows (verification block at end of file).
-- --------------------------------------------------------------------------
DO $$
DECLARE
  model_rows INTEGER;
  photo_count INTEGER;
  bad_quote_rows INTEGER;
  dup_intents INTEGER;
  rls_missing INTEGER;
  whatsapp TEXT;
BEGIN
  SELECT count(*),
         COALESCE(sum(COALESCE(array_length(images, 1), 0)), 0),
         count(*) FILTER (WHERE price IS NOT NULL AND price_on_inquiry)
    INTO model_rows, photo_count, bad_quote_rows
    FROM public.products
   WHERE slug LIKE 'model-%';
  IF model_rows < 47 THEN
    RAISE EXCEPTION 'assertion failed: % model rows, expected at least 47', model_rows;
  END IF;
  IF photo_count < 164 THEN
    RAISE EXCEPTION 'assertion failed: % model photos, expected at least 164', photo_count;
  END IF;
  IF bad_quote_rows > 0 THEN
    -- Legitimate owner state (price entered, quote-only kept):
    -- warn, never block a re-run over it.
    RAISE WARNING '% model rows priced while quote-only (owner state, kept)', bad_quote_rows;
  END IF;

  SELECT count(*) INTO dup_intents FROM (
    SELECT intent FROM public.support_knowledge
     WHERE is_active GROUP BY intent HAVING count(*) > 1
  ) d;
  IF dup_intents > 0 THEN
    RAISE EXCEPTION 'assertion failed: % duplicated active knowledge intents', dup_intents;
  END IF;

  SELECT count(*) INTO rls_missing
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r'
     AND c.relname IN ('maintenance_requests', 'trade_requests', 'shops',
                       'smart_invoice_data', 'filter_definitions',
                       'homepage_sections')
     AND NOT c.relrowsecurity;
  IF rls_missing > 0 THEN
    RAISE EXCEPTION 'assertion failed: % new tables without RLS', rls_missing;
  END IF;

  -- Policy shape, not just RLS flag: each new table must carry the
  -- app_access policy FOR ALL to boox_app. A pre-existing same-name
  -- policy of another shape (section 5 skips creating it) fails
  -- here instead of silently breaking inserts later.
  SELECT 6 - count(*) INTO rls_missing
    FROM pg_policies
   WHERE schemaname = 'public' AND policyname = 'app_access'
     AND tablename IN ('maintenance_requests', 'trade_requests', 'shops',
                       'smart_invoice_data', 'filter_definitions',
                       'homepage_sections')
     AND cmd = 'ALL' AND 'boox_app' = ANY (roles);
  IF rls_missing > 0 THEN
    RAISE EXCEPTION 'assertion failed: % new tables without app_access ALL policy for boox_app', rls_missing;
  END IF;

  SELECT value ->> 'whatsapp_number' INTO whatsapp
    FROM public.site_settings WHERE "key" = 'site_config';
  IF whatsapp IS NOT NULL AND whatsapp !~ '^201[0-9]{9}$' THEN
    RAISE WARNING 'whatsapp_number % is not international format 201xxxxxxxxx (owner setting, kept)', whatsapp;
  END IF;
END $$;

COMMIT;

-- ============================================================================
-- OWNER STEP — admin identity (NOT done by this file, on purpose).
-- admin_users is empty in production and this file invents no
-- identity. Admin access (src/lib/auth/admin.ts) requires ALL of:
--   1. a Neon Managed Auth user (email + password the owner chooses),
--   2. a shops row (name, slug, owner_email = that email, active),
--   3. an admin_users row with user_id = the Neon Auth user id,
--      email, shop_id = the shops row, is_active = true.
-- PREFERRED path — manual, no public registration window at all:
-- the owner creates his Neon Auth user through the normal sign-up,
-- then the three rows are inserted with his real values (template
-- below). ALLOW_ADMIN_REGISTRATION stays not-'true' throughout
-- (gate G1 verified that before this file ran).
--
-- Register-flow alternative — DANGER, use only if the manual path
-- is impossible: while ALLOW_ADMIN_REGISTRATION=true, ANYONE on the
-- internet can register a shop and become an admin over the whole
-- store (no table is shop-scoped). If it is used at all:
--   a. Set ALLOW_ADMIN_REGISTRATION=true in Vercel Production and
--      redeploy; keep the window to minutes, owner at the keyboard.
--   b. Owner registers once at /auth/register with his own email
--      and a password he chooses (never shared in chat).
--   c. Immediately set ALLOW_ADMIN_REGISTRATION=false (or remove
--      it) and redeploy.
--   d. Verify exactly one row each, and treat anything more as an
--      incident to investigate before using the admin:
--        SELECT count(*) FROM public.shops;        -- expect 1
--        SELECT count(*) FROM public.admin_users;  -- expect 1
--   e. Sign in at /admin/login and verify.
-- Manual SQL template (only with real values from Neon Auth):
--   INSERT INTO public.shops (name, slug, owner_email)
--   VALUES ('<shop name>', '<shop slug>', '<owner email>')
--   RETURNING id;
--   INSERT INTO public.smart_invoice_data (id) VALUES ('<shop id>');
--   INSERT INTO public.admin_users (user_id, email, shop_id)
--   VALUES ('<neon auth user id>', '<owner email>', '<shop id>');
--
-- Verification after applying (first apply against the exported
-- state; then a live chat POST must return persisted:true):
--   -- expect 47 / 164 / 0
--   SELECT count(*) AS model_rows,
--          sum(COALESCE(array_length(images,1),0)) AS photos,
--          count(*) FILTER (WHERE price IS NOT NULL) AS priced
--     FROM public.products WHERE slug LIKE 'model-%';
--   -- expect the G2 intents plus only the missing seed intents,
--   -- originals byte-identical, no duplicated active intent
--   SELECT intent, is_active FROM public.support_knowledge
--    ORDER BY intent;
--   -- expect site_config with whatsapp_number 201113614021
--   SELECT "key", value ->> 'whatsapp_number' AS whatsapp
--     FROM public.site_settings;
--   -- expect 27 tables, RLS on all, app_access policy on all
--   SELECT count(*) FROM pg_class c
--     JOIN pg_namespace n ON n.oid = c.relnamespace
--    WHERE n.nspname = 'public' AND c.relkind = 'r'
--      AND c.relrowsecurity;
--   SELECT count(*) FROM pg_policies
--    WHERE schemaname = 'public' AND policyname = 'app_access';
--   -- expect INSERT on support_conversations/support_proposals
--   SELECT table_name, privilege_type
--     FROM information_schema.role_table_grants
--    WHERE grantee = 'boox_app' AND table_name LIKE 'support_%'
--    ORDER BY 1, 2;
--   -- expect 0 (backfill complete) and NULL defaults (unknown
--   -- condition/tax must not be invented by a default)
--   SELECT count(*) FROM public.admin_activity_log
--    WHERE performed_at IS NULL;
--   SELECT column_name, column_default, is_nullable
--     FROM information_schema.columns
--    WHERE table_schema = 'public' AND table_name = 'products'
--      AND column_name IN ('condition', 'is_tax_exempt');
-- ============================================================================
