# Boox Store — Go-Live Runbook (rebuild/from-scratch → booxstore.dev)

> **This file authorizes NOTHING by itself.** It is the procedure, not the
> permission. Every step marked `[OWNER APPROVAL REQUIRED]` needs the
> owner's explicit approval for that specific action before it is done.
> No push, merge, deploy, or deletion happens on the strength of this
> file alone. No step is skipped because the deadline is tight.
>
> **Deadline (owner, Dec 9 15:56 EET):** deliver the finished site by
> ~Dec 10 16:00 EET. The owner-approval gates (§1.8, §2.1, §3, §4.1,
> §4.2, §5.3) are the critical path — the runbook cannot pass a gate
> without the owner, however fast the builds are.

**Approval legend (used throughout):**

- `[OWNER APPROVAL REQUIRED]` — stop and get the owner's explicit approval before doing this step.
- `[OWNER DECISION]` — the owner must pick; the runbook cannot pick for him.
- `[OPERATOR STEP]` — a human does this in a console/dashboard. Secrets are handled there only — never in chat, never in a file, never in this runbook.

## 0. Status at the time of writing (Dec 9, 2026)

- Rebuild branch: `rebuild/from-scratch`. Phases 1–3 CLOSED. Phase 3
  independent security review PASS WITH FOLLOW-UPS (2026-12-09 ~15:55
  EET, 0C/0H/2M/5L/4I); fixes F-1–F-8 done; light re-review PASS
  (2026-12-09 ~16:04 EET, all 8 fixes confirmed). `tsc` + `build` green
  in both apps, parent-verified.
- Still in flight at the time of writing: support-chat client build;
  email OTP build (migration `neon/0005_otp.sql` + SMTP). **Each needs
  its own independent security review + parent build verification before
  §1 can pass.** Do not start §1 while either is unreviewed.
- Target: new store on `booxstore.dev` (Vercel project `boox-store`,
  production branch `main`) + new admin on its own Vercel project;
  new DB `boox-store-v2` (`blue-fog-95735392`).
- The old live site, old branches, and old DB remain untouched until §5.

## 1. Pre-flight checks

Rule: every item must be PASS with evidence (command + output, or a
console note where the step is manual) before §2. Any FAIL stops the
runbook here.

### 1.1 Code frozen and reviewed

- [ ] Support-chat client build complete (widget + `/support` page + rule-based brain + handoff to admin).
- [ ] Email OTP build complete (`neon/0005_otp.sql` exists on disk; sign-up/sign-in OTP flow; SMTP via env vars).
- [ ] Independent security review of the chat + OTP changes: PASS (or PASS WITH FOLLOW-UPS with 0 CRITICAL / 0 HIGH, or explicit owner acceptance of any HIGH). Reviewer is a fresh agent, never the builder.
- [ ] No uncommitted changes other than the intended release (`git status` checked; release HEAD recorded).
- [ ] No secrets in the tree (grep for passwords/tokens/keys; `.env` files untracked).

### 1.2 Typecheck + build green (both apps) — run by the parent, record command + output

Store (from `~/workspace/boox-store-work`):

```sh
npm ci && npx tsc --noEmit && npm run build
```

Admin (from `~/workspace/boox-store-work/admin`):

```sh
npm ci && npx tsc --noEmit && npm run build
```

All four commands must exit 0. Note: `npm audit` is NOT runnable in
this environment (registry returns 403 `policy_denied`) — dependency
audit is unverified, not a pass. Record that honestly.

### 1.3 Migrations 0001–0005 applied to boox-store-v2

- [ ] `neon/0005_otp.sql` exists on disk. **If it does not exist, STOP
  — the OTP build is not done and go-live cannot proceed.**
- [ ] Apply, IN ORDER, to `boox-store-v2` (`blue-fog-95735392`),
  branch `production` (`br-quiet-bird-bhi2ny7y`), database `neondb`,
  via the Neon console SQL editor as the project owner
  `[OPERATOR STEP]`:
  1. `neon/0001_init.sql` (18 tables)
  2. `neon/0002_chat_system.sql` (support tables)
  3. `neon/0003_security_hardening.sql`
  4. `neon/0004_phase3.sql` (boox_app role, RLS, dedup indexes, admin tables)
  5. `neon/0005_otp.sql` (OTP codes table)
