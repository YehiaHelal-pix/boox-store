# Boox Store — Rebuild Plan (PLAN ONLY)

> **PLAN ONLY — خطة فقط.** Drafted 2026-12-02 ~18:30 EET on the owner's
> «اكمل» (18:29 EET). **Nothing in this file authorizes any send, deletion,
> code change, merge, or deploy.** Every step below needs the owner's
> approval at its gate, and the deletion scope needs his explicit
> confirmation of the exact scope — twice over, because deletion is
> irreversible.
>
> **AMENDMENT 2026-12-09 14:17 EET (owner, side chat):** Q-R4 REVERSED to
> rebuild-from-scratch — «نبني الموقع من الصفر». Q-R6/Q-R7 still open;
> Q-R8 (builder: ChatGPT thinking mode vs. Codex) added. Nothing deleted;
> live site stays on the old build until the new build is verified live
> (§3.1 triple gate).
>
> **AMENDMENT 2026-12-09 14:19 EET (owner, side chat):** Q-R8 answered —
> Codex builds it («كودكس الي ينفذه»); frontend = Claude's assembled
> frontend («اللي كلود كان مجمعه كويس») with Codex modifications, same
> Apple graphics system — i.e. reading (a) in §5.5, with Codex as the
> builder. Owner's verdict on the Claude frontend design: good as input.
>
> **AMENDMENT 2026-12-09 14:20 EET (owner, side chat):** «الموقع القديم
> الي يتحذف والموقع الجديد بالواجهه الجديده الي هيتعمل وليه صفحة ادمن
> منفصله» — the old SITE is what gets deleted; the new site is built
> with the new interface; it has a separate admin page. Q-R9 added
> (new branch vs. new repo).
>
> **AMENDMENT 2026-12-09 ~14:33 EET (owner, voice call):** «لا خلاص طالما
> أنت ماشي بخطة منهجية مدروسة امشي عليه» — owner approved proceeding
> with the methodical rebuild plan. This is a general go-ahead; the
> updated Codex from-scratch package/brief (replacing the §2.3 ChatGPT
> package) still needs preparation and his explicit approval before
> execution. Q-R7 remains open in its specific form (plan + package list
> + Phase 0→1 handoff), and Q-R9 (new branch vs. new repo) is still open
> — no new branch has been created yet.

## §0 — The owner's instruction (verbatim + provenance)

- **Main chat, 2026-12-02 ~15:48–15:51 EET (owner):** «هنجهز ملف الموقع
  بالكامل وهنحذف القديم ونقوم بعمله مع chat gpt بوضع التفكير» + «وهو
  هيبني الباك اند» — *"we'll prepare the complete site file, delete the
  old one, and do it with ChatGPT in thinking mode — and he will build the
  backend."*
- **Main chat, 2026-12-02 22:09 EET (owner):** «ويراجع» — *and he reviews* — ChatGPT also reviews the code (in addition to building the backend). Scope of the review (the whole codebase per Q-R1 = C, or the backend he builds) is carried as an open point in the brief (§2.6) — the review is part of ChatGPT's job, not a separate reviewer.
- **Main chat, 2026-12-02 18:29 EET (owner):** «اكمل» — continue — **without
  answering the scope questions** (what exactly is "the old one", what
  exactly is "the site file"). So this plan drafts the work and presents it
  for his approval; the scope questions are carried as Q-R1…Q-R7 in §6.
- **Honest limit:** this instruction was NOT found in any earlier record.
  The parent searched memory, the daily notes, and `boox-store-work/` on
  2026-12-02 ~15:48 EET — no earlier record of this exact plan exists.
  It is recorded here as the owner stated it on 2026-12-02, and in
  `~/MEMORY.md` (Boox section). Nothing below treats it as older than it is.

## §1 — What "the complete site file" is (evidence, not guesses)

### §1.1 The Claude design artifacts (single-file HTML previews)

| # | Account | Chat | Artifact | Status (source) |
|---|---|---|---|---|
| 1 | Acct 1 — Yehiahelal (ym924190@gmail.com) | «إعادة تصميم متجر Boox» https://claude.ai/chat/1b6a3a7f-fff4-43d3-b4bc-0b3d832be484 | Store artifact https://claude.ai/artifact/4u9oiah4ws7xnFH6qPHVxn — «Boox Store — ورقة المراجع + معاينة v3», 15 boards | Homepage reply (msg 54) COMPLETE. **Unification STALLED — 11 consecutive inspection-only Continue pauses**, latest msg 78 (run 2026-12-02 14:52 EET); free usage returns **19:50 EET 2026-12-02**; runonce cron `claude-continue-acct1-1952` at 19:52 EET. No merged artifact exists yet. (Side chat a49e37b6…, 2026-12-02 14:59 EET delivery.) |
| 2 | Acct 2 — Yehia (yehiahelal984@gmail.com) | https://claude.ai/chat/2f936bfc-172e-408d-bab5-e0e54d5d0385 | Model page https://claude.ai/artifact/FmjvRm8B8zAn7GYd8KgpWy (iPhone 18 Pro Max) | Model page + trust (Stage 2) + cases page (Stage 3) DONE. Dual pricing fixed (used = no price shown). Original neon logo applied. (CLAUDE-THREE-ACCOUNTS.md.) |
| 3 | Acct 2 — Yehia (yehiahelal984@gmail.com) | same chat as #2 | Admin + accounts https://claude.ai/artifact/HqWEexMyjk2xr5mutQAH8R — «Boox Store \| الحسابات والأدمن» (old artifact 8857efbd redirects to it) | **Stage 3 COMPLETE 2026-12-01 21:40–21:42 EET** (msg 40 finished, no new pause). Covers: login (name + phone + 4-digit password + guest; passwords visible in admin per owner's decision), chat/support/AI, support inbox, admin-approved learning, knowledge/rules editor, «أجهزتي» + profile, store settings (WhatsApp + socials admin-editable, per-product WhatsApp toggle), business pages (installments, P&L, inventory, purchases, sales). Claude self-tested (Puppeteer, 0 errors, 0 emoji, no mobile overflow, AR/EN, dark/light). **yoyo has NOT independently verified the sections behind the login screens** (admin password is the owner's). Test login per Claude: 01000000001 + any 4 digits. Claude's security note: 4-digit password = 10,000 possibilities — implementation needs an attempt limit + temporary lock + audit log of who viewed passwords. (memory/2026-12-01.md:651–654; memory/2026-12-02.md:15.) |
| 4 | Acct 3 — yehia (ym930623@gmail.com) | https://claude.ai/chat/20dab1bf-c97e-444a-93fd-476b95e7574e | Payment + services https://claude.ai/artifact/Cy73MCA86PQmu1VVbiqogS | Payment page DONE (Stage 1) + payment completion DONE 2026-11-29 15:49 EET (EN + light, rejected-transfer boards, WhatsApp follow-up). Service page «طلباتك» motion upgrade DONE 2026-11-30 ~13:23 EET — 4 real GSAP scroll-synced scenes (maintenance teardown, activation lock, trade-in, delivery from منشأة القناطر). **Activation Lock wording PARTIAL:** title + formal line applied on desktop AR/dark only; the 3 explaining steps + timeline «1 قفل / 2 مستندات / 3 طلب / 4 قرار» still present; mobile board unchanged; EN + light UNVERIFIED by opening them. Owner's decision still pending: delete the steps entirely or delete only the descriptions. (CLAUDE-THREE-ACCOUNTS.md; memory/2026-12-01.md:360.) |

