# Boox Store — Migration Supabase → Neon (PLAN ONLY, 2026-11-25)

Status: Step 1 DONE 2026-11-25 ~13:53 EET — Neon project boox-store created
(Project ID still-grass-94993985, AWS EU Central 1 Frankfurt, Postgres 18,
Free, DB neondb, branch br-royal-firefly-bg6xem88, pooled host
ep-flat-hill-bgkt4ax1-pooler.c-9.eu-central-1.aws.neon.tech).
No code edited, no data moved, no Supabase project deleted.
Claude connection DONE 2026-11-25 ~13:56 EET: user approved second OAuth
consent 13:55 EET; Neon Connector Connected + Verified in claude.ai, enabled
in Boox chat. Scope set One project + Read only on first consent; all 52
tools in Claude show Needs approval per use, none used. Claude free usage
paused until 6:10 PM — cannot use Neon until then.

## Decision (2026-11-25 ~13:49 EET)
- Boox Store moves to Neon (serverless Postgres, free).
- Supabase stays for KING ERP only (prod + king-erp-staging = the 2 free slots).
- This permanently frees the Supabase slot Boox occupied. Note: Boox Supabase
  project jwjpsfaqohftsytdceoz is currently PAUSED for the KING ERP staging
  work (2026-11-25 13:36–13:41 EET) — the live store's data features are down
  until Boox is resumed OR migrated. Migration removes the need to resume it.

## Why Neon is good/fast for Boox — verified
- Same engine: Postgres, so the same tables/SQL move across. Supabase free
  pauses after 1 week idle and needs manual resume; Neon scales to zero
  after 5 min idle and wakes automatically in a few hundred ms on next query.
- Free (Nov 2026, neon.com): 100 projects, 1 GB storage/project (20 GB total),
  100 CU-hours/project/month, autoscale up to 2 CU (~8 GB RAM), 5 GB egress,
  no credit card. Running out of CU-hours suspends compute until next month —
  data is NOT deleted.
- Honest limit: first request after 5 min idle has a cold start (~300–500 ms).
  For a low-traffic shop this is fine; it is not a manual pause.
- `pg` ^8.20.0 is ALREADY in boox-store package.json dependencies — the
  driver Neon needs is present.

## What Boox uses in Supabase today (from code audit 2026-11-25)
Tables referenced in src/ (count = .from('...') occurrences):
products (20), categories (10), trade_requests (5), shops (5),
maintenance_requests (5), filter_definitions (5), site_settings (4),
orders (4), leads (4), admin_users (4), admin_activity_log (4),
homepage_sections (3), smart_invoice_data (2), reservations (1),
dashboard_stats (1), customer_sessions (1), callback_requests (1),
plus product_images via select('*, product_images(*)').
Auth: Supabase Auth — signInWithPassword in LoginForm + sign-in route,
getUser in middleware + lib/auth/admin.ts, admin check against admin_users.
Repo has only a partial schema file: supabase/migrations/20240409000000_schema.sql
(47 lines, products + store_settings only) — NOT the full live schema.
The full schema must be exported from the live Supabase project (pg_dump),
not reconstructed from this file.

## Migration steps (one at a time, each verified, each approved)
1. Create Neon project `boox-store` (free) + get DATABASE_URL (pooled).
   Owner creates it in Neon dashboard OR approves cloud-browser creation.
   No card needed.
2. Export live Boox schema + data from Supabase (pg_dump, read-only),
   after RESUMING the paused Boox project (needed to dump it).
   Verify row counts per table before/after.
   SKIPPED per user 2026-11-29 16:03 EET («الموقع القديم مكنش عليه شغل
   اصلا» — the old site had no real work/data): NO dump, NO resume needed.
   Fresh schema on Neon instead, built from the code audit (tables listed
   below) + the repo's partial schema file.
   SCHEMA BUILT + VERIFIED 2026-11-29 16:07 EET: neon/0001_init.sql
   (492 lines, 18 tables, 24 indexes, 8 updated_at triggers, pg_trgm)
   ran in the Neon SQL Editor — 63 statements, 255ms, zero errors;
   verification: 18 tables, all 0 rows except dashboard_stats = 1 (seed).
   Professional + fast per user 16:04 EET: FKs with CASCADE/SET NULL, CHECKs
   (prices >= 0, battery 0–100, status/condition enums), NUMERIC(12,2) money,
   partial featured index, trigram GIN on products.name.