- [ ] Verify after applying: all tables exist; RLS enabled on all
  tables; `boox_app` role exists (`NOLOGIN` until §1.4); dedup
  indexes exist; zero errors on any statement. Record row counts
  (expect 0 orders; seed rows only where the migrations define them).
- [ ] The OLD Neon project `boox-store` (`still-grass-94993985`) is NOT
  touched in this step. Verify you are in `boox-store-v2` (project ID
  `blue-fog-95735392`) before running anything.

### 1.4 boox_app password + connection strings

- [ ] `[OPERATOR STEP]` In the Neon console (`boox-store-v2`):
  `ALTER ROLE boox_app LOGIN PASSWORD '<owner-chosen>';` — the owner
  chooses the password. It is never written in any file, chat, or this
  runbook.
- [ ] Build the `boox_app` connection string and set `DATABASE_URL` to
  it in both apps (see §1.6).
- [ ] Verify the runtime role gate: each app runs
  `SELECT current_user` on first pool use and throws unless the role
  is `boox_app` (F-2 fix). Confirm from the app logs on first request
  — a failed check must fail closed, never serve as owner.

### 1.5 First admin created

- [ ] `[OPERATOR STEP]` Owner creates the first user from the Auth
  section of the `boox-store-v2` Neon console. **Note: this console
  step is UNVERIFIED against Neon docs — confirm in the console when
  doing it. If the console offers no user-creation flow, stop and
  resolve it with the owner before proceeding.**
- [ ] `[OPERATOR STEP]` As the DB owner, run in the Neon console:

```sql
INSERT INTO public.admin_users (user_id, email)
VALUES ('<better-auth-user-id>', '<admin-email>');
```

Real values only in the console, never in files. Users not in
`admin_users` get no admin access.

- [ ] Verify: sign-up is blocked at the app level (rejectSignUp guard
  → 404 on sign-up paths); disable sign-up in Neon Auth settings too
  if the option exists.
- [ ] Verify admin login works on preview (§2.4) and the `admin_users`
  gate returns 403 / no-access for non-admin users.

### 1.6 Env vars on Vercel

Set on the STORE Vercel project (`boox-store`) for Production +
Preview, and on the ADMIN Vercel project (see §1.7) for Production +
Preview. `[OPERATOR STEP]` — values come from the dashboard/password
manager, never in chat.

Store (names from the store `.env.example`):

| Var | Value |
|---|---|
| `DATABASE_URL` | `boox_app` connection string to `boox-store-v2` (NOT the owner string) |
| `NEON_AUTH_BASE_URL` | Neon Auth base URL |
| `NEON_AUTH_COOKIE_SECRET` | Neon Auth cookie secret |
| `BLOB_V2_READ_WRITE_TOKEN` | Receipt store `boox-store-v2-receipts` token (verify it matches that store) |
| `BLOB_V2_STORE_HOST` | Blob store host (used by the receipt host check) |
| `ADMIN_ORIGIN` | The admin site's production origin |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Gmail SMTP for the free email OTP — confirm the exact names against the OTP build's `.env.example`; if they differ, the `.env.example` names win. `SMTP_PASS` is a Gmail app password, created by the owner `[OPERATOR STEP]`, never in chat or files. |

Admin (names from `admin/.env.example`): `DATABASE_URL`,
`NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`,
`BLOB_V2_READ_WRITE_TOKEN`, `BLOB_V2_STORE_HOST`, `ADMIN_ORIGIN`.

- [ ] No Supabase vars anywhere (F-6 — the old template was cleaned).
- [ ] After setting, confirm the preview picks them up (§2.2).

### 1.7 Admin Vercel project exists

- [ ] `[OWNER APPROVAL REQUIRED]` Create a second Vercel project for
  the admin app: same repo `YehiaHelal-pix/boox-store`, root directory
  `admin/`, framework Next.js, production branch `main`. Connect it to
  GitHub.
- [ ] `[OWNER DECISION]` Admin production domain: `admin.booxstore.dev`
  (needs a Name.com DNS CNAME to `cname.vercel-dns.com`) or the
  Vercel-assigned domain. Record the choice here before §4.
- [ ] Set the admin env vars (§1.6) on the admin project for
  Production + Preview.