> **Correction note (disk evidence vs. the drafting brief):** the brief
> listed the payment page under Acct 2. The coordination sheet
> (`CLAUDE-THREE-ACCOUNTS.md`) and the artifact history show the payment
> page belongs to **Acct 3** (artifact `Cy73MCA86PQmu1VVbiqogS`); Acct 2
> built the model page, trust, cases, and admin+accounts. The table above
> follows the disk evidence.

### §1.2 The on-disk package (already assembled, ready to hand over)

`~/workspace/boox-store-work/unification-package/` (5.2 MB total):

| File | Size | What it is |
|---|---|---|
| `acct2-model-page.html` | 410 KB | Acct 2 finished model page (18 Pro Max), neon logo, dual pricing, zero emoji |
| `acct3-payment-service.html` | 3.6 MB | Acct 3 finished work: payment page (Main/Status/Mobile/Admin) + service page «طلباتك» (Services/ServicesMobile) — **pre-motion-upgrade snapshot (2026-11-29); the 4 GSAP scenes live only in the Acct 3 artifact, not in this file** |
| `acct2-DESIGN-PLAN.md` | 66 KB | Updated design plan incl. §12 icon-set spec + §13 dual pricing |
| `acct2-CLAUDE-BRIEF.md` | 10 KB | Updated brief (zero emoji, dual pricing) |
| `boox-store-logo-neon.png` | 401 KB | The ORIGINAL neon logo (approved, only logo) |
| `UNIFICATION-BRIEF.md` | 5.8 KB | The unification message + run notes (incl. the general rule: NO red buttons anywhere, red for price only) |

Plus the working docs in `~/workspace/boox-store-work/`: `DESIGN-PLAN.md`
(467 lines), `CLAUDE-BRIEF.md`, `CLAUDE-THREE-ACCOUNTS.md`,
`CODEX-TASKS.md`, `NEON-MIGRATION-PLAN.md`, `AI-CUSTOMER-SERVICE-SYSTEM.md`,
`AI-SUPPORT-V1-TESTS.md`, `SEO-PLAN.md`, `INCOMPLETE-PAGES.md`,
`BLUEPRINT-DRAFT.md` (287 lines — master architecture, DRAFT, 2026-11-30),
`ICLOUD-WORDING-APPROVED.md`, `COMPETITION-PLAN.md`.

### §1.3 The repo (the code that exists today)

- **Repo:** `YehiaHelal-pix/boox-store` (public), Next.js 16.4.6, React
  19.3.1, TypeScript, Tailwind v4, Neon Postgres, Managed Better Auth.
- **Local clone:** `~/workspace/boox-store-work/` is itself the clone —
  branch `boox-store-2`, HEAD `5da0080` (SEO commit), local branches `main`
  + `backup/boox-store-2-932ec01`, remote `origin`
  `https://github.com/YehiaHelal-pix/boox-store.git`. Working tree is
  **dirty** (uncommitted changes — see BLUEPRINT-DRAFT §7; commit grouping
  drafted, nothing committed).
- **`main` @ `4d70091`** — PR #13 MERGED 2026-12-01 17:22 EET (Neon
  migration + Better Auth + Next 16 + SEO fixes; CI green). The SEO fixes
  (dynamic sitemap, Arabic metadata, JSON-LD, robots) are IN main but
  **NOT live** — see §1.4.
- **PR #12** (46 iPhone photos, branch `add/iphone-official-photos`) is
  NOT merged into `boox-store-2` yet (Codex Task 1).
- **Backend state (verified, in main):** Neon project `boox-store`
  (`still-grass-94993985`, EU Central 1 Frankfurt, PG 18, Free, DB
  `neondb`, branch `br-royal-firefly-bg6xem88`); `neon/0001_init.sql`
  (18 tables) + `neon/0002_chat_system.sql` (5 support tables + seed
  knowledge) + `neon/0003_security_hardening.sql` — **all three ran on
  live Neon 2026-11-29 with zero errors**. All 26 original API routes
  converted to SQL + 5 new routes + 11 admin support routes + 2 customer
  support routes; `tsc` + `build` green (parent-verified 2026-11-29).
  AI customer-service system v1 built in the working tree (in-house
  deterministic brain, no external provider — owner's order 2026-11-29
  16:43 EET). Independent security reviews: rounds 1+2, no CRITICAL/HIGH
  after fixes. **Live verification still pending** (sign-in cookie flow,
  register, uploads, `/api/track` polling — needs env vars in the
  environment).

### §1.4 The live site (what "the old one" is serving right now)

- **Domain:** `booxstore.dev` (Name.com, free year 1, renews 2026-11-30;
  DNS A @ → 216.198.79.1; LIVE since 2026-11-30 17:39 EET).
