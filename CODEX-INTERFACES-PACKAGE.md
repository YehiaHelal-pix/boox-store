# Boox Store — FINISHED-INTERFACES package for Codex

Prepared 2026-12-08 ~16:22 EET. Owner orders Dec 8 ~16:15–16:18 EET:
«واكمل عليه بدل كلود واعطيه الوجهات الخاصه بالموقع ايضا» and
«اديله جميع الوجهات الي خلصت وخليه يكمل باعلي احترافيه ممكن وابداع» —
give Codex ALL the finished interfaces and let it continue with the
highest possible professionalism and creativity, INSTEAD of Claude.

## 0. The gate override (read this first)

**Old standing gate (2026-11-26):** no frontend implementation until
Claude finishes COMPLETELY with all details AND the owner gives his
explicit verdict. Recorded in `CODEX-TASKS.md` ("Tasks 2+ — START ONLY
after Claude finishes COMPLETELY…") and in `REBUILD-PLAN.md` §5.5
(Q-R3 answer Dec 2: ChatGPT builds backend only, frontend stays the
Claude design, gate stands).

**The Dec 8 override (owner, Dec 8 ~16:15–16:18 EET):** Codex continues
INSTEAD of Claude, using the finished interfaces below. Claude's
account-1 unification has stalled at 13 consecutive inspection-only
pauses with no merged artifact. This override lifts the wait-on-Claude
gate FOR CODEX ONLY: Codex does NOT wait for Claude to finish
unification. It implements from the finished interfaces in §1, and
performs the unification itself IN CODE (§2, item 1).

What the override does NOT change: no push/merge/deploy without the
owner's explicit approval per action; no invented prices/data; the
owner's final verdict is still required before anything ships live.

## 1. Mission

Continue building the Boox Store site (booxstore.dev) from the finished
interfaces below, with maximum professionalism and creativity. The site
is a Next.js storefront for an iPhone/accessories/repair shop in Cairo
(Arabic RTL first, AR+EN, dark+light). You implement the finished
designs in real code on branch `boox-store-2`, one task at a time, one
PR per task, and you complete what Claude left stalled — creatively,
inside the locked rules in §4. Where the design is unfinished, you
design the missing piece yourself to the same standard (Apple-craft,
Boox identity), except for the items in §3 marked "owner decision" —
those you leave as clearly-marked placeholders and never invent.

## 2. Finished interfaces inventory (verified — see §7 for how each was verified)

### 2.1 Homepage design — Acct 1, DONE (design only, not code)
- Chat «إعادة تصميم متجر Boox»: https://claude.ai/chat/1b6a3a7f-fff4-43d3-b4bc-0b3d832be484
- Artifact «Boox Store — ورقة المراجع + معاينة v3»: https://claude.ai/artifact/4u9oiah4ws7xnFH6qPHVxn — 15 boards.
- State: homepage design (msg 54) DONE and verified (REBUILD-PLAN §1.6).
  The later Stage-1 task items on the same page (Dynamic Island search,
  filter + FLIP animation, «لاقي جهازك» quiz, font proposals) are NOT
  done — see §3.
- Local copy: none (artifact only; the unification package holds the
  other accounts' pages, not this one).
- Known divergences recorded in the Nov 28 review (do NOT copy these):
  dark is the #0C1222 family, not locked #050507; no prices anywhere;
  social icons are dark rectangular text buttons, not smoky squircle;
  reference sheet + «لوحة التحكم (انتقلت)» boards are Arabic+light only;
  no battery section/ring anywhere; «لوحة التحكم (انتقلت)» board still
  present (must be deleted in unification).

### 2.2 Model page (iPhone 18 Pro Max) — Acct 2, DONE + VERIFIED
- Chat: https://claude.ai/chat/2f936bfc-172e-408d-bab5-e0e54d5d0385
- Artifact: https://claude.ai/artifact/FmjvRm8B8zAn7GYd8KgpWy
- Local copy: `unification-package/acct2-model-page.html` (410 KB).
- DONE 2026-11-29 12:38 EET, verified by yoyo (live interaction + pixel
  measurement + exported HTML code check, Nov 28 15:09 EET; fixes
  re-verified Nov 28 15:14 and Nov 29 12:38 EET; VERIFIED INTACT again
  Dec 4 ~13:02 EET). 7/9 rules applied.
- Contains: color picker + 3D coverflow (photos, no WebGL), cases tab,
  share button (3 squircle buttons, same shape/size, smoky brand glow),
  comments (shown ONLY after admin review, starting EMPTY), unavailable = faded photo
  only, tax line, dual pricing FIXED (new shows XX,XXX ج.م in red +
  «اطلب الآن»; used shows NO price at all, only «اطلب عرض سعر»),
  4 official colors with real photos (no CSS recoloring), single
  request form with BX-#### order number + tracking card.
- Verified facts: colors dark #050507 / light #F5F5F7, red #FF3B30
  (also used for the active tab underline — a 4th use, outside the
  locked list; fix in unification); fonts Alexandria + IBM Plex Sans
  Arabic confirmed from code; zero emoji; one SVG icon set; new v2 neon
  logo in header — SUPERSEDED: original neon logo ONLY (decision
  Nov 28 15:31 EET), revert verified on the page Nov 29 12:38 EET
  (header, watermark .08 opacity, tab icon; no generated logo left).
- Known gaps (carry into your work): one photo per color; case types
  are placeholders; watermark NOT visible on model/comments/cases
  screens; "معاينة" button stays Arabic in EN mode; tax line shows a
  literal placeholder («الضريبة: عليه ضريبة — ........», owner value
  not entered yet); cases stay on «اطلب عرض سعر» (decided Nov 28).

### 2.3 Admin + accounts — Acct 2 chat, COMPLETE per Claude (NOT independently verified)
- Artifact «Boox Store | الحسابات والأدمن»: https://claude.ai/artifact/HqWEexMyjk2xr5mutQAH8R
  (old artifact 8857efbd redirects to it). NO local HTML copy exists.
- COMPLETE 2026-12-01 21:42 EET (msg 40 finished, no pause).
  Claude self-tested: 0 errors, 0 emoji, no mobile overflow, AR/EN,
  dark/light. **yoyo has NOT independently verified the sections behind
  the login screens** — treat as finished-per-Claude, verify it yourself
  before implementing from it. (This Stage 3 went to Acct 2 by owner
  decision «اكمل كما هي» — it is NOT Acct 3 work.)
- Covers: login (name + phone + 4-digit password + guest; passwords
  visible in admin per the owner's explicit decision), chat/support/AI
  (auto-reply is a simple knowledge-table search, not a real AI model),
  support inbox (filters/counter/take-over/return-to-AI/close),
  admin-approved learning suggestions, knowledge/rules editor,
  «أجهزتي» + profile, store settings (WhatsApp + all socials
  admin-editable/hideable, per-product WhatsApp toggle), business pages
  (installments, profit & loss, inventory, purchases, sales —
  interlinked; sale deducts inventory, opens installment plan, shows
  device at customer; purchase adds inventory; P&L computed from both).
  All business data is demo, badged «بيانات تجريبية».
- Test login per Claude: 01000000001 + any 4 digits.
- Security note from Claude (BINDING for implementation): a 4-digit
  password has only 10,000 possibilities — implementation MUST add an
  attempt limit + temporary lock + an audit log of who viewed passwords.
- Open questions Claude left (owner decisions, §3): do sales print an
  invoice/receipt? availability notifications via WhatsApp/SMS or
  in-site only? how to re-contact a guest who closes the page? Still
  needed from owner: hours, address, warranty, «كسر زيرو» definition,
  FB/IG/TikTok links, installment fee policy, expense categories, final
  inventory model list.

### 2.4 Payment page — Acct 3, DONE + VERIFIED
- Chat: https://claude.ai/chat/20dab1bf-c97e-444a-93fd-476b95e7574e
- Artifact: https://claude.ai/artifact/Cy73MCA86PQmu1VVbiqogS
- Local copies: `unification-package/acct3-payment-service.html`
  (3.6 MB, snapshot 2026-11-29 — PRE-motion-upgrade; the 4 GSAP scenes
  live only in the artifact, not in this file) and
  `unification-package/acct3-project.zip` (679 KB, 6 files:
  Main/Status/Mobile/Admin/Services/ServicesMobile + neon logo asset).
- DONE (Stage 1, Nov 28 13:50 EET) + payment completion DONE Nov 29
  15:49 EET (msg 17, reply complete, no usage pause). Verified by yoyo
  (Nov 28 15:08 EET review: colors EXACT — midnight #050507, titanium
  #F5F5F7, red #FF3B30 only on price/CTA, WhatsApp green only on
  WhatsApp buttons; zero emoji; SVG icons only; entry motion ~0.76 s).
- Contains: manual Vodafone Cash + InstaPay to 01113614021, transaction
  reference + screenshot proof, status «بانتظار تأكيد الدفع من المتجر»
  (never «paid» before owner confirms), WhatsApp send-details,
  EN + light versions for all 4 screens (Main/Status/Mobile/Admin) with
  ع/E + theme switchers, NEW rejected-transfer boards (desktop+mobile,
  «تعذّر تأكيد التحويل», reason box, WhatsApp follow-up button),
  admin board «إعدادات المتجر» card with WhatsApp number field
  (demo 201113614021 — live wiring is real-code work).
- Known gaps: installments page still pending real terms; one demo
  reason only; no admin board for a rejected order after decision; no
  second-proof screen; tab favicon still 🍎 (publish-tool limit —
  fixable in real code); admin board still has no logo; old white logo
  replaced by original neon on all 3 payment screens (verified by pixel
  measurement Nov 28 15:34 EET).

### 2.5 Service page «طلباتك» — Acct 3, DONE + VERIFIED
- Same chat + artifact as §2.4.
- DONE (Stage 1, Nov 28 15:42 EET) + motion upgrade DONE Nov 30 ~13:23
  EET (msg 19, reply 20 complete, Sonnet/Medium, no usage pause):
  4 real GSAP scroll-synced cinematic scenes — maintenance teardown
  (faulty screen → disassembly → logo-bearing processor scanned by
  KING PHONE → reassembly), activation lock (3 stages, approved
  wording only), trade-in (old iPhone 11 → chosen phone + approved
  slogan verbatim), delivery (courier by car from منشأة القناطر).
  English complete, iPad-style contact icons theme-aware, ع/E + theme
  switchers work, tested AR/EN dark/light + 390 px mobile, no overflow.
- **Activation Lock wording — FINISHED + VERIFIED LIVE Dec 4 12:59–
  13:03 EET:** title «إزالة قفل التنشيط» + ONE formal line
  «خدمة رسمية من بوكس ستور.» ONLY (EN: «Activation Lock Removal» +
  «An official service from Boox Store.»). The 3 process-explaining
  steps AND the «1 قفل / 2 مستندات / 3 طلب / 4 قرار» timeline are
  DELETED from BOTH services boards (desktop + mobile) — verified on
  the artifact itself. Never spell out the method anywhere; the service
  IS the official route (box + proof of ownership → formal Activation
  Lock removal request to Apple). Source:
  `ICLOUD-WORDING-APPROVED.md`; verification against Apple's own
  support page: `ICLOUD-WORDING-VERIFICATION.md`
  (https://support.apple.com/en-us/108934).
- Known gaps: vector scroll art (not a 3D model of a real device);
  Canvas auto-loops; scroll-sync in full-window view; GSAP as uploaded
  files in preview (bundle it in real code); form NOT wired to
  WhatsApp/owner dashboard; installments still gated on real terms;
  maintenance prices are XXX placeholders; English activation-lock
  wording is a faithful translation needing the owner's approval;
  KING PHONE screens are illustrative (no real screenshots).

### 2.6 Logo — finished, ONE logo only
- `unification-package/boox-store-logo-neon.png` (401 KB) — the ORIGINAL
  neon logo. Decision Nov 28 15:31 EET: original neon ONLY; the v2 new
  logo is REJECTED (its pack files `boox-logo-pack-v1-pre-neon.zip` /
  `boox-logo-pack-v2.zip` still exist on disk — out of scope, do not use).
- Applied + verified on the model page and all 3 payment screens.

## 3. Unfinished / stalled — Codex must complete these

In order (do Task 1 first, then unification, then the rest one at a
time, one PR each):

1. **Task 1 — Land the iPhone photos on boox-store-2.** PR #12 (branch
   `add/iphone-official-photos`) adds 46 iPhone photos (47 files in
   the PR) under `public/images/iphone-official/`. Open a PR from
   `add/iphone-official-photos` into `boox-store-2`, CI green. Do NOT
   target `main`. **VERIFIED NOT DONE Dec 8: `public/images/
   iphone-official/` does not exist in the working copy.**
2. **Unification IN CODE (Claude's artifact unification is stalled).**
   Acct 1 unification (msg 55/84): 13 consecutive inspection-only
   pauses, artifact unchanged at 15 boards, «لوحة التحكم (انتقلت)»
   board still present. Merge the finished pages (§2.1–2.5) into ONE
   coherent implementation with one tokens/motion/icon system: fix
   midnight to #050507, logo to original neon everywhere, dual pricing
   (new price shown / used «اطلب عرض سعر» with no price shown), red
   for PRICE only (never buttons, never tab underlines), social icons
   smoky-neon squircle everywhere, zero emoji, no legal disclaimer, no
   admin link anywhere in the store UI, delete the «لوحة التحكم
   (انتقلت)» card. Then a creativity review of all pages, as the
   unification brief ordered.
3. **Homepage completion (Acct 1 Stage 1 leftovers):** hero, staggered
   device grid, Dynamic Island search (§4), search filter + FLIP
   animation (§4), «لاقي جهازك» quiz (3 questions → 2–3 recommended
   models, sendable as an inquiry) with the live admin-reply loop,
   font proposals (2–3 alternatives with full Arabic support, shown
   for comparison — the owner picks; if not clearly better, keep the
   locked fonts).
4. **Product trust (Acct 2 Stage 2) — COMPLETE Nov 29 ~18:26 EET.**
   Device Passport (used devices only, demo data, «بيانات تجريبية»
   badge), verified reviews, compare 2–3 devices, smart matching,
   real stock. Condition grading: ONLY two grades «جديد» + «كسر زيرو»
   — the 4-grade section Claude showed was REJECTED by the owner
   (Nov 29 15:57 EET) and REMOVED; «مستعمل» → «كسر زيرو» everywhere;
   «كسر زيرو» = no price + «اطلب عرض سعر» + Passport as-is. Still
   open: real inspection data, real example photos per grade, grade
   criteria approval, Claude's Passport definition of «كسر زيرو»
   («مستعمل بحالة قريبة من الجديد») needs the owner's approval/
   wording, cross-model specs, stock wiring, DB + instant-reply
   wiring (preview only, schema in DESIGN-PLAN §14).
5. **Cases + product-page completion (Acct 2 Stage 3) — COMPLETE
   Nov 29.** Full «جرابات الهاتف» page per model. Remaining:
   per-product social links display + tax states final; case types
   are placeholders until real types + photos are sent.
6. **Payment completion gaps (§2.4):** installments page (real banks
   only, full details — GATED on real installment terms from the owner;
   until then a placeholder driven by admin-entered terms), second-proof
   screen, admin board for a rejected order after decision, favicon fix,
   admin-board logo.
7. **Service page gaps (§2.5):** wire the form to WhatsApp + owner
   dashboard (live-reply loop), maintenance prices (owner values only),
   English activation-lock wording (owner approval pending).
8. **Admin refinements + AI customer-service system (admin scope
   went to Acct 2, NOT Acct 3, by owner decision «اكمل كما هي»):**
   spec `AI-CUSTOMER-SERVICE-SYSTEM.md` + tests
   `AI-SUPPORT-V1-TESTS.md`; code already in the repo
   (`src/lib/support/`, conversation API, admin inbox/takeover/
   knowledge editor — see REBUILD-PLAN §2.5). In-house deterministic
   brain ONLY — no external AI provider, no API keys, no per-message
   cost (owner order Nov 29 16:43 EET). Live verification pending.
   Business management interfaces (installments detail, P&L,
   inventory, purchases, sales) live in the admin artifact (§2.3).
9. **Acct 1 Stage 2 flagship creativity (gated — see below):** glassy
   filter-morph animation + cinematic homepage scene + frosted glass on
   FLOATING LAYERS ONLY (sticky header, Dynamic Island, filter bar,
   drawers/modals, quiz card): macOS-style, STRONG frost (background
   shows through BLURRED/foggy, never sharp, never opaque), blur is a
   static style never animated, page content stays solid midnight
   #050507. PERFORMANCE (owner): glass must NOT slow the site — small
   blur radius, small surfaces only, never animate blur, never stack
   multiple blurred layers, solid fallback where backdrop-filter is
   unsupported. Motion stack: GSAP for cinematic scroll scenes.
   **GATED on the rhyme-line pick** (3 options offered, still
   unanswered) — do not invent a rhyme line; leave the slot.
10. **Old-site completion (from `INCOMPLETE-PAGES.md`, after the
    redesign lands):** remove fake 4.8/124 ratings; fix the «غيّر
    الكود» empty-state string and raw-error displays; mount the
    orphaned `ReviewSection` + `TrackingSection`; invoice print +
    WhatsApp-share + download + print stylesheet; skeleton loading,
    error page with home + WhatsApp + retry, 404 with search + popular
    products; dedupe `public/images/` to one WebP per shot (≤ 120 KB);
    `next/image` everywhere. **Do NOT generate product photos where
    real files exist; generate only the G-2–G-12 slots listed in
    `INCOMPLETE-PAGES.md` §3.2 (and only where no real photo exists).**

**Owner decisions still open — NEVER invent these (leave placeholders
the owner fills in admin):** rhyme-line pick; real prices (new devices);
real installment terms (banks, durations, down payment, fees);
«كسر زيرو» definition; shop hours, address confirmation, warranty
terms; social links (Facebook/TikTok/Instagram URLs); expense
categories + final inventory model list; invoice/receipt printing;
availability-notification channel (WhatsApp/SMS vs. in-site only);
how to re-contact a guest who closes the page; object-storage provider
for uploads; RLS design + least-privilege DB role; `/auth/register`
decision (SaaS onboarding intentional or leftover — do not build
further until decided).

## 4. Binding design rules (verify each against its source; do not re-litigate)

- **Fonts (locked):** Alexandria 800/900 headlines + IBM Plex Sans
  Arabic 400/500/700 body. Source: `AGENTS.md`, `DESIGN-PLAN.md` §4.1,
  `CLAUDE-BRIEF.md`. (Message C item 17 asked Claude to PROPOSE
  alternatives; no proposal was verified — locked fonts stand until the
  owner picks a replacement.)
- **Colors:** midnight #050507, titanium #F5F5F7, apple red #FF3B30 for
  PRICE ONLY — **NO red buttons anywhere** (general rule Dec 1;
  buttons follow the Acct 1 homepage v3 approach). WhatsApp green
  #25D366 for WhatsApp only. Source: `AGENTS.md`, `DESIGN-PLAN.md`
  §4.1, `CLAUDE-THREE-ACCOUNTS.md` rules.
- **Identity:** Boox logo is the constant behind every product; the
  original neon logo ONLY (§2.6). Apple-designer CRAFT standard
  (precision, simplicity, detail, spacing, typography) — NOT a copy of
  Apple's look; Boox's distinctive identity stays (motion, illusions,
  inspection-workshop identity, smoky-neon icons, Dynamic Island
  search). Source: `CLAUDE-BRIEF.md`, `CLAUDE-MESSAGE-C.md` item 18.
- **Zero emoji (locked Nov 27):** no emoji anywhere — texts, buttons,
  icons, headings. Professional SVG icons from one consistent set
  (same stroke/size); custom professional SVG illustrations by the
  designer in Boox identity (never emoji, never clip-art); photos are
  real only. Source: `CLAUDE-THREE-ACCOUNTS.md` rules.
- **Models & colors:** every iPhone model on one model page with ALL
  its official colors; customer picks color on the model page; owner
  toggles availability per variant (model + color + storage). iPhone
  18 Pro / 18 Pro Max colors: Black, Silver, Glacier, Burgundy;
  storage 256GB/512GB/1TB/2TB; base iPhone 18 "قريباً — اسأل عن
  الحجز" only, no invented colors. Source: `CLAUDE-BRIEF.md`,
  `DESIGN-PLAN.md` §6.
- **Unavailable:** NOTHING written on it — only its photo is
  faded/dimmed vs. the other photos. Tapping it opens the
  «نبّهني لما يتوفر» waitlist flow. (Supersedes the old greyed + slash
  + «غير متاح حالياً» + WhatsApp CTA rule.) Source: `AGENTS.md`,
  `CODEX-TASKS.md`, `CLAUDE-MESSAGE-C.md` item 15.
- **Dual pricing (CHANGED Nov 28 — supersedes Message C item 4's
  "no prices upfront" rule):** NEW devices with a fixed price SHOW the
  price upfront. USED («كسر زيرو») = «اطلب عرض سعر»: customer fills
  in data first (product + name + phone); admin replies with price +
  details from the dashboard; reply appears live on the customer's
  screen. Trade-in = evaluation after physical inspection.
  Maintenance = service chosen first, then cost shown. Installments =
  full details. Never invent a price; never copy a price from the web —
  real prices from the owner only. Source: `CODEX-TASKS.md`,
  `AGENTS.md`.
- **Social icons:** smoky neon (soft diffused brand-colored glow) +
  iPad dark-mode squircle — dark squircle, same shape/size for all
  icons. Source: `CLAUDE-MESSAGE-C.md` item 11, `CODEX-TASKS.md`,
  `DESIGN-PLAN.md` §8/§12.
- **Share button:** on every product page — opens share options
  (WhatsApp, Facebook, copy link), same icon identity as the social
  icons. Source: `CLAUDE-MESSAGE-C.md` item 12.
- **Dynamic Island search:** black pill in the top bar that expands on
  hover/tap (smooth spring) into a full search bar with live
  suggestions, then collapses; floats on mobile; when idle shows a
  live activity (e.g. devices arrived today). Source:
  `CLAUDE-MESSAGE-C.md` item 13.
- **Search filter (best possible form):** horizontal scrollable chips
  (model, condition, storage, price), active filters as removable
  pills, price slider with live result count, mobile bottom-sheet
  panel with Apply/Clear all, sort as segmented control. Light filter
  animation: matching cards fade/scale in staggered, non-matching fade
  out, cards glide to new positions (FLIP), result count pops;
  transform/opacity only, disabled under prefers-reduced-motion.
  Source: `CLAUDE-MESSAGE-C.md` item 14.
- **Comments:** customers comment; per comment the customer chooses
  anonymous or real identity (like Facebook). Comments show ONLY
  after admin review. The admin dashboard knows the real identity of
  every commenter even when anonymous; admin can delete any comment
  and move its position up/down. Source: `AGENTS.md`,
  `CLAUDE-MESSAGE-C.md` items 8 + 16.
- **Admin:** SEPARATE password-protected site, NOT part of this store.
  Do not add admin routes/pages inside the store app, and do not add
  any admin link anywhere in the store UI. The admin controls the
  visibility of EVERYTHING per product (price, discount, offer, any
  field). Business management (installments detail, P&L, inventory,
  purchases, sales) lives in the admin as modular areas. Source:
  `AGENTS.md`, `CLAUDE-THREE-ACCOUNTS.md` rules.
- **Payments:** manual transfer only — Vodafone Cash + InstaPay to
  01113614021. Customer enters transaction reference + uploads a
  screenshot proof. Order status is «بانتظار تأكيد الدفع من المتجر» —
  never «paid» before the owner confirms. Source: `AGENTS.md`,
  `DESIGN-PLAN.md` §7.
- **Motion:** transform/opacity only; max 2 simultaneous animations;
  ONE orchestrated load moment ≤ 900 ms; respect
  `prefers-reduced-motion`. No preloader, no animated stars, no neon.
  GSAP for cinematic scroll scenes. Source: `AGENTS.md`,
  `DESIGN-PLAN.md` §4.4/§4.7.
- **Languages/themes:** Arabic + English, RTL/LTR, switcher is a
  letter icon «ع» / «E». Dark + light themes with a toggle. Source:
  `AGENTS.md`, `CLAUDE-THREE-ACCOUNTS.md` rules.
- **Tax (Egyptian system):** per product — has tax? value displayed?
  tax-exempt? The admin enters the value; never invent rates or rules.
  Source: `AGENTS.md`, `CLAUDE-MESSAGE-C.md` item 10.
- **Experience (locked):** everything dynamic and live (replies,
  availability, request status reach the customer on screen without
  refresh); easy and uncomplicated — few steps, one clear action per
  screen, plain language, no jargon, no dead ends; a flow over 3 steps
  must be simplified. Source: `AGENTS.md`, `CODEX-TASKS.md`.
- **No legal disclaimer in the UI. The shop is NOT Apple-authorized —
  never claim it.** Source: `CLAUDE-THREE-ACCOUNTS.md` rules,
  `DESIGN-PLAN.md`.

## 5. Working repo / branch / how to run

- **Repo:** `YehiaHelal-pix/boox-store` (public).
  Remote: https://github.com/YehiaHelal-pix/boox-store.git
- **This working copy IS the clone:** `~/workspace/boox-store-work/`
  (it is both the docs folder and the repo checkout).
- **Branch: `boox-store-2`.** HEAD at package time: `2aff28a`
  ("chore: remove legacy site files and scratch scripts"). Local
  `main` is at `8dae1ea` (clone-time head — STALE); REBUILD-PLAN
  (Dec 2) records remote `main` @ `4d70091` after PR #13 merged
  (Neon migration + SEO). **Fetch before trusting any branch state.**
- **Working tree is DIRTY at package time:** 73 files changed
  (+862/−494 across 36 files in the diff stat). Run `git status` /
  `git diff` first and understand the uncommitted work (commit
  grouping drafted in `BLUEPRINT-DRAFT.md` §7) before touching code.
- **Stack:** Next.js 16.4.6, React 19.3.1, TypeScript, Tailwind v4,
  Neon Postgres, Better Auth (Neon Managed), Zustand, framer-motion 11.
  Turbopack build by default. Auth gate lives in `src/proxy.ts`
  (NOT `middleware.ts` — renamed by the Next 16 upgrade; the export
  must be named `proxy` or the gate silently stops running).
- **Layout:** `src/app/` (routes incl. `products/`, `products/[id]/`,
  `compare/`, `services/`, `share/invoice/`, `auth/`, `admin/`,
  `api/`), `src/components/`, `src/lib/` (data in `db.ts` +
  `queries.ts`, auth in `lib/auth/*`), `src/hooks/`, `src/store/`
  (cart, compare, coupon), `src/types/database.ts`, `public/images/`,
  `neon/` (migrations `0001_init.sql`, `0002_chat_system.sql`,
  `0003_security_hardening.sql` — all three ran on live Neon
  2026-11-29 with zero errors).
- **Commands (CI enforces these on every PR):**
  `npm ci` · `npx tsc --noEmit` · `npm run build` — all must pass.
- **Build lesson (do not reintroduce):** the build runs with NO
  Supabase env vars, so it must pass without them. Never create a
  Supabase client during render/prerender — only inside event
  handlers, effects, or per-request server code. Admin pages that
  fetch live data must be `force-dynamic`. `اقساط/` is a separate
  standalone app, excluded from the root typecheck — do not include
  it in store builds.
- **Backend state (verified, in main):** Neon project `boox-store`
  (EU Central 1, PG 18, Free); 44 `route.ts` files (26 original
  converted to SQL + 5 new + 11 admin support + 2 customer support);
  `tsc` + `build` green (parent-verified Nov 29). Live verification
  still pending (sign-in cookie flow, register, uploads, `/api/track`
  polling — needs env vars in the environment).
- **Live site warning:** `booxstore.dev` currently serves the OLD
  September CLI code — the Vercel project is NOT connected to any git
  repo (every deployment is `vercel deploy`, no commit SHA). The SEO
  fixes in `main` are NOT live. Do not deploy; deployment is the
  owner's separate approval, and the deploy route (connect Vercel to
  GitHub vs. CLI) is still undecided.
- **PR-target conflict — flag, do not resolve silently:**
  `CODEX-TASKS.md` says every task ends in a PR **to `boox-store-2`**;
  repo-root `AGENTS.md` says "Every change goes through a pull
  request to `main`". Default to `boox-store-2` (the Codex-specific
  instruction) and confirm the target with the owner when the PR is
  ready. **NEVER merge without the owner's explicit approval.**

## 6. Quality bar (binding)

From the owner's standing bar (`AGENTS.md`, 2026-11-29) + the project
rules: world-class, professional, easy to develop/extend — for the code
as much as the design. One place for each concern (data in
`src/lib/db.ts` + `queries.ts`, auth in `src/lib/auth/*`, shared logic
in helpers — never the same SQL or check copy-pasted across routes).
Typed everywhere (every table has a type in `src/types/database.ts`;
no `any` where a real type exists). The database evolves through
versioned migration files — never an undocumented change on the live
DB. No hardcoded values (shop settings come from admin settings, never
from code). Media lives in object storage, never in Postgres and never
on disk (DB holds only metadata); the DB holds only metadata. Scale:
Boox is a HUGE site, not a simple small shop — architecture,
performance, and data layer must scale (large catalog, high traffic,
many concurrent customers/conversations; efficient indexed queries,
pagination on every growing list, lean API responses).
Plan before any change; one change at a time, with verification after
it; evidence is the actual command + its output, never "tests pass".
No invented data. An independent review runs before any task is called
done; CRITICAL/HIGH findings block delivery until fixed or explicitly
accepted by the owner.
Performance targets (production build, mobile + desktop): LCP ≤ 2.5 s,
INP ≤ 200 ms, CLS ≤ 0.1 — any trick that breaks one target is removed,
however impressive.

## 7. What NOT to do

- No push, merge, or deploy without the owner's explicit approval for
  that specific action. No deletion of any repo, branch, database,
  deployment, or file. No touching KING ERP (repo, chats, relay,
  review chain) or the KING ERP review chat.
- No invented prices, ratings, reviews, rates, terms, hours, or claims.
  Prices are the owner's alone — he enters/manages all prices from the
  admin page. No fake ratings (remove the hardcoded 4.8/124).
- No bypass method anywhere: the Activation Lock wording is title +
  one formal line ONLY (§2.5); never spell out any method.
- No legal disclaimer in the UI. No admin link anywhere in the store
  UI. No red buttons (red for price only). No emoji. No claiming the
  shop is Apple-authorized.
- No external AI provider for the customer-service brain (in-house
  only, owner order Nov 29 16:43 EET). No gateway keys in client code
  or in the repo. No secrets or `.env` files committed.
- No promising a live deployment date. No new animation library, no
  new font, no new colour beyond the locked tokens.
- Do not start Task 1's photos work on `main`, and do not start the
  redesign implementation on `main` — all work is on `boox-store-2`.

## 8. Verification notes (what this package could and could not verify)

- Verified against files on disk Dec 8 ~16:22 EET:
  `CLAUDE-BRIEF.md`, `CLAUDE-MESSAGE-C.md`,
  `CLAUDE-THREE-ACCOUNTS.md`, `CODEX-TASKS.md`, `DESIGN-PLAN.md`,
  `ICLOUD-WORDING-APPROVED.md`, `ICLOUD-WORDING-VERIFICATION.md`,
  `INCOMPLETE-PAGES.md`, `REBUILD-PLAN.md`,
  `unification-package/UNIFICATION-BRIEF.md`, `AGENTS.md`,
  plus `~/workspace/king-phone-ui-redesign/CLAUDE-DESIGN-KEPT.md`.
  Repo state verified live: branch `boox-store-2`, HEAD `2aff28a`,
  dirty tree (73 files), `public/images/iphone-official/` ABSENT
  (PR #12 not merged), unification-package contents (5.2 MB).
- **King Phone design EXCLUDED:** `~/workspace/king-phone-ui-redesign/
  CLAUDE-DESIGN-KEPT.md` is a SEPARATE product (King Phone desktop
  diagnostic app — dark measurement-station design, 3 screens,
  dashboard/board viewer/diagnostics). It is NOT part of the Boox
  Store site interfaces and is NOT in this package. Do not mix its
  tokens (phosphor-green #00E5A0, #0B0E11) into the store.
- **Acct 2 Stage 2 (trust) — CORRECTED Dec 8 from MEMORY.md (curated
  record): COMPLETE Nov 29 ~18:26 EET** — Passport (used only, demo
  data, «بيانات تجريبية» badge), verified reviews, compare 2–3
  devices, smart matching, real stock. The coordination sheet's
  paused-reply entry predates the completion (the 17:32 resume run
  completed it); the 4-grade section was REJECTED and REMOVED.
  Still open per the same record: real inspection data, real example
  photos per grade, grade criteria approval, Passport «كسر زيرو»
  definition approval, cross-model specs, stock wiring, DB +
  instant-reply wiring (preview only, schema in DESIGN-PLAN §14).
  **Acct 2 Stage 3 (cases + product-page) — COMPLETE Nov 29** per the
  same record.
- **PR #12 = 46 iPhone photos (47 files in the PR).** Verified NOT
  merged: `public/images/iphone-official/` absent from the working
  copy Dec 8.
- **Acct 2 admin+accounts (§2.3):** finished per Claude, self-tested,
  NOT independently verified behind the login screens (stated in
  REBUILD-PLAN §1.1 #3 and the Dec 1 daily note). Verify it yourself
  before implementing from it.
- **Acct 1 unification:** stalled — 13 consecutive inspection-only
  pauses (msg 84), artifact unchanged at 15 boards; last Continue run
  Dec 4 17:02 EET produced no change. No Dec 5–8 progress found in
  the daily notes.
- **Acct 3 Activation Lock wording:** the Dec 2 "PARTIAL" state in
  REBUILD-PLAN is SUPERSEDED — full deletion decided Dec 2 18:29 EET
  («احذف الخطوات كلها»), sent, DONE and VERIFIED LIVE Dec 4
  12:59–13:03 EET on both services boards (daily note 2026-12-04).
- **Codex access at package time (Dec 8 ~16:14 EET, browser check):**
  signed in as Yehia Helal / yehiahelal984@gmail.com, Free plan;
  Codex Cloud workspace redirects to ChatGPT home on Free — cloud
  coding tasks (work on repo + open PRs) BLOCKED without ChatGPT Plus
  (999.99 EGP/month incl. VAT, pricing page); GitHub ALREADY
  connected to Codex and the repos (incl. boox-store) are listed in
  Codex code-review settings with automatic PR review; free PR
  reviews already work. Codex CLI 0.164.0-alpha.9 is installed on
  this VM and `codex login` was started (separate process, still
  pending at package time) — this package is written so Codex can
  start the moment auth completes. Two free accounts exist; run ONE
  task at a time on ONE account, switch when free usage runs out.
  Owner decision on Plus is pending — if cloud tasks are needed and
  the CLI free usage is exhausted, ask the owner; do not pay or
  upgrade on your own.

## 9. Sources handed to Codex with this package (local paths)

- `~/workspace/boox-store-work/CODEX-INTERFACES-PACKAGE.md` (this file)
- `~/workspace/boox-store-work/unification-package/` — finished
  interfaces: `acct2-model-page.html`, `acct3-payment-service.html`,
  `acct3-project.zip`, `acct2-DESIGN-PLAN.md`, `acct2-CLAUDE-BRIEF.md`,
  `boox-store-logo-neon.png`, `UNIFICATION-BRIEF.md`
- `~/workspace/boox-store-work/CLAUDE-BRIEF.md`
- `~/workspace/boox-store-work/CLAUDE-THREE-ACCOUNTS.md`
- `~/workspace/boox-store-work/CLAUDE-MESSAGE-C.md` (18 items)
- `~/workspace/boox-store-work/CODEX-TASKS.md` (task queue)
- `~/workspace/boox-store-work/DESIGN-PLAN.md` (tokens, motion, model/
  color system, payment, icons, dashboard)
- `~/workspace/boox-store-work/AGENTS.md` (repo-root engineering bar)
- `~/workspace/boox-store-work/INCOMPLETE-PAGES.md` (page-by-page audit)
- `~/workspace/boox-store-work/BLUEPRINT-DRAFT.md` (master architecture,
  DRAFT — marked as such)
- `~/workspace/boox-store-work/AI-CUSTOMER-SERVICE-SYSTEM.md` +
  `AI-SUPPORT-V1-TESTS.md` (AI system spec + tests)
- `~/workspace/boox-store-work/ICLOUD-WORDING-APPROVED.md` +
  `ICLOUD-WORDING-VERIFICATION.md`
- `~/workspace/boox-store-work/SEO-PLAN.md` +
  `NEON-MIGRATION-PLAN.md` + `neon/0001_init.sql` +
  `neon/0002_chat_system.sql` + `neon/0003_security_hardening.sql`
- `~/workspace/boox-store-work/REBUILD-PLAN.md` (ChatGPT backend
  rebuild plan — PLAN ONLY; the Q-R answers in §6 are the owner's
  decisions: Q-R1 codebase, Q-R3 backend only, Q-R4 extend existing,
  Q-R5 unification continues; Q-R2/Q-R6/Q-R7 still open)