### 1.8 Pre-flight sign-off

- [ ] All §1 items PASS with evidence recorded (commands + outputs,
  console notes where the step is manual).
- [ ] `[OWNER APPROVAL REQUIRED]` Owner approves proceeding to push +
  preview (§2).

## 2. Push + preview + E2E verification

### 2.1 Push `[OWNER APPROVAL REQUIRED]`

```sh
cd ~/workspace/boox-store-work
git push origin rebuild/from-scratch
```

This pushes the branch only — it does NOT deploy to production
(production branch is `main`) and does NOT merge anything. Record the
pushed HEAD SHA.

### 2.2 Preview deployments

- Vercel auto-creates preview deployments for the pushed branch on both
  projects (store + admin). Confirm in the Vercel dashboard: store
  preview URL + admin preview URL. Record both URLs.
- If a preview does not appear, check the GitHub connection +
  deployment logs. Do not proceed on a stale deployment — verify the
  deployment's commit SHA matches the pushed HEAD from §2.1.

### 2.3 E2E verification on preview (store)

Run every check on the preview URL (not localhost). Record PASS/FAIL
per item.

- Homepage: hero (one real iPhone, battery ring, price counts up once),
  catalog grid, filters + FLIP animation, Dynamic Island search,
  language `ع`/`E`, dark/light, mobile 390px, no console errors, zero
  emoji, red for price only, no red buttons.
- Model pages `/iphone/18-pro` and `/iphone/18-pro-max`: colour picker
  with real photos per colour (Black/Silver/Glacier/Burgundy), storage
  256GB/512GB/1TB/2TB, cases tab, share button, comments start EMPTY
  (only after admin review), tax line per admin value.
- Catalog `/products` + `/products/[id]`: filters, sort, price slider,
  unavailable = faded photo only (nothing written, never «غير متاح»),
  tap opens «نبّهني لما يتوفر».
- Checkout → payment: order created with a `BX-####` number; payment
  page shows Vodafone Cash + InstaPay to 01113614021; enter the
  transaction reference + upload a receipt screenshot; status is
  «بانتظار تأكيد الدفع من المتجر» (never «paid» before the owner
  confirms).
- Tracking `/orders/track`: `BX-####` + phone returns the order status;
  a wrong phone returns nothing.
- Services `/services`: 4 GSAP scroll scenes; Activation Lock title
  «إزالة قفل التنشيط» + ONE line «خدمة رسمية من بوكس ستور.» ONLY (no
  steps, no timeline, no method spelled out).
- Support chat: widget + `/support` page; send a message; the brain
  answers from rules + live data or hands off to a human WITH the
  history; the admin reply appears on the customer screen without
  refresh (polling).
- OTP: sign-up with name + phone + email → a 6-digit code arrives by
  email → enter the code → session created; a wrong/expired code is
  rejected; resend is rate-limited; sign-in with phone + 4-digit
  password works where the flow requires it.
- SEO: `/sitemap.xml` returns 200; `robots.txt` points to the preview
  sitemap; Arabic metadata + JSON-LD present.
- Security spot-checks on preview: no admin routes in the store
  (no `/admin`); no admin link anywhere in the store UI; rate limits
  answer 429 on abuse; stock cannot go negative (verify an order,
  stock decrements once); duplicate waitlist/lead submissions are
  deduped.

### 2.4 E2E verification on preview (admin)

- Login: the admin user signs in; a non-admin user gets 403 /
  no-access; sign-up paths return 404; brute-force lockout after 10
  failed sign-in attempts per IP+email per 15 min (429).
- Dashboard: counts are real DB counts (no demo data unless badged
  «بيانات تجريبية»).
- Products: create/edit with validation errors shown correctly;
  soft-delete (`is_visible=false`); 409 when orders exist.
- Orders: list shows `waiting_confirmation` first; review detail shows
  the receipt image (admin-only stream), reference, customer + order;
  Verify → payment confirmed + stock decremented + status confirmed;
  Reject → reason required (max 1000 chars), order stays waiting.
- Support inbox: conversation list, thread, reply, takeover, close;
  reply on a closed conversation returns 409.
- Audit: every verify/reject/product change appears in
  `admin_activity_log`.

### 2.5 Preview verdict