- **VERIFIED 2026-12-02 ~15:51 EET (parent, from the Vercel dashboard in
  the owner's own browser):** the Vercel project `boox-store` is **NOT
  connected to any git repo** (its page shows «Connect a Git Repository»);
  every deployment is «vercel deploy» (CLI) with **no commit SHA**. The
  2026-12-02 redeploy (new deployment `8kF9xHTAmahHVg8Sd6dMCbn5HJUi`,
  Ready, Current) rebuilt the **September CLI code** (redeploy of
  `J5T4zTYUJ`, 2026-09-11) — the SEO fixes are still NOT live;
  `https://booxstore.dev/sitemap.xml` still returns the site's custom 404
  page and `robots.txt` still points to
  `https://boox-store.vercel.app/sitemap.xml`.
- **Google:** Search Console domain property VERIFIED (ym924190, DNS TXT —
  the TXT record must STAY in Name.com DNS); impression-data collection
  began 2026-11-30 (email 2026-12-02 13:18 EET) — the site has STARTED
  appearing in Google results, from the old live pages. Google Business
  Profile website = `https://booxstore.dev` (confirmed live on Maps
  2026-12-01 16:50). The old `boox-store.vercel.app` link deletion was
  submitted to Google 2026-11-30 15:56 (pending Google review).
- **Consequence:** the live site is currently the shop's ONLY public
  presence, and it is already being indexed. Deleting it before a
  replacement is live = the shop disappears from the web and from Google.

### §1.5 The three readings of "ملف الموقع بالكامل" — NOT settled

| Reading | What it would mean | Evidence for | Evidence against / open |
|---|---|---|---|
| **A. The single unified Claude artifact** — one HTML file holding the whole site (all pages, one identity) | The product Acct 1 unification was supposed to produce | «ملف» is singular; all Claude design work is single-file HTML artifacts; unification's stated goal is "one coherent design" in one artifact | **No such file exists today** — unification is stalled (11 pauses, §1.1 #1). It would have to be finished first, or ChatGPT would have to do the unification itself. |
| **B. The complete rebuild package** — a prepared dossier (design files + backend spec + locked decisions) handed to ChatGPT | «هنجهز» (we'll prepare) + «ونقوم بعمله مع ChatGPT» (we'll do it with ChatGPT) — a package prepared FOR ChatGPT | The unification package (5.2 MB) + working docs already exist in exactly this shape; §2 lists the package | «ملف» is singular, not «حزمة»; the package contents still need the owner to confirm (§2.3). |
| **C. The whole site codebase** — the repo (or a full code export) rebuilt as one project | «وهو هيبني الباك اند» — building a backend needs code, not just design | The backend is code (Next.js + Neon + routes); ChatGPT building it needs the code | The repo already exists and is mostly built — «prepare the complete site file» sounds like assembling something that does not exist yet, not handing over an existing repo. The local tree is dirty (uncommitted work) — which snapshot would ChatGPT get? |

**Most likely (plan's judgement, NOT a decision):** A + B together — the
unified design file (A) as the core of the prepared package (B) for
ChatGPT. But the plan does NOT settle this. **Q-R1 asks the owner.**

### §1.6 What is verified vs. NOT verified (design state)

| Item | State |
|---|---|
| Acct 1 homepage design (msg 54) | DONE, verified |
| Acct 1 unification (all pages, one identity) | STALLED — 11 inspection-only pauses; no merged artifact |
| Acct 2 model page + trust + cases | DONE, verified (parent, 2026-11-28/29) |
| Acct 2 admin + accounts (artifact HqWEexMyjk2xr5mutQAH8R) | COMPLETE per Claude (2026-12-01 21:42 EET), Claude self-tested; **yoyo has NOT independently verified the sections behind the login screens** |
| Acct 3 payment page + completion | DONE, verified |
| Acct 3 service page (4 GSAP scenes) | DONE, verified (2026-11-30) |
| Acct 3 Activation Lock wording (title + line only) | PARTIAL — desktop AR/dark only; steps + timeline still present; mobile unchanged; EN/light unverified |
| Backend code (Neon + routes + AI system + hardening) | Built + `tsc`/`build` green + security reviews zero findings (round 2); **live verification pending** |
| Live site (booxstore.dev) | Old September CLI code; SEO fixes NOT live; sitemap 404 |

### §1.7 Still missing (ChatGPT must NOT invent any of these)

Rhyme line pick (3 options, unanswered — gates Acct 1 Stage 2); real
prices (owner enters them in admin himself — never set, invented, or
asked for by yoyo); real installment terms (banks, durations, down
payment, fees); «كسر زيرو» definition (Passport wording, owner approval);
shop hours, address confirmation, warranty terms; social links
(Facebook/TikTok/Instagram URLs); Activation Lock decision (delete steps
entirely vs. descriptions only); expense categories + final inventory
model list (Claude's open questions, Acct 2 Stage 3); invoice/receipt
printing for sales; availability notifications channel (WhatsApp/SMS vs.
in-site only); how to re-contact a guest who closes the page. Every one
of these stays a placeholder the owner fills in admin — ChatGPT must build
with placeholders, never invented values.

## §2 — The ChatGPT brief (thinking mode)

### §2.1 Which ChatGPT, which chat

- **Account:** yehiahelal984@gmail.com — **free plan** (verified
  2026-11-26/27; the account holds the KING ERP chats).
- **Thinking mode: ON** — the owner's explicit instruction for this
  rebuild («بوضع التفكير»). The send must enable it before sending; the
  reply's thinking time is recorded (as with the KING ERP reviews).
- **Fresh chat — a NEW ChatGPT chat for Boox, created for this rebuild.**
  **DO NOT send Boox work to the KING ERP review chat (2)**
  https://chatgpt.com/c/6b0d688b-fa0c-83ea-af5b-7c1add16cd12 — that chat
  holds the v10–v13 migration reviews and the G-0 chain; mixing Boox
  work into it would contaminate both threads.
- **Who sends:** yoyo prepares the package + the exact message; the owner
  approves the exact message first; yoyo sends it via the browser (same
  pattern as the KING ERP sends: account verified in-browser before
  sending, message pasted verbatim, attachments as listed in §2.3).

### §2.2 Free-plan constraints (honest limits — shape the send)

- ChatGPT free has message/file limits per window (usage resets on a
  5-hour cycle, as seen with the Claude free accounts). The package in
  §2.3 is ~5–6 MB of files; **if it does not fit in one message, send it
  in the order listed, one or two files per message, and confirm ChatGPT
  received each part before continuing** — never assume an attachment
  arrived.
- ChatGPT **cannot run the code, cannot deploy, and cannot touch the
  repo/Vercel/Neon**. It produces code and files; execution, verification,
  and deployment stay with yoyo/Codex under the owner's approvals. The
  brief must say this explicitly so ChatGPT does not promise a live
  deployment.
- ChatGPT's image generation is NOT part of this rebuild (product photos
  are real files; the logo is the approved neon PNG; illustrations are
  professional SVG per the locked rules). Do not ask it for images.

### §2.3 The package to send (in this order; sizes from disk)

| # | File | Size | Why it is in the package |
|---|---|---|---|
| 1 | The brief message itself (§2.4 + §2.6, owner-approved text) | — | The instruction; thinking mode ON |
| 2 | `unification-package/acct2-model-page.html` | 410 KB | Finished model page (design reference) |
| 3 | `unification-package/acct3-payment-service.html` | 3.6 MB | Finished payment + services pages (design reference; pre-motion-upgrade snapshot — the 4 GSAP scenes live only in the Acct 3 artifact, noted in the brief) |
| 4 | `unification-package/acct2-DESIGN-PLAN.md` | 66 KB | Updated design plan (§12 icons, §13 dual pricing) |
| 5 | `unification-package/acct2-CLAUDE-BRIEF.md` | 10 KB | Updated brief (zero emoji, dual pricing) |
| 6 | `unification-package/boox-store-logo-neon.png` | 401 KB | The ONLY logo (original neon) |
| 7 | `DESIGN-PLAN.md` | 467 lines | Tokens, motion, model/color system, payment, icons, dashboard |
| 8 | `CLAUDE-BRIEF.md` | 26 lines | Locked decisions, known live-site problems |
| 9 | `boox-store-work/AGENTS.md` | — | Engineering bar (one place per concern, typed, versioned migrations, no hardcoding, tsc+build green) |
| 10 | `NEON-MIGRATION-PLAN.md` + `neon/0001_init.sql` + `neon/0002_chat_system.sql` + `neon/0003_security_hardening.sql` | — | Backend schema as built + as run on live Neon |
| 11 | `AI-CUSTOMER-SERVICE-SYSTEM.md` + `AI-SUPPORT-V1-TESTS.md` | — | AI system spec (in-house brain, no external provider, guardrails) |
| 12 | `SEO-PLAN.md` | 113 lines | Sitemap, metadata, JSON-LD, Search Console steps |
| 13 | `INCOMPLETE-PAGES.md` | 381 lines | Page-by-page audit of the old site (what is broken/missing) |
| 14 | `BLUEPRINT-DRAFT.md` | 287 lines | Master architecture (DRAFT — marked as such) |
| 15 | Repo reference: `https://github.com/YehiaHelal-pix/boox-store` (public), branch `boox-store-2` @ `5da0080`, `main` @ `4d70091` | — | The code as it stands. **Note for the send:** the local tree is dirty (uncommitted work, BLUEPRINT-DRAFT §7) — the brief must state which snapshot ChatGPT gets (pushed `boox-store-2` @ `5da0080` vs. a working-tree ZIP) and the owner must confirm it. Do NOT send a dirty-tree ZIP without saying so. |

### §2.4 Locked decisions (go into the brief verbatim — do not re-litigate)

Original neon logo ONLY (v2 new logo REJECTED 2026-11-28 15:31 EET);
Alexandria 800/900 headlines + IBM Plex Sans Arabic body; midnight
`#050507`, titanium `#F5F5F7`, red `#FF3B30` for PRICE only — **NO red
buttons anywhere** (general rule, 2026-12-01; buttons follow the Acct 1
homepage v3 approach); transform/opacity motion only +
`prefers-reduced-motion`; AR + EN RTL/LTR with «ع»/«E» letter switcher;
dark + light themes; dual pricing (new = price shown, used «كسر زيرو» =
«اطلب عرض سعر» via admin-reply loop — never a shown price for used);
condition grades «جديد» + «كسر زيرو» ONLY; unavailable product = faded
photo only, nothing written, tap opens «نبّهني لما يتوفر»; comments only
after admin review (admin knows every commenter's real identity, can
delete/reorder); admin = SEPARATE password-protected site, NO admin link
anywhere in the store UI; NO legal disclaimer anywhere in the UI; zero
emoji, professional SVG only; social icons = smoky-neon squircle
(iPad dark-mode shape); Dynamic Island search; search filter chips + FLIP
animation; GSAP for cinematic scroll scenes; frosted glass on FLOATING
LAYERS ONLY, STRONG frost, must NOT slow the site; products sync whenever
online (stale-while-revalidate + versioned cache invalidation); login =
name + phone + 4-digit password, passwords visible in admin by the
owner's explicit choice (with the attempt-limit + temporary-lock + audit
log the implementation must add, per Claude's security note); installments
= admin-entered calculator the customer runs on the site; shop address
منشأة القناطر (invoice footer «كورنيش النيل - المناشي البلد»); KING
PHONE = the diagnostic program's name ONLY, never the site name;
Activation Lock wording = title + one formal line ONLY («إزالة قفل
التنشيط» + «خدمة رسمية من بوكس ستور.» / «Activation Lock Removal» +
«An official service from Boox Store.») — never spell out the method;
payments = manual Vodafone Cash + InstaPay to 01113614021, reference +
screenshot proof, status «بانتظار تأكيد الدفع من المتجر», never «paid»
before the owner confirms; WhatsApp number + all social accounts are
admin-editable settings, never hardcoded; no fake ratings/reviews; no
invented prices, rates, or claims; the shop is NOT Apple-authorized —
never claim it.

### §2.5 Backend spec (what ChatGPT is building from / against)

- **Database:** Neon `boox-store` (`still-grass-94993985`, EU Central 1,
  PG 18, Free, DB `neondb`). Schema = `neon/0001` (18 tables: products,
  categories, trade_requests, shops, maintenance_requests,
  filter_definitions, site_settings, orders, leads, admin_users,
  admin_activity_log, homepage_sections, smart_invoice_data,
  reservations, dashboard_stats, customer_sessions, callback_requests,
  product_images) + `neon/0002` (5 support tables + seed knowledge) +
  `neon/0003` (hardening: `shop_id` FK, LOWER() unique indexes,
  `password_hash` dropped, knowledge intent UNIQUE). **No RLS, no
  least-privilege DB role yet** — access control is enforced in the API
  routes (admin-only server checks). RLS design + least-privilege role
  are open owner decisions.
- **Data layer:** `src/lib/db.ts` (lazy `pg` Pool) + `src/lib/supabase/
  queries.ts` (live SQL layer, historical name only). All 26 original
  routes converted to SQL + 5 new routes (callbacks, reservations,
  customer-sessions, uploads, track) + 11 admin support routes + 2
  customer support routes = 44 `route.ts` files. Response shapes
  preserved.
- **Auth:** Neon Managed Better Auth (email+password; `neon_auth` schema,
  9 tables) for the admin; customer login = name + phone + 4-digit
  password (HMAC session cookie `boox_session`, HttpOnly) + guest login.
- **AI customer-service system:** in-house deterministic brain
  (`src/lib/support/` — normalize, intents, entities, guardrails,
  replies, brain, queries, validation, admin-guard, client); conversation
  API `POST /api/support/chat`, `GET /api/support/chat/[id]`; admin inbox
  + takeover + knowledge editor + admin-approved learning proposals;
  guardrails: never invents a price/stock/promise/date; money actions
  admin-only; every auto-answer logged with its source.
- **Admin site (separate):** customer installments (detail), P&L,
  inventory, purchases, sales — modular control center + AI support
  inbox; product main-image change/delete/replace from the admin product
  page (owner, 2026-12-01); images live in object storage only (never
  Postgres/disk) — **object storage provider is still an open owner
  decision** (uploads currently land on disk under `public/images/`,
  which fails on read-only serverless).
- **Installments calculator:** admin enters financier, down payment,
  duration, total, installments, fees; the customer calculates it himself
  on the site. Real terms still owed by the owner.
- **Payments:** manual Vodafone Cash + InstaPay to 01113614021 (§2.4).
- **SEO:** dynamic sitemap (`src/app/sitemap.ts`, force-dynamic, lazy DB
  client — the build runs with NO env vars and must pass without them),
  Arabic-first metadata, JSON-LD (LocalBusiness + Product), canonical +
  hreflang ar/en. (The SEO fixes are in `main` @ `4d70091` but NOT live
  — §1.4.)

### §2.6 Questions ChatGPT must answer BEFORE building (in the brief)

1. **Backend: extend or rebuild from scratch?** The backend in `main`
   is built, `tsc`+`build` green, security-reviewed with zero findings
   after round 2. Does it build on `neon/0001–0003` + the 44 converted
   routes (keeping the verified work), or rebuild from scratch — and if
   from scratch, what exactly is wrong with the existing backend that
   justifies discarding verified work?
2. **Frontend: whose design?** Does it build the frontend from the
   Claude unified design (artifacts + package, §2.3 items 2–8), or does
   it design its own frontend? If its own, how does it honor every
   locked decision in §2.4?
3. **What is the deliverable shape?** One single HTML file (reading A),
   a Next.js repo (reading C), or something else — and how does it deploy
   to Vercel on `booxstore.dev` given the project is NOT git-connected
   (§1.4)?
4. **The 4-digit customer password:** how does it implement the attempt
   limit + temporary lock + audit log of who viewed passwords (Claude's
   security note), while keeping passwords visible in admin per the
   owner's explicit choice?
5. **Missing owner data (§1.7):** confirm it builds every missing value
   as an admin-editable placeholder and never invents a price, rate,
   term, or claim.
6. **Migration path:** if it rebuilds the backend, how do the live Neon
   schema + the (empty/demo) data migrate, and what is the rollback if
   the new build fails verification?

### §2.7 What ChatGPT must NOT do

No invented prices, ratings, reviews, rates, terms, hours, or claims. No
legal disclaimer in the UI. No admin link anywhere in the store UI. No
external AI provider for the customer-service brain (in-house only, per
the owner's order). No deleting anything — no repo, branch, database,
deployment, or file. No touching KING ERP, its repo, or its chats. No
deploying to production. No promising a live deployment date. No
changing the Activation Lock wording. No red buttons. No emoji.

## §3 — Deletion scope proposal

### §3.1 The rule (non-negotiable)

**NOTHING is deleted until ALL THREE hold:** (1) the owner confirms the
EXACT deletion scope in writing (which items in §3.2, by letter); (2) the
new build is verified LIVE on `booxstore.dev` (not just in preview);
(3) the preservation checklist in §3.3 is confirmed complete. Any one
missing = no deletion, no exceptions. Deletion is irreversible for the
remote items (repo, Neon DB, Vercel project) — a local clone is a copy,
not an undo button for the live services.

### §3.2 Candidates — each "old one" with what deleting it destroys

| # | Candidate "old one" | What it is today | What deleting it destroys | What must be preserved first | Reversible? |
|---|---|---|---|---|---|
| A | **Live Vercel production deployment** (the September CLI build currently serving `booxstore.dev`) | Deployment `8kF9xHTAmahHVg8Sd6dMCbn5HJUi` (redeploy of `J5T4zTYUJ`, 2026-09-11), Ready/Current | The live site goes dark until a new deployment lands; Google's indexed pages 404 | The new build verified live FIRST (§3.1); the deployment's build logs | Only by redeploying (the code is the September snapshot — its source is a CLI deploy, not git, so the exact source tree may not exist anywhere except the deployment itself) |
| B | **Vercel project `boox-store` (whole project)** | The project holding all deployments, the `booxstore.dev` + `boox-store.vercel.app` domain bindings, env vars, deployment history | Domains unbound, env vars lost, deployment history lost, `booxstore.dev` stops resolving to anything until re-pointed | Domain DNS records (Name.com), env var values (`DATABASE_URL`, `NEON_AUTH_*`, `SESSION_COOKIE_SECRET` — owner-held, never in chat), the new project's deployment ready | No — project deletion is permanent |
| C | **GitHub repo `YehiaHelal-pix/boox-store`** (all branches + PRs + history) | `main` @ `4d70091`, `boox-store-2` @ `5da0080`, `add/iphone-official-photos` (PR #12), PR history (#12, #13 merged), issues, CI | All code history, all PRs, the photos branch, CI history | The local clone (`~/workspace/boox-store-work/`, branch `boox-store-2` @ `5da0080` + local `main` + `backup/boox-store-2-932ec01`) — **but the local tree is DIRTY (uncommitted work)**; commit or stash the dirty tree first, and push every local branch to a backup remote before any deletion | No — GitHub deletion is permanent (the local clone survives, but the remote, PRs, and CI do not) |
| D | **Neon database `boox-store`** (`still-grass-94993985`) | Live DB: 18 + 5 tables from `0001–0003`; data is nearly empty (dashboard_stats seed 1 row + support knowledge seeds — the old site had no real data, per the owner 2026-11-29 16:03 EET) | Schema + all rows + Better Auth (`neon_auth`, 9 tables) + the connection strings | `pg_dump` of the live DB (schema + data) + the `neon/*.sql` files (already in the repo) + the auth configuration | No — Neon project deletion is permanent (re-creatable from the SQL files, but the live state must be rebuilt) |
| E | **Old design/working files** | `legacy/` (old static site, 21 files) + `اقساط/` (separate Vite installments app) + ~25 `.bat`/`.ps1` deploy scripts + JSON dumps + old logo packs (`boox-logo-pack-v1-pre-neon.zip`, `boox-logo-pack-v2.zip`) + `unification-package/` working files | Working history + the old static site + the deploy scripts (some still referenced in docs) | The unification package contents (they are the design source for the rebuild — §2.3 items 2–6); the neon logo PNG; the `.bat` scripts' knowledge (what they did — most are superseded by the Vercel dashboard) | Yes, from the local clone / backups — the lowest-risk deletion |
| F | **Old `boox-store.vercel.app` domain/link** | The Vercel-assigned domain (still live as a deployment domain); the Google Business Profile link was already switched (old-link deletion submitted to Google 2026-11-30 15:56, pending Google review) | The fallback URL if `booxstore.dev` fails; old indexed links | Nothing — the domain is a Vercel alias, not data; confirm `booxstore.dev` serves correctly first | Yes — re-assignable in the Vercel dashboard |

> **Already deleted — NOT a candidate:** the old Boox Supabase project
> `jwjpsfaqohftsytdceoz` was DELETED 2026-11-29 ~23:19 EET (its leaked
> keys are dead). Do not list it as something to delete again.

### §3.3 Preservation checklist (before ANY deletion)

- [ ] Local clone committed or stashed: the dirty tree in
  `~/workspace/boox-store-work/` (BLUEPRINT-DRAFT §7 commit grouping)
  is committed to `boox-store-2` or backed up; every local branch
  (`main`, `boox-store-2`, `backup/boox-store-2-932ec01`) pushed to a
  backup remote or copied off-machine.
- [ ] `pg_dump` of live Neon `boox-store` (schema + data) saved under
  `~/workspace/boox-store-work/` with its SHA recorded.
- [ ] Vercel env vars exported by the owner (from the dashboard — never
  in chat) and stored in the owner's password manager.
- [ ] The unification package + all working docs copied to a backup
  location (they are the rebuild's input — §2.3).
- [ ] Search Console property + Google Business Profile state noted
  (verification TXT record stays in Name.com DNS — removing it can lose
  verification).
- [ ] The new build verified LIVE on `booxstore.dev` (sitemap 200,
  homepage + one model page + payment page load, admin login works).

### §3.4 Recommended scope (PROPOSAL for the owner — not a decision)

Delete **only A** (the old production deployment) after the new build is
verified live, and **E** (the old working files) after the rebuild is
complete — and keep **B, C, D, F** until the new site has run live for a
settling period the owner sets. Rationale: A is the only item whose
deletion is the point of the rebuild (the old code stops serving); C and
D are the rebuild's own foundation (the repo holds the backend code and
the migrations; the Neon DB holds the live schema); B is the deployment
target; F is a harmless fallback. If ChatGPT rebuilds the backend from
scratch on a NEW database (Q-R4 = rebuild), D becomes a deletion
candidate too — but only after the new DB is verified live with the data
migrated.

## §4 — Sequencing with gates

| Phase | What happens | Gate (whose approval) | Exit criteria |
|---|---|---|---|
| **0 — Approve this plan** | Owner reads this plan + answers Q-R1…Q-R7 (§6) | **Owner** — approves the plan and the scope answers | Plan approved; Q-R1…Q-R7 answered in writing |
| **1 — Prepare the package** | Assemble §2.3 in order; verify every file exists + sizes + SHAs; write the exact brief message (thinking mode ON, fresh chat); confirm which repo snapshot ChatGPT gets (pushed `boox-store-2` @ `5da0080` vs. working-tree ZIP) | **Owner** — approves the exact brief text + the package list | Package verified on disk; brief text approved verbatim |
| **2 — Send to ChatGPT** | Open a FRESH ChatGPT chat (NOT the KING ERP review chat); enable thinking mode; send the brief + package in order; confirm receipt of each part | **Owner** — the send itself (separate approval, as with every ChatGPT send) | Message sent verbatim; ChatGPT confirms receipt of all parts |
| **3 — ChatGPT answers §2.6 first** | ChatGPT answers the six pre-build questions (extend vs. rebuild, whose frontend, deliverable shape, 4-digit password security, missing-data placeholders, migration/rollback) — **no code lands yet** | **Owner** — reviews ChatGPT's answers + build plan | Build plan approved; any answer that contradicts §2.4/§2.7 is rejected and re-asked |
| **4 — Build** | ChatGPT produces the code/files (backend ± frontend per Q-R3/Q-R4); yoyo/Codex receive it on a branch (`boox-store-2` or a new rebuild branch — owner confirms), verify `tsc` + `build` green, run the independent security review (standing rule: fresh reviewer, CRITICAL/HIGH block delivery) | **Owner** — approves each PR/merge as today (no merge without his explicit approval) | Code on a branch, green CI, security review with no CRITICAL/HIGH (or explicit acceptance) |
| **5 — Verify** | Live preview on Vercel (preview deployment, NOT production): sitemap 200, homepage + model + payment + services + admin login, AR/EN, dark/light, mobile 390px, no console errors; AI conversation tests; the missing-data placeholders confirmed present (no invented values) | **Owner** — final verdict on the preview (the standing frontend-approval gate, unless Q-R3 superseded it — see §5.5) | Preview verified against the §2.4 locked decisions, item by item |
| **6 — Deploy new** | Deploy the verified build to production on `booxstore.dev` — via the route decided in Phase 0/1: connect the Vercel project to GitHub (recommended — fixes the §1.4 root cause) or CLI deploy from the verified code. Submit `sitemap.xml` in Search Console; request indexing for `/`, `/products`, `/services` + top model pages | **Owner** — deploy approval (separate, as always) | New build live on `booxstore.dev`; sitemap 200; robots.txt points to `booxstore.dev/sitemap.xml` |
| **7 — Delete old** | ONLY after Phase 6 is verified live + §3.3 is complete: delete exactly the scope confirmed in Phase 0 (§3.2 letters), in the order A → E → (B/C/D/F only if confirmed) | **Owner** — confirms the exact scope again at this point (second confirmation, same letters) | Deletion executed as confirmed; live site still serving the new build; backups confirmed intact |

**What never happens in any phase:** no send without the owner's
approval of the exact text; no merge/deploy without his explicit
approval; no deletion before Phase 7; no invented prices/data; no
touching KING ERP (repo, chats, relay, or review chain).

## §5 — How the rebuild interacts with the still-open items

### §5.1 Acct 1 unification (stalled 11×) — three options, owner's call

| Option | What happens | Consequence |
|---|---|---|
| **(i) Continue in parallel** | The 19:52 EET Continue loop keeps running (next: `claude-continue-acct1-1952`) while the rebuild is prepared | Burns free-usage windows on a loop that has produced only file inspections 11 times in a row; if it ever succeeds, its merged artifact becomes reading-A input for ChatGPT |
| **(ii) Pause** | Stop the Continue loop until the rebuild scope (Q-R1/Q-R3) is decided | Saves the free-usage windows; the unification can resume later if the rebuild keeps the Claude design (Q-R3 = build from Claude design) |
| **(iii) Supersede** | Stop the unification entirely; ChatGPT does the unification itself (or designs its own frontend) | Ends the 11-stall loop; the Acct 1 homepage design (msg 54, DONE) is still usable as input, but the unification work is abandoned |

**Plan's recommendation (labeled as such, NOT a decision): (ii) Pause.**
The loop has failed 11 times the same way; pressing Continue again
before the rebuild scope is decided spends the scarcest resource (free
usage) on a stalled task. The owner decides.

### §5.2 SEO deploy (sitemap still 404) — on hold, with a cost

The SEO deploy is **on hold pending the rebuild scope** (parent,
2026-12-02). The tension, stated plainly: Google has STARTED indexing
the site (impressions from 2026-11-30, §1.4) while the sitemap is 404
and the live code is September's. If the rebuild takes weeks, the old
site keeps ranking (or failing to rank) on broken SEO. Mitigations the
owner can pick: (a) deploy the SEO fixes to the old site NOW via CLI
from `main` @ `4d70091` (one CLI deploy — fixes the sitemap while the
rebuild runs); (b) leave it and let the rebuild ship the sitemap from
day one (Phase 6). **The rebuild's new site must ship the sitemap,
metadata, and JSON-LD from its first live deploy — no repeat of the
404.**

### §5.3 Codex implementation queue (CODEX-TASKS.md)

- **Task 1 (photos PR #12 → `boox-store-2`) is INDEPENDENT of the
  rebuild** — the 46 official photos are needed by any frontend (Claude
  or ChatGPT). It can proceed on its own track.
- **Tasks 2+ (redesign implementation, one page per PR) are SUSPENDED
  pending Q-R3/Q-R4.** They were gated on "Claude finishes COMPLETELY +
  owner's verdict"; the ChatGPT rebuild changes the implementation route.
  If Q-R3 = ChatGPT builds the frontend, Tasks 2+ are superseded by the
  rebuild (Codex/Codex-accounts would implement ChatGPT's output
  instead, under the same one-task-at-a-time + PR rules). If Q-R3 =
  backend only, Tasks 2+ resume unchanged once the gate clears.
- The Codex free-account plan (two free accounts, then yoyo) is
  unchanged by this plan; the rebuild does not add a Codex dependency.

### §5.4 PR #13's already-merged code (main @ 4d70091)

The backend in `main` is **verified work**: `tsc` + `build` green,
independent security reviews with no CRITICAL/HIGH after round 2, all
three Neon migrations run live with zero errors. Rebuilding the backend
from scratch (Q-R4 = rebuild) **discards that verified work** and
re-opens every verification (live env-var testing, AI conversation
tests, hardening) from zero. The plan requires ChatGPT to justify a
from-scratch rebuild against that cost (§2.6 Q1) — the default, unless
ChatGPT shows a concrete defect, is to **extend** the existing backend.

### §5.5 The frontend approval gate — three readings

The standing gate (2026-11-26): **no frontend is approved until Claude
finishes COMPLETELY + the owner's explicit verdict.**

| Reading | Gate status | What it means |
|---|---|---|
| **(a) ChatGPT builds FROM the Claude design** | Gate STANDS | Claude must finish (unification + Activation Lock wording) and the owner must give his verdict before ChatGPT builds the frontend. ChatGPT's backend work (on the existing spec) may start earlier. |
| **(b) ChatGPT REPLACES the Claude design** | Gate SUPERSEDED | Needs the owner's EXPLICIT word that the Claude design work is abandoned/superseded — the gate was his own standing rule, so only he can lift it. The Claude artifacts remain as reference, not as the design. |
| **(c) ChatGPT builds BACKEND ONLY** | Gate UNCHANGED | Frontend stays Claude's; the rebuild is a backend rebuild only; "the complete site file" is then the Claude unified artifact + the ChatGPT backend. |

**Q-R3 asks the owner to pick (a), (b), or (c).** The plan does not pick.

### §5.6 Activation Lock wording (still pending)

The approved wording (title + one formal line, 2026-11-30 14:14 EET)
stands in every reading. The open decision — delete the 3 steps +
timeline entirely, or delete only their descriptions — still needs the
owner's answer. It lives in the Acct 3 service page; whichever reading
wins, the rebuild must carry the approved title + line verbatim and
never spell out the method.

### §5.7 Other pending owner data (§1.7)

Nothing in the rebuild unblocks the rhyme pick, real prices,
installment terms, «كسر زيرو» definition, hours/address/warranty, or
social links. They stay owner-supplied, admin-entered, placeholder
until supplied. The rebuild must not be presented as a way around them.

## §6 — Owner questions (answer before any execution)

| # | Question | Why it blocks |
|---|---|---|
| **Q-R1** | What is "the complete site file"? — (A) the single unified Claude artifact, (B) the complete rebuild package for ChatGPT, or (C) the whole site codebase? (§1.5) | Determines what yoyo prepares in Phase 1 and what ChatGPT receives | **ANSWERED 2026-12-02 22:06 EET (owner, main chat): (C) the whole site codebase.** |
| **Q-R2** | What exactly is "the old one" to delete? — pick the exact letters from §3.2 (A–F). | Deletion is irreversible; nothing is deleted on a vague scope | **ANSWERED 2026-12-02 22:10 EET (owner, main chat): «الافضل» — the plan's recommended scope: A (old live production deployment) + E (old working files) only; B/C/D/F kept.** Deletion still gated by the §3.1 triple gate (scope confirmed + new build verified live + preservation checklist). **CLARIFIED 2026-12-09 14:20 EET (owner, side chat): «الموقع القديم الي يتحذف» — the old SITE is what gets deleted (old code + deployment + DB), replaced by the new site and deleted only after the new build is verified live (triple gate). Whether the GitHub repo itself is deleted depends on Q-R9.** |
| **Q-R3** | Does ChatGPT build the frontend too, or backend only? — (a) from the Claude design, (b) replaces the Claude design, or (c) backend only. (§5.5) | Decides whether the frontend-approval gate stands, is superseded, or is unchanged | **ANSWERED 2026-12-02 22:08 EET (owner, main chat): (c) backend only. SUPERSEDED 2026-12-09 14:19 EET (owner, side chat): full-site from-scratch build by Codex; frontend FROM Claude's assembled design (reading (a)) with Codex modifications, Apple graphics system. Owner's verdict: Claude's assembled frontend is good as the design input.** |
| **Q-R4** | Backend: extend the existing Neon schema + 44 routes, or rebuild from scratch? (§2.6 Q1, §5.4) | Rebuild discards verified work; extend keeps it | **ANSWERED 2026-12-02 22:09 EET (owner, main chat): extend — يكمل على الموجود. REVERSED 2026-12-09 14:17 EET (owner, side chat): rebuild from scratch — «نبني الموقع من الصفر».** This supersedes the Dec 2 extend decision. Consequences: §2.6 Q1 and §5.4 now point at a from-scratch backend; D (Neon DB) becomes a deletion candidate per §3.4, only after a new DB is verified live with data migrated; the §3.1 triple gate still applies — nothing is deleted before the new build is verified live. |
| **Q-R5** | Acct 1 unification: (i) continue in parallel, (ii) pause, or (iii) supersede? (§5.1) | The 19:52 EET Continue loop is scheduled; it needs a decision before it fires again | **ANSWERED 2026-12-02 22:09 EET (owner, main chat): (i) continue — يكمل.** The 12:52 AM Continue stays scheduled. |
| **Q-R6** | Codex Tasks 2+: suspend pending the rebuild, or keep as the implementation route? (§5.3) | Avoids two implementation routes running at once |
| **Q-R7** | Do you approve this plan + the §2.3 package list + the Phase 0→1 handoff? | No Phase 1 work starts without it |
| **Q-R8** | Who builds the from-scratch site — ChatGPT (thinking mode, original Dec 2 plan) or Codex (current implementation path, Dec 8 order)? | Decides the whole execution route (package + send via browser vs. local CLI build) | **ANSWERED 2026-12-09 14:19 EET (owner, side chat): Codex — «كودكس الي ينفذه».** |
| **Q-R9** | Where does the new from-scratch code live — a new branch in the same repo, or a brand-new repo? | Decides whether the old repo is deleted (new repo) or only its old branches (new branch) | **OPEN — asked 2026-12-09 14:20 EET.** |

**Future decisions (NOT blocking Phase 0–2, noted here so they are not
forgotten):** the deploy route for the new build (connect Vercel to
GitHub vs. CLI deploy — Phase 6); the object-storage provider for
uploads; the RLS + least-privilege DB role design; the settling period
after which B/C/D/F may be deleted (§3.4).

## §7 — What this plan deliberately does NOT do

- No message sent to ChatGPT (no fresh chat opened, no brief sent).
- No file, deployment, repo, database, or domain deleted.
- No code written, changed, merged, or deployed.
- No change to KING ERP (repo, chats, relay, review chain) or to the
  KING ERP review chat (2).
- No claim that the unified design file exists — it does not, yet
  (§1.5 reading A).
- No invented prices, data, rates, terms, or claims anywhere in the
  package.
- No decision made for the owner — every §6 question is his, and every
  gate in §4 names whose approval it needs.

---

*Plan file: `~/workspace/boox-store-work/REBUILD-PLAN.md` — drafted
2026-12-02 ~18:30 EET by a fresh planning agent (parent-verified before
delivery, per the standing pattern). Sources pinned inline: side chat
`a49e37b6-263c-474f-9b97-3b3e9344b3be`, `~/workspace/boox-store-work/`
(disk state read 2026-12-02 ~18:30 EET), `~/memory/2026-12-01.md`,
`~/memory/2026-12-02.md`, `~/MEMORY.md` (Boox section).*
