-- ============================================================
-- Boox Store — 0003: security hardening (schema)
-- REVIEWED 2026-11-29. NOT RUN ON LIVE NEON — run in the Neon SQL
-- Editor after review, like 0001/0002. Idempotent: every step guards
-- on the catalog, so re-running is safe.
--
-- What this does (all additive / constraint tightening, no data loss):
--  1. shops.owner_email UNIQUE — the admin identity join
--     (shops.owner_email = admin_users.email) assumes 1:1; without it
--     two shops could share one email and the join returns an
--     arbitrary one. Live has 0 shops today (verified 2026-11-29),
--     so the constraint applies cleanly.
--  2. admin_users.shop_id FK + backfill from the email join, then
--     NOT NULL only when no NULL remains. The code (lib/auth/admin.ts)
--     prefers shop_id and falls back to the email join; the register
--     flow sets shop_id directly. DEPLOY ORDER: run this file on live
--     Neon BEFORE deploying the code that inserts shop_id, or the
--     register insert fails on the missing column.
--  3. DROP admin_users.password_hash — dead column, always NULL (auth
--     is Neon Managed). Nothing in src/ reads it. Removing it closes
--     the "someone stores passwords here later" hole.
--  4. support_knowledge partial UNIQUE on (intent) WHERE is_active —
--     duplicate active intents would make the brain's answer ambiguous.
--  5. leads.status DEFAULT 'new' (was nullable, no default).
--  6. shops.slug CHECK (slug ~ '^[a-z0-9-]+$') — the format was
--     enforced only in app code (register route).
--
-- What this does NOT do (owner steps, see below):
--  - Least-privilege DB role + RLS. The app still connects with a
--    single DATABASE_URL. Creating the app role needs a vault
--    password, and RLS policies need a design decision (separate
--    app/admin roles vs session vars). Template + instructions are in
--    the comment block at the end of this file. Do NOT run that block
--    as-is.
-- ============================================================

-- 1. shops.owner_email UNIQUE, case-insensitive — the admin identity
--    join (LOWER(shops.owner_email) = LOWER(admin_users.email)) assumes
--    1:1; a plain UNIQUE on TEXT is case-sensitive, so 'A@x' and 'a@x'
--    would both pass it and make the join ambiguous. A unique index on
--    LOWER() closes that. Live has 0 shops today (verified 2026-11-29),
--    so it applies cleanly. Same treatment for admin_users.email.
CREATE UNIQUE INDEX IF NOT EXISTS idx_shops_owner_email_lower
  ON public.shops (LOWER(owner_email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email_lower
  ON public.admin_users (LOWER(email));

-- 2. admin_users.shop_id FK + backfill + NOT NULL when clean
ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS shop_id UUID REFERENCES public.shops (id) ON DELETE CASCADE;

UPDATE public.admin_users au
SET shop_id = s.id
FROM public.shops s
WHERE au.shop_id IS NULL
  AND LOWER(s.owner_email) = LOWER(au.email);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_users WHERE shop_id IS NULL) THEN
    ALTER TABLE public.admin_users ALTER COLUMN shop_id SET NOT NULL;
  END IF;
END $$;

-- 3. Drop the dead password_hash column
ALTER TABLE public.admin_users DROP COLUMN IF EXISTS password_hash;

-- 4. One active knowledge row per intent
CREATE UNIQUE INDEX IF NOT EXISTS idx_support_knowledge_intent_unique
  ON public.support_knowledge (intent) WHERE is_active;

-- 5. leads.status default
ALTER TABLE public.leads ALTER COLUMN status SET DEFAULT 'new';

-- 6. shops.slug format CHECK
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'shops_slug_format_check'
  ) THEN
    ALTER TABLE public.shops
      ADD CONSTRAINT shops_slug_format_check CHECK (slug ~ '^[a-z0-9-]+$');
  END IF;
END $$;

-- ============================================================
-- OWNER STEPS — NOT RUN BY THIS FILE (read before executing)
-- ------------------------------------------------------------
-- A. Least-privilege app role. Run as the Neon owner, with the
--    password taken from the vault (never commit it):
--
--    CREATE ROLE boox_app LOGIN PASSWORD '<FROM_VAULT>';
--    REVOKE ALL ON SCHEMA public FROM boox_app;
--    GRANT USAGE ON SCHEMA public TO boox_app;
--    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO boox_app;
--    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO boox_app;
--    REVOKE CREATE ON SCHEMA public FROM boox_app;
--    ALTER ROLE boox_app SET statement_timeout = '5s';
--    ALTER ROLE boox_app SET lock_timeout = '2s';
--
--    Then point DATABASE_URL at boox_app (keep DDL to a separate
--    migration role). Until then the web app holds full DDL rights.
--
-- B. Row Level Security. Neon/Postgres 18 supports RLS natively, but
--    enabling it without policies locks the app out — it needs a
--    design decision first (separate app/admin roles, or SET LOCAL
--    session vars per request). Do not enable RLS until that design
--    is written and reviewed. The API-route guards are the access
--    control until then.
-- ============================================================