- [ ] All §2.3 + §2.4 items PASS. Any FAIL goes back to the branch
  (fix → independent review → rebuild → re-verify the failed item and
  its neighbours). Do not proceed to §3 with known failures.
- [ ] Record the preview URLs + the verified HEAD SHA in the run log
  (§8).

## 3. Owner reviews the preview `[OWNER APPROVAL REQUIRED]`

- The owner opens the preview URLs himself (store + admin) and checks
  the site in Arabic + English, dark + light, desktop + phone.
- The owner gives ONE of: (a) approve as-is → proceed to §4;
  (b) approve with a named list of fixes → fixes land on
  `rebuild/from-scratch`, are independently reviewed, the preview is
  re-verified (§2.5), then back here; (c) reject → stop, no merge,
  no deploy.
- This approval covers the preview only. It does NOT authorize the
  merge, the production deploy, or any deletion — those are separate
  gates (§4, §5).

## 4. Merge + production deploy + live verification

### 4.1 Merge to main `[OWNER APPROVAL REQUIRED]`

- Open a pull request `rebuild/from-scratch` → `main`. CI must pass:
  `npm ci`, `npx tsc --noEmit`, `npm run build` (both apps). Branch
  protection requires a green `build` check.
- The owner approves the PR explicitly, then merge. Record the merge
  commit SHA.
- Note: pushing to `main` auto-deploys to Production on the store
  project (Git-connected, production branch `main`) AND on the admin
  project. There is no separate "deploy" button — the merge IS the
  deploy trigger. Verify in the Vercel dashboard that both production
  deployments started from the merge SHA.

### 4.2 Production verification on booxstore.dev

- [ ] `booxstore.dev` serves the new build (confirm the deployment SHA
  in the Vercel dashboard matches the merge SHA; homepage loads; no
  old-build markers).
- [ ] The admin production domain serves the new admin build (same SHA
  check).
- [ ] Re-run the FULL §2.3 + §2.4 checklists against the LIVE URLs
  (store + admin). All items must PASS live — preview passing does
  not substitute for live passing.
- [ ] SEO: `/sitemap.xml` returns 200 on `booxstore.dev`;
  `robots.txt` points to `https://booxstore.dev/sitemap.xml`; submit
  `sitemap.xml` in Google Search Console; request indexing for `/`,
  `/products`, `/services` + top model pages. (The Search Console DNS
  TXT record stays in Name.com DNS — removing it loses verification.
  Google Business Profile website is already
  `https://booxstore.dev`.)
- [ ] Smoke the money path live: create a test order, submit a payment
  proof, verify it in the admin, then reject it (test data only —
  never leave a fake «paid» order live). Confirm the order-number
  sequence (first live order `BX-####`) and that the receipt lands in
  the `boox-store-v2-receipts` Blob store.
- [ ] `[OWNER APPROVAL REQUIRED]` Owner confirms the live site is
  correct. Only this confirmation opens §5.

## 5. Old-site deletion — triple gate `[OWNER APPROVAL REQUIRED, twice]`

