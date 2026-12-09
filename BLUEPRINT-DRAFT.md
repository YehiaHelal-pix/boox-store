# Boox Store — Master Architecture & Experience Blueprint (DRAFT)

> **DRAFT — DO NOT TREAT AS FINAL.** Prepared 2026-11-30 while the Claude
> design finishes. The full Blueprint is written only after the owner's final
> verdict on the design (his standing frontend-approval gate: no frontend is
> approved until Claude finishes COMPLETELY + his explicit verdict). Nothing
> in this draft authorizes implementation, push, merge, or deploy.

- Repo: `YehiaHelal-pix/boox-store`, branch `boox-store-2`, local HEAD `6525427`
- Stack: Next.js 16.4.6, React 19.3.1, TypeScript, Tailwind v4, Neon Postgres
  (EU Central 1, project `still-grass-94993985`, DB `neondb`), Managed Better
  Auth (Neon), `pg` 8.20.0, Zustand, framer-motion 11.18.2
- Working tree state at draft time: DIRTY — 94 tracked files changed
  (8,804 insertions / 19,192 deletions) + untracked migration/AI/security
  files. See §7 (commit/push plan). PR #13 (migration) is OPEN, not merged.
- Verification at draft time: `npx tsc --noEmit` exit 0;
  `npm run build` exit 0 (incl. `ƒ Proxy (Middleware)`). Both run
  2026-11-30 after deleting the dead seed script `scratch/seed_apple_35w.js`.

## 1. Architecture summary

### 1.1 Layers (one place per concern — repo AGENTS.md bar)

| Layer | Files | Notes |
|---|---|---|
| DB access | `src/lib/db.ts` (lazy `pg` Pool, max 10), `src/lib/sql-helpers.ts` (table allowlist, validated ORDER BY/LIMIT) | All queries parameterized; no SQL injection found in audit |
| Data layer | `src/lib/supabase/queries.ts` (live SQL layer — historical name only), `src/lib/products.ts`, `src/lib/admin-products.ts`, `src/lib/admin-activity.ts` | Same return shapes as before the migration |
| Auth | `src/lib/auth/server.ts` (lazy `getAuth()`/`getSession()`), `src/lib/auth/client.ts`, `src/lib/auth/admin.ts`, `src/app/api/auth/[...path]/route.ts` | Neon Managed Better Auth; cookie secret ≥ 32 chars required; `getSession()` fail-soft so builds pass with no env vars |
| API | 44 `route.ts` files under `src/app/api/` | All 26 original routes converted to SQL + 5 new routes (callbacks, reservations, customer-sessions, uploads, track) + 11 admin support routes + 2 customer support routes |
| AI support | `src/lib/support/` (brain, intents, entities, guardrails, normalize, queries, replies, validation, admin-guard, client) + `src/app/support/` + `src/components/support/SupportChat.tsx` | In-house deterministic brain — no external AI provider; reads live Neon data; admin-approved learning only; never invents price/stock/promise/date |
| Security | `src/lib/rate-limit.ts` (per-IP sliding window, fail-open), `src/lib/session-cookie.ts` (HMAC-SHA256 `boox_session`, HttpOnly), `src/proxy.ts` (auth gate, export must be named `proxy`), `vercel.json` (CSP + HSTS + Permissions-Policy) | Hardening rounds 1+2 done + independently reviewed (no CRITICAL/HIGH); see §5 |
| Uploads | `src/app/api/uploads/route.ts`, `src/lib/uploads.ts`, `src/lib/client-uploads.ts` | Magic-byte type check, 5 MB/file, 5 files/request, subdir allowlist; lands on **disk** under `public/images/` — object storage still pending (owner decision) |
| Admin | `src/app/admin/*` pages + `src/app/api/admin/*` routes + `src/components/admin/AdminShell.tsx` | **Current state contradicts the locked rule**: the admin is still inside this repo. The separate password-protected admin site is a design/implementation-stage decision, NOT yet executed. The migration converted routes 1:1 without redesigning this. |

### 1.2 Database (Neon, live — migrations already run)

- `neon/0001_init.sql` (492 lines, 18 tables, 24 indexes, 8 triggers, pg_trgm)
  — ran on live Neon 2026-11-29, 63 statements, 255 ms, zero errors.