3. Import dump into Neon, verify tables + row counts match.
4. Replace data layer in a draft branch (NOT main):
   - Add `src/lib/db.ts` using `pg` Pool with DATABASE_URL. DONE 2026-11-29
     16:14 EET (lazy pool; tsc + build pass).
   - Rewrite `src/lib/supabase/queries.ts` to SQL (getProducts, getProductBySlug,
     getCategories, getFilterDefinitions, getHomepageSections, createLead,
     getFeaturedProducts, getNewArrivals). DONE 2026-11-29 16:14 EET
     (same return shapes incl. nested product_images; tsc + build pass).
   - Auth setup DONE 2026-11-29 16:14 EET: Managed Better Auth enabled in
     the Neon Console (neon_auth schema, 9 tables; email+password on);
     `@neondatabase/auth` 0.7.0-beta + `@neondatabase/serverless` installed
     with --legacy-peer-deps (Next 16 peer vs repo Next 15 — verified the
     package uses only stable Next 15 APIs); `src/lib/auth/server.ts`
     (lazy createNeonAuth) + `src/lib/auth/client.ts` +
     `src/app/api/auth/[...path]/route.ts` added; `.env.example` updated
     (DATABASE_URL, NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET — keys only).
     Cookie secret was not shown in the console — resolve at deploy time.
   - Rewrite ~30 API routes under src/app/api/ from supabase-js to SQL,
     one group at a time (products → categories → orders/leads/maintenance →
     admin). Keep the same response shapes so the frontend does not change.
     DONE 2026-11-29 16:52 EET (subagent, parent-verified): all 4 groups —
     public read, public write + 5 new routes (callbacks, reservations,
     customer-sessions, uploads, track), admin routes, auth routes + proxy +
     login; each group tsc + build exit 0; final parent re-run tsc + build
     exit 0. Shared helpers added (api-helpers, sql-helpers ConditionBuilder,
     client-uploads); no `any` in converted files; response shapes preserved
     (products GET verified vs HEAD). Known limits: sign-in/out go through the
     app's own /api/auth/* handler via self-fetch (server API sets no cookies);
     register orphan-user edge if the final admin_users insert fails; uploads
     go to disk under public/images/ (fails on read-only serverless — durable
     object storage still pending; must also support VIDEO uploads — files in
     object storage, DB holds metadata only); invoice-dashboard.html (7,996 lines,
     hardcoded OTHER Supabase project) left unconverted — needs its own effort.
   - Auth: replace Supabase Auth with Neon Managed Better Auth (free, 60k MAU)
     OR a simple session table + bcrypt for the single owner admin.
     DECIDED 2026-11-29 16:08 EET: Neon Managed Better Auth.
     ENABLED 2026-11-29 16:11 EET in the Neon Console (email+password on;
     neon_auth schema, 9 tables). BLOCKER: @neondatabase/auth needs
     Next >= 16 (all versions incl. 0.1.0-beta.21); repo is Next 15.5.15.
     RESOLVED 2026-11-29 16:18 EET by upgrading Next to 16 (user order):
     official codemod + manual review, Next 16.4.6, React 19.3.1; clean
     npm install (no legacy flag); tsc + build pass with zero warnings.
     (The earlier --legacy-peer-deps install was verified safe by source
     inspection, but is now obsolete.) Upgrade notes: src/middleware.ts →
     src/proxy.ts (export MUST be named `proxy`); duplicate root
     middleware.ts removed (kept the src/ one); `lint` script removed
     (`next lint` is gone in 16); next.config.ts untouched
     (experimental.serverActions accepted, no webpack key).
   - Storage: none needed for v1 — product photos are in public/images/.
     Proof screenshots (payment) can go to Vercel Blob / R2 later if needed.
   - Remove @supabase/ssr + @supabase/supabase-js only after all routes pass.
    DONE 2026-11-29 16:52 EET (parent): 7 dead files deleted from
    src/lib/supabase/ (only queries.ts remains — the live SQL data layer);
    packages uninstalled; tsc + build exit 0 after removal; no 'supabase'
    left in package.json.
5. Local build + test: `npm run build`, catalog loads, product page, admin
   login, lead/order/maintenance submit, availability toggle.
   BUILD PASSES (parent-verified 2026-11-29 16:52 EET, tsc + build exit 0).
   Live testing still pending — needs DATABASE_URL + auth env in the
   environment; sign-in cookie flow, register end-to-end, uploads,
   /api/track polling not live-verified yet.
6. Deploy preview on Vercel with Neon DATABASE_URL, test live, then switch
   production env vars. Keep Supabase project paused (NOT deleted) for 2 weeks
   as rollback, then delete only on explicit approval.
   PR to main: OPENED 2026-11-29 ~17:26 EET — PR #13 (https://github.com/YehiaHelal-pix/boox-store/pull/13), boox-store-2 → main, open, not draft. Push a8e30528 (68 files) + 9 delete commits, head cdd72224. NOT merged — merge needs explicit approval + green build check.

## Risks / open questions
- RLS policies in Supabase do NOT transfer — access control must be enforced
  in the API routes (admin-only server checks), not in the DB.
- Realtime: Boox does not use Supabase Realtime for the storefront (verified:
  no realtime subscription in src/) — no loss.
- Admin passwords: Supabase Auth password hashes cannot be exported — the
  owner will set a new admin password once on Neon Auth. Plan for that.
- The paused Boox project must be resumed once to dump it; that needs the
  staging project paused first (2-project limit) OR the dump done after
  staging work finishes. Sequence to confirm with user.

## What is NOT in this migration
- No KING ERP change. No Supabase deletion. No merge, no deploy to production
  without a separate approval after the preview passes.