Rule (REBUILD-PLAN §3.1, non-negotiable): NOTHING is deleted until ALL
THREE hold: (1) the owner confirms the EXACT deletion scope in writing
(which items below, by letter); (2) the new build is verified LIVE on
`booxstore.dev` (§4.2, including the owner's live confirmation);
(3) the preservation checklist (§5.2) is confirmed complete. Any one
missing = no deletion, no exceptions.

### 5.1 Deletion candidates (each "old one" — the owner picks the exact letters)

| # | Candidate "old one" | What deleting it destroys |
|---|---|---|
| A | Old live Vercel production deployment (the September CLI build) | The old code stops serving. The new production deployment already replaced it as Current when §4.1 deployed — confirm this before deleting anything. |
| B | Vercel project `boox-store` (whole project) | Domain bindings, env vars, deployment history. Recommendation: KEEP — it is the new site's deployment target. |
| C | GitHub repo `YehiaHelal-pix/boox-store` (all branches + PRs + history) | All code history, PRs, CI. Recommendation: KEEP — the rebuild branch lives in this repo; Q-R9 was resolved by action to a new branch in the same repo, so the repo itself is not the "old site". |
| D | Old Neon project `boox-store` (`still-grass-94993985`) | Old schema + rows + Better Auth + connection strings. Dec 9 clarification: the old SITE is what gets deleted (old code + deployment + DB), replaced by the new site. D becomes a candidate only after §4.2 is fully verified live. |
| E | Old working files (`legacy/` static site, `اقساط/` app, old deploy scripts, old logo packs, working files) | Working history. Lowest risk — reversible from the local clone/backups. |
| F | Old `boox-store.vercel.app` domain/link | The fallback URL if `booxstore.dev` fails. Harmless; re-assignable. |

Background (NOT the authorization): Dec 2 owner decision was A + E
only, B/C/D/F kept. Dec 9 clarification: the old SITE is what gets
deleted. The §5.3 reconfirmation below is what actually authorizes
the deletion — neither the Dec 2 nor the Dec 9 statement alone
authorizes it at this point.

### 5.2 Preservation checklist (before ANY deletion)

- [ ] Local clone committed/stashed: `rebuild/from-scratch` pushed;
  every local branch (`main`, `boox-store-2`, `rebuild/from-scratch`,
  `backup/boox-store-2-932ec01`) pushed to origin or copied
  off-machine.
- [ ] `pg_dump` of the OLD Neon `boox-store` (schema + data) saved
  under `~/workspace/boox-store-work/` with its SHA-256 recorded.
- [ ] Vercel env vars exported by the owner (from the dashboard —
  never in chat) and stored in the owner's password manager.
- [ ] The unification package + all working docs (`REBUILD-PLAN.md`,
  `DESIGN.md`, `CODEX-INTERFACES-PACKAGE.md`, this runbook) copied to
  a backup location.
- [ ] Search Console property + Google Business Profile state noted;
  DNS TXT record stays in Name.com DNS.
- [ ] New build verified LIVE on `booxstore.dev` (§4.2 complete, owner
  confirmed).

### 5.3 Deletion execution `[OWNER APPROVAL REQUIRED — second confirmation]`

- The owner confirms the exact scope AGAIN at this point, in writing,
  by letter (e.g. "A + D + E"). This second confirmation is required
  even if the scope was named in §5.1 — the scope is reconfirmed, not
  assumed.
- Delete exactly the confirmed letters, in the order A → E → (B/C/D/F
  only if confirmed). After each deletion, verify `booxstore.dev`
  still serves the new build.
- Record what was deleted, when, and by whom in §8. The already-deleted
  old Supabase project (`jwjpsfaqohftsytdceoz`, deleted 2026-11-29) is
  NOT a candidate — do not list it again.

## 6. Rollback

If live verification (§4.2) fails after the merge:

1. STOP new orders if the failure affects checkout/payment (put the
   store in maintenance via admin settings if available; otherwise
   announce it on the store).
2. Vercel dashboard → Deployments → find the previous production
   deployment (the last old-build production deployment) → Promote to
   Production. This restores the old BUILD — it does NOT restore old
   env vars.
3. If `DATABASE_URL` was switched to `boox-store-v2`, restore the old
   value (old Neon `boox-store` connection string) on the project
   FIRST, then promote — otherwise the old build will try to use the
   new DB (or fail the `boox_app` role check).
4. Verify `booxstore.dev` serves the old build; verify tracking +
   payment submission work against the old DB.
5. Honest limit: orders placed on the NEW build/DB after go-live do
   not exist in the old DB. Rolling back loses them from the live site
   (they still exist in `boox-store-v2` — export them first with
   `pg_dump` before any rollback that touches the DB). Do not roll
   back the DB itself without the owner's explicit approval.
6. Rollback is a recovery action, not a plan — after it, the failure
   is fixed on `rebuild/from-scratch` and §§2–4 run again from the
   top.

## 7. Open decisions and risks (do not silently resolve)

- Admin production domain (§1.7) — owner picks.
- Neon console first-admin step (§1.5) — unverified against Neon
  docs; confirm in the console.
- Gmail app password for SMTP (§1.6) — owner creates it; the store
  never sends OTP without it. If it is not ready, OTP sign-up cannot
  work — say so plainly instead of shipping a broken flow.
- `npm audit` unrunnable in this environment (registry 403) —
  dependency audit unverified.
- The old live deployment (A) is replaced as Current by the §4.1
  deploy; deleting the old deployment afterwards is cleanup, not the
  go-live itself.
- Domain renewal: `booxstore.dev` at Name.com, free year 1, renews
  2026-11-30 — that date has passed. Verify the renewal state before
  go-live; if it lapsed, the domain itself is at risk regardless of
  the deploy.
- One-day deadline (Dec 10 ~16:00 EET): the owner-approval gates are
  the critical path — the runbook cannot pass a gate without the
  owner, however fast the builds are.

## 8. Run log (fill in as the runbook executes)

| Date/time (EET) | Step | Result / evidence | Who |
|---|---|---|---|
| 2026-12-09 15:24 | New Neon project `boox-store-v2` created | `blue-fog-95735392`, eu-central-1, PG 18, Free, empty | browser task |
| 2026-12-09 ~15:55 | Phase 3 independent security review | PASS WITH FOLLOW-UPS (0C/0H/2M/5L/4I) | fresh reviewer |
| 2026-12-09 ~16:04 | Light re-review of F-1–F-8 | PASS — all 8 fixes confirmed | fresh reviewer |
| | | | |

## Appendix — inventory (verified Dec 9, 2026)

- Repo: `YehiaHelal-pix/boox-store`. Branch: `rebuild/from-scratch`
  (HEAD `1bb994c` at the Phase 3 build; record the release HEAD at
  §2.1). Old branches: `main`, `boox-store-2`.
- Store app: `src/` (Next.js 16.4.6, React 19, Tailwind v4, Neon
  Postgres, Better Auth). Admin app: `admin/` (own Next.js app, dev
  port 3001).
- New DB: `boox-store-v2` — `blue-fog-95735392`, eu-central-1, branch
  `production` (`br-quiet-bird-bhi2ny7y`), database `neondb`, PG 18,
  Free, empty until §1.3.
- Old DB: `boox-store` — `still-grass-94993985`, branch
  `br-royal-firefly-bg6xem88`, database `neondb` (untouched; deletion
  candidate D only).
- Vercel: project `boox-store` (team `ym930623-6991s-projects`, Hobby),
  Git-connected to `YehiaHelal-pix/boox-store`, production branch
  `main`, root `./`, framework Next.js. Domains: `booxstore.dev` +
  `boox-store.vercel.app`. New Blob store: `boox-store-v2-receipts`
  (`store_6fo2lzu0gkSo3aqv`, Private). Old Blob store:
  `boox-store-receipts` (`store_1g6dweO8SlOwE4Mw`, Private, IAD1).
- Domain: `booxstore.dev` at Name.com (DNS A `@` → `216.198.79.1`;
  see the renewal warning in §7).
- Migrations: `neon/0001_init.sql` (18 tables),
  `neon/0002_chat_system.sql` (support tables),
  `neon/0003_security_hardening.sql`,
  `neon/0004_phase3.sql` (`boox_app` role, RLS, dedup indexes, admin
  tables), `neon/0005_otp.sql` (OTP — created by the OTP build; see
  §1.3).
- Locked rules (AGENTS.md / DESIGN.md): Arabic-first, zero emoji, no
  red buttons (red for price only), Alexandria 800/900 + IBM Plex Sans
  Arabic, midnight `#050507` / titanium `#F5F5F7`, admin is a separate
  site with no link in the store UI, prices owner-only, manual Vodafone
  Cash + InstaPay to 01113614021, never «paid» before the owner
  confirms, no invented data.

---

*Runbook file: `~/workspace/boox-store-work/ops/GO-LIVE-RUNBOOK.md` —
written Dec 9, 2026. Sources: `REBUILD-PLAN.md` (§3 triple gate, §3.2
candidates, §3.3 preservation, §4 sequencing, §6 Q-R2/Q-R4/Q-R9),
`AGENTS.md` (workflow, admin-separate, payments), `DESIGN.md` (locked
tokens + E2E expectations), `admin/README.md` (first-admin + boox_app
steps), `neon/0004_phase3.sql` (operator gate), and the verified Dec 9
state (Phases 1–3 closed, `boox-store-v2` created, Vercel
Git-connected, OTP decided free by email). This file authorizes nothing
by itself — every gated step needs the owner's explicit approval at
that gate.*