- `neon/0002_chat_system.sql` (11,020 B, 5 support tables + 5 seed knowledge
  rows) — ran on live Neon 2026-11-29 ~17:45 EET, 21 statements, 187 ms.
- `neon/0003_security_hardening.sql` (shop_id FK + backfill, LOWER() unique
  indexes, drop `password_hash`, knowledge intent UNIQUE, leads default,
  slug CHECK) — ran on live Neon 2026-11-29 ~23:03 EET, 9 statements,
  160 ms. **Deploy order: 0003 must run BEFORE deploying the hardened code
  (register inserts shop_id) — already satisfied on live Neon.**
- No RLS, no least-privilege DB role yet (single privileged `DATABASE_URL`).
  Role/GRANT template is in the 0003 comments; RLS needs a policy-design
  decision first. Both are owner decisions (§6).

### 1.3 Locked design tokens (from the Claude boards — to be applied in code)

- Midnight `#050507`, counter `#121216`, titanium `#F5F5F7`, steel
  `#9A9AA3`, apple red `#FF3B30` (price/primary CTA only), WhatsApp
  `#25D366` (WhatsApp only).
- Alexandria 800/900 headlines + IBM Plex Sans Arabic 400/500/700 body.
- Motion: transform/opacity only for daily motion, max 2 simultaneous,
  `prefers-reduced-motion` respected; **GSAP for cinematic scroll scenes**
  (decided 2026-11-29). **GSAP is NOT installed yet** (not in package.json
  or the lockfile) — install at implementation time.
- Zero emoji; one professional SVG line-icon set; iPad-style squircle
  contact/social icons (smoky neon glow on social icons only).
- Dark + light theme with toggle; full Arabic + English, RTL/LTR, language
  switcher is a letter icon («ع» / «E»).
- Dual pricing: NEW devices show price upfront; USED («كسر زيرو») = «اطلب
  عرض سعر» via the admin-reply loop. Prices are the owner's alone — never
  set, invented, or asked for by yoyo; he enters them in admin himself.
- Two condition grades only: «جديد» and «كسر زيرو» (the 4-grade UI is
  rejected). Unavailable product = nothing written, only a faded photo;
  tap opens the «نبّهني لما يتوفر» waitlist.
- Original neon logo only (`public/assets/boox-store-logo-neon.png`).
  **OPEN BUG (audit §X-1, still true 2026-11-30):** the code references
  `/assets/boox-logo-outline.png` in 7 places (`src/app/layout.tsx:49`,
  `src/app/services/page.tsx:227`, `src/components/Contact.tsx:122`,
  `src/components/Hero.tsx:131`, `src/components/Navbar.tsx:96`,
  `src/components/products/ProductsCatalog.tsx:320`,
  `src/components/ui/FooterV2.tsx:35`) + `public/manifest.json` ×2, but
  that file **does not exist** in `public/assets/` (only `boox-logo.jpg`,
  `boox-logo-white.png`, `boox-store-logo-neon.png`). Fix at implementation:
  repoint the 7 refs + manifest to the neon logo (or ship the file at that
  path). Every page's logo + PWA icons are broken until then.
- No legal disclaimer anywhere in the site UI. No admin link anywhere in
  the store UI.

## 2. Design boards — status at draft time

| Account | Work | Status |
|---|---|---|
| Acct 1 (ym924190) — homepage + unification | Stage 1 homepage DONE (msg 54). Unification SENT 2026-11-29 15:12 EET (msg 55); reply 60 paused — Continue pressed 12:52 EET 2026-11-30, Claude only re-read files, no artifact change; free usage returns **5:50 PM EET 2026-11-30**, Continue run set 17:52 EET. | IN PROGRESS |
| Acct 1 Stage 2 — flagship creativity | Glassy filter-morph + cinematic homepage scene (GSAP) + rhyme line + **frosted glass on floating layers only** (strong frost, lightweight, decided 2026-11-30). Gated on the rhyme pick (unanswered) + unification. | PENDING |
| Acct 2 (yehiahelal984) — model page + trust | Stages 1–3 ALL DONE: model page, Device Passport (demo data, «بيانات تجريبية» badge), verified reviews, compare, smart matching, real stock, cases page, red-use fix, instant AI reply on «اطلب عرض سعر». Artifact `FmjvRm8B8zAn7GYd8KgpWy`. | DONE |
| Acct 2 — admin + accounts (Acct 3's Stage 3, by owner decision 2026-11-29) | PARTIAL 2026-11-29 ~23:36 EET: new artifact `8857efbd-…` — customer + admin login screens verified; sections behind login (support inbox, AI admin, knowledge editor, learning proposals, «أجهزتي», profile, settings, business modules) NOT verified. Reply 36 paused; resume blocked on owner sign-in as yehiahelal984 in profile «Claude 2» AFTER Acct 1 unification finishes. | BLOCKED (owner sign-in) |
| Acct 3 (ym930623) — services + payment | Stage 2 payment completion DONE 2026-11-29. **Motion upgrade DONE 2026-11-30 ~13:23 EET** (msg 19/20, no pause): services page «طلباتك» now 4 GSAP scroll-synced scenes (maintenance teardown, activation lock 3 stages, trade-in, delivery from منشأة القناطر) on artifact `Cy73MCA86PQmu1VVbiqogS`; English complete; iPad-style contact icons; tested AR/EN dark/light + 390px mobile. | DONE |
| Acct 3 — Activation Lock wording | **CORRECTED by owner 2026-11-30 14:14 EET: NO explanation at all** — title only + one formal line. Draft shown to him: EN «Activation Lock Removal» + «An official service from Boox Store.» / AR «إزالة قفل التنشيط» + «خدمة رسمية من بوكس ستور.» Needs his approval, then send to Acct 3 after its usage resets **6:10 PM EET 2026-11-30**. This supersedes the explanatory headline + small print approved 2026-11-28. | PENDING (owner approval) |
| Acct 3 — installments page | Gated on real installment terms from the owner (banks, durations, down payment %). Mechanism decided: admin-entered calculator, customer calculates on site; page is motion graphics too. | BLOCKED (owner data) |

Design sources in repo: `unification-package/` (acct2 model-page HTML
419 KB, acct2 DESIGN-PLAN 66 KB, acct3 payment-service HTML 3.6 MB,
acct3 project ZIP 694 KB, neon logo), `DESIGN-PLAN.md`,
`INCOMPLETE-PAGES.md` (pre-migration page audit — see §3 note),
`CLAUDE-THREE-ACCOUNTS.md` (coordination sheet).

## 3. Page inventory with status

Storefront pages (`src/app/`, 21 `page.tsx` files total incl. admin/auth).
Status below is **code state**, not design state — the redesign has not been
applied to code yet. The pre-migration audit `INCOMPLETE-PAGES.md` (2026-11-24/25)
is the last full page audit; most of its findings still stand (neon theme,
fake ratings, missing logo file) because the frontend was never rebuilt.

| Page | Route | Code status | Design status |
|---|---|---|---|
| Homepage | `/` | Partial (hero, pills, grid, services strip, contact) | Acct 1 Stage 1 DONE; Stage 2 flagship pending |
| Catalog | `/products` | Partial (closest to complete; URL-state filters) | Covered by Acct 1 homepage + Acct 2 model page |
| Product detail | `/products/[id]` | Partial | Acct 2 model page DONE (design) |
| Compare | `/compare` | Exists | Acct 2 compare DONE (design, 2–3 devices) |
| Services | `/services` | Partial | Acct 3 DONE (4 GSAP scenes, design) |
| Support chat | `/support` | **New — AI system v1** (`SupportChat.tsx`, AR/EN, 30s polling) | Designed with the AI system; needs live test |
| Share invoice | `/share/invoice` | Exists | Unchanged by design work |
| Auth | `/auth/login`, `/auth/sign-in`, `/auth/register`, `/auth/forbidden`, `/auth/logout` | Converted to Neon; register gated OFF by default (`ALLOW_ADMIN_REGISTRATION`) | Login by name + phone + 4-digit password designed in Acct 2 admin artifact |
| Admin (in-repo) | `/admin/*` (dashboard, products, categories, filters, homepage, leads, accounts, login) | Converted to Neon; layout role-gated (round 2) | Separate admin site designed (Acct 1 admin artifact 14 boards + Acct 2 admin/accounts artifact); **the in-repo admin is NOT the design — the split is an implementation-stage decision** |

API routes: 44 `route.ts` files (see §1.1). All converted to SQL and
parent-verified (tsc + build green). Live verification still pending env vars.

## 4. Implementation order (after the owner's final verdict)

1. **Merge PR #12** (photos, `add/iphone-official-photos` → `boox-store-2`)
   — Codex Task 1; the implementation needs the 46 official photos.
2. **Land the backend** — commit + push the uncommitted work per §7, merge
   PR #13 after green CI + owner approval; run live verification with env
   vars (admin sign-in cookie flow, register incl. orphan edge, uploads,
   `/api/track` polling, AI conversation tests).
3. **Design tokens + shell** — apply tokens, fonts, themes, AR/EN + ع/E
   switcher, logo fix (§1.3 open bug), remove fake ratings + hardcoded
   claims, mount orphaned components (reviews, tracking, brands — only the
   verified ones), delete dead routes/footers.
4. **Pages, one at a time, verified each** — homepage (Acct 1 + flagship
   GSAP scene + frosted glass) → model page + trust (Acct 2) → services +
   payment (Acct 3, GSAP scenes) → support chat wiring → cases pages.
   Install GSAP at this stage (not installed yet).
5. **Admin split** — move `/admin` out of the store app into the separate
   password-protected admin site per the locked rule; remove the public
   «لوحة الإدارة» link; wire the business modules (installments / P&L /
   inventory / purchases / sales) behind the admin APIs. Product main-image
   management (owner, 2026-12-01 16:51 EET): from the admin product page the
   owner can change a product's main image, delete it, and replace it with
   another; images live in object storage only (never Postgres/disk), and the
   old file is removed when replaced or deleted.
6. **Motion + caching** — GSAP scroll scenes; service worker (`/sw.js` is
   registered but the file is MISSING — must be added) with
   stale-while-revalidate + versioned cache invalidation; products must
   sync whenever online.
7. **Hardening close-out** — object storage for uploads (owner decision),
   least-privilege DB role + RLS design, shared rate limiter (Upstash/Arcjet
   — owner decision), OTP for customer phone auth, per-invoice share tokens,
   CAPTCHA provider, git-history purge (§6).
8. **Go-live** — deploy preview → owner enters prices in admin himself →
   live tests → production env vars → custom domain (`booxstore.me`, pending
   GitHub 2FA) → DNS to Vercel.

Each step: one change at a time, `tsc` + `build` green, independent review
before calling it done (standing rule: security review after every task).

## 5. Security posture at draft time (summary — full detail in the audit)

- Rounds 1+2 fixed: public admin registration gated OFF; cost-field leak
  (`internal_price`/`purchase_price`/`internal_notes`) closed; admin
  dashboard route gated; uploads hardened (magic bytes, 5 MB, allowlist);
  error leakage removed (generic 5xx); `serverActions.allowedOrigins`
  tightened; CSP/HSTS/Permissions-Policy in `vercel.json`; better-auth
  override (resolved **1.7.29**); rate limiting on public POST routes;
  invoice-dashboard XSS rewrite (177 escaped sinks + `</script>` breakout
  fix); settings public/private split (13 public keys only);
  customer-session HMAC cookie; admin layout role gate; `shop_id` FK +
  backfill; dead `password_hash` dropped; `.env.example` placeholders only.
- Independent reviews: round 2 PASS (no CRITICAL/HIGH); sfronpinoavxnlxqjwoa
  cleanup PASS (zero findings on re-review).
- Leaked keys: old Supabase project `jwjpsfaqohftsytdceoz` DELETED
  2026-11-29 (keys dead). Git-history purge still open (owner step, §6).
- Still open (owner decisions): undici 7.27.0 advisories (bundled in Next
  16.4.6 — wait for a Next.js release, do NOT override); no RLS / no
  least-privilege role; OTP for phone auth; per-invoice share tokens;
  CAPTCHA; object storage; shared rate limiter; the admin username
  rotation if real; registration model (invite-only vs removed) + email
  verification.

## 6. Open items (blockers / owner decisions)

| # | Item | Blocks | Owner needed? |
|---|---|---|---|
| 1 | Acct 1 unification (reply 60 paused; usage returns 5:50 PM 2026-11-30) | Design completion | No — cron set 17:52 EET |
| 2 | Acct 1 Stage 2 flagship creativity + rhyme pick | Design completion | Yes — rhyme pick (3 options, unanswered) |
| 3 | Owner's final verdict on the whole design | Any frontend implementation | Yes — the standing gate |
| 4 | Acct 2 Stage 3 resume (reply 36) | Admin/accounts design | Yes — sign in as yehiahelal984 in profile «Claude 2» after unification |
| 5 | Acct 3 Activation Lock wording correction | Services page wording | Yes — approve the draft shown 14:14 EET |
| 6 | Real installment terms (banks, durations, down payment %) | Installments page | Yes — owner data |
| 7 | Real prices (owner enters in admin himself) | Live selling / price display | Yes — owner data, never asked for by yoyo |
| 8 | PR #13 merge | Landing the backend | Yes — explicit approval + green CI |
| 9 | Git-history purge (leaked keys in history) | Clean history | Yes — approval + backup of dirty tree first |
| 10 | Live env vars (`DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `SESSION_COOKIE_SECRET`) | Live verification + deploy | Yes — set in Vercel via browser, never in chat |
| 11 | Object storage provider (uploads still land on disk) | Durable uploads on Vercel | Yes — provider choice |
| 12 | RLS design + least-privilege DB role | DB hardening | Yes — policy-design decision |
| 13 | Domain `booxstore.me` (Student Pack / Namecheap) | Custom domain | Yes — GitHub 2FA (push approval or authenticator code). ATTEMPT 3 launched 2026-11-30 14:19 EET in the in-app browser on Android (Env 1 Cloudflare-blocked on nc.me; Env 2 stopped at GitHub sign-in) — awaiting GitHub 2FA / nc.me result. |
| 14 | Logo file bug (§1.3) | Every page's logo + PWA icons | No — implementation fix |
| 15 | `/sw.js` missing (registered but no file) | Offline caching | No — implementation fix |
| 16 | `jimp` 1.6.1 in local lockfile (Codespace fix moved it to 1.7.0) | Clean audit | No — confirm via a fresh `npm audit` where audit works |
| 17 | `test_db.js` + `scratch/update_iphone_desc.js` — dead, import `@supabase/supabase-js`, use the dead `SUPABASE_SERVICE_ROLE_KEY` | Hygiene | No — recommend deleting in the same cleanup commit as the seed script (see §7) |

## 7. Commit / push plan (DRAFT — nothing here is approved yet)

Work on `boox-store-2` only. Never commit to `main`. Every change via PR to
`main`; never merge without the owner's explicit approval. No commit in this
draft was made — the tree is still dirty exactly as audited.

### Proposed commit grouping (in order — each commit keeps tsc + build green)

1. **`chore: delete dead Supabase legacy code + leaked-secret files`**
   (tracked deletions only — already in the tree, no new edits)
   - `legacy/` (21 files), `.env.vercel.local`, `api_response.json`,
     `setup_announcement.js`, `src/app/api/admin/migrate/route.ts`,
     `src/lib/supabase/{admin,client,env,middleware,server-env,server,types}.ts`,
     `middleware.ts`, `src/middleware.ts`, `scratch/seed_apple_35w.js`
     (deleted 2026-11-30).
   - Recommended to add in the same commit: `test_db.js`,
     `scratch/update_iphone_desc.js` (same dead class — see §6 item 17).
     NOT included yet — needs one word from the owner (or the parent agent).
2. **`feat: migrate Boox Store to Neon Postgres + Managed Better Auth
   (Next.js 16)`** — the PR #13 scope, already pushed as snapshot commits
   (`a8e30528` + 9 delete_file commits, head `cdd72224`).
   - `package.json` / `package-lock.json` (Next 16.4.6, React 19.3.1,
     `@neondatabase/*`, `pg`, overrides better-auth ^1.7.7 /
     source-map-js ^1.2.2), `next.config.ts`, `tsconfig.json`,
     `next-env.d.ts`, `src/proxy.ts` (was `middleware.ts`),
     `src/lib/db.ts`, `src/lib/auth/*`, `src/app/api/auth/[...path]/`,
     all 26 converted API routes + 5 new routes, `src/lib/supabase/queries.ts`
     (SQL rewrite), `src/types/database.ts`, `src/lib/api-helpers.ts`,
     `src/lib/sql-helpers.ts`, `src/lib/uploads.ts`,
     `src/lib/client-uploads.ts`, `src/lib/products.ts`, `neon/0001_init.sql`,
     `.env.example` (Neon vars), `vercel.json` (headers), `AGENTS.md`
     (engineering principles).
   - NOTE: the local tree has no local commits for this work — the PR push
     was a connector snapshot, not a local commit. The local commit must be
     created from the dirty tree (after step 1's deletions are committed
     separately or together — decide at commit time, one change at a time).
3. **`feat: AI customer-service system v1`** — `neon/0002_chat_system.sql`,
   `src/lib/support/*` (10 files), `src/lib/admin/modules.ts`,
   11 routes under `src/app/api/admin/support/`, `src/app/api/support/chat*`,
   `src/app/support/page.tsx`, `src/components/support/SupportChat.tsx`,
   `src/components/ui/AskBooxButton.tsx` (support link),
   `AI-CUSTOMER-SERVICE-SYSTEM.md`, `AI-SUPPORT-V1-TESTS.md`.
4. **`fix(security): hardening rounds 1+2 + cleanup`** — register gate,
   products cost-field filter, accounts-html gate, uploads rewrite,
   error-leakage fixes, `serverActions.allowedOrigins`, settings split,
   session-cookie binding, admin layout gate, rate limiting,
   invoice-dashboard XSS rewrite + 3 LOW follow-ups, sfronpinoavxnlxqjwoa
   trace cleanup, `neon/0003_security_hardening.sql`, `src/lib/rate-limit.ts`,
   `src/lib/session-cookie.ts`, `src/components/admin/AdminShell.tsx`.
5. **`docs: design + planning`** (untracked docs, no code) —
   `DESIGN-PLAN.md`, `CLAUDE-THREE-ACCOUNTS.md`, `CLAUDE-BRIEF.md`,
   `CLAUDE-MESSAGE-C.md`, `CODEX-TASKS.md`, `NEON-MIGRATION-PLAN.md`,
   `ICLOUD-WORDING-APPROVED.md`, `ICLOUD-WORDING-VERIFICATION.md`,
   `INCOMPLETE-PAGES.md`, this `BLUEPRINT-DRAFT.md`.
   - EXCLUDE from commits: `iphone-images-apple/` (21 MB) +
     `iphone-images-apple.zip`, `iphone-colors/`, `unification-package/`
     (5.2 MB, contains the design HTML/ZIP + logo), logo ZIPs + preview
     images (`boox-*.png`, `boox-*.jpg`, `boox-logo-pack-*.zip`) — these
     are working assets, not repo content. The 46 official photos belong in
     PR #12, not here. `public/assets/boox-store-logo-neon.png` + 
     `boox-logo-white.png` DO belong in the repo (logo assets).

### What needs the owner's explicit word (checklist — nothing below is approved)

- [ ] Push any of the above commits to `boox-store-2` (remote).
- [ ] Merge PR #13 (after green CI on the pushed commits).
- [ ] Git-history purge (command prepared 2026-11-29; preconditions: pending
      work backed up/committed first + his approval; Supabase deletion is
      already confirmed, so that precondition is met).
- [ ] Deploy (Vercel preview or production) — only after live verification.
- [ ] Delete `test_db.js` + `scratch/update_iphone_desc.js` (recommended,
      same dead class as the seed script).
- [ ] Any step that touches `main`, live Neon data, or production env vars.

### Verification gate for every commit

`npx tsc --noEmit` exit 0 and `npm run build` exit 0, run locally before
pushing; CI (`npm ci` + tsc + build) must be green on the PR. Report the
command + output — never claim tests pass without running them.
