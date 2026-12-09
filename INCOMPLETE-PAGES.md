# Boox Store — Incomplete Pages Audit (plan only)

- Site: https://boox-store.vercel.app/ — "Boox Store | ملك التفاح 🍎"
- Repo: `YehiaHelal-pix/boox-store` — work copy `~/workspace/boox-store-work/`
- Method: read-only code audit (plain file reads + grep; no build/test/run, no edits, no push/deploy).
- Design authority: `DESIGN-PLAN.md` — tokens "Titanium counter, one apple"
  (midnight `#050507`, counter `#121216`, titanium `#F5F5F7`, steel `#9A9AA3`,
  apple red `#FF3B30`, WhatsApp `#25D366`, Cairo font only), motion
  transform/opacity only, one orchestrated moment, `prefers-reduced-motion`,
  LCP ≤ 2.5 s / INP ≤ 200 ms / CLS ≤ 0.1, `next/image`.
- Status scale used below: **complete** (ships as-is) / **partial** (works but
  visibly unfinished in places) / **stub** (exists but is a shell) /
  **orphaned** (built but never mounted) / **wrong** (built for another purpose).

## 0. Cross-cutting findings (affect every page)

| # | Finding | Evidence | Impact |
|---|---|---|---|
| X-1 | **The logo file does not exist.** `/assets/boox-logo-outline.png` is referenced 7× in `src/` (Hero, Navbar, FooterV2, Contact footer, Services page, ProductsCatalog hero, `layout.tsx` apple-touch-icon) and twice in `public/manifest.json` (192 + 512 icons), but `public/assets/` contains **only `boox-logo.jpg`**. Every page's logo, the PWA icons and the Apple touch icon are broken/missing. | `ls public/assets/` → only `boox-logo.jpg`; `grep -rn boox-logo-outline src` → 7 hits | **Critical — fix before anything else.** Ship the real outline PNG at that path, or repoint all 7 refs + manifest to the JPG. |
| X-2 | Placeholder image files referenced but absent: `/placeholder.png` (`src/app/admin/products/page.tsx:173`) and `/placeholder-phone.png` (`src/components/ui/ProductCardV2.tsx:35`). Any product without an image renders a broken image, not a designed empty state. | grep `/placeholder` in `src` | Important |
| X-3 | No real address, hours, or delivery info anywhere in the storefront except a footer line on the invoice page (see §7). The Contact section is a WhatsApp card + a Maps link only — the customer never sees the address text, working hours, or delivery areas/fees. | `src/components/Contact.tsx` (whole file) | Important — needs owner |
| X-4 | Fake social proof is still live: every product card hardcodes `4.8 (124 تقييم)` (`src/components/ProductCard.tsx`: `rating ?? 4.8`, `reviewCount ?? 124`). | DESIGN-PLAN §3.2 item 10 | Important — remove until real reviews exist |
| X-5 | Neon theme still live on every page (indigo/cyan/violet gradients, glass, glow) — the token system in DESIGN-PLAN §4.1 is not applied anywhere yet. | `src/app/globals.css`, `src/app/layout.tsx` | Covered by the redesign plan, not repeated per page below |
| X-6 | Preloader (fixed 2.5/2.8 s timers) + StarsCanvas + ambient orbs run on **every** page including invoice/auth/admin. | `src/app/layout.tsx`, DESIGN-PLAN §3.1 | Covered by the redesign plan |
| X-7 | Dead routes linked from shipped code: `/maintenance` and `/trade` (in the unused duplicate `src/components/layout/Footer.tsx:17-18`). There are no such routes — only `/services` tabs. If that footer is ever mounted, both links 404. | `src/components/layout/Footer.tsx:17-18` | Important — delete the duplicate footer or fix its links to `/services` |
| X-8 | BottomNav watches sections `#maintenance` and `#trade` (`src/components/BottomNav.tsx` — `sections` list) that do not exist on the homepage; those two observer entries never fire. | `src/components/BottomNav.tsx` | Minor — remove from the list |

## 1. Page-by-page audit

### 1.1 `/` — Homepage (`src/app/page.tsx`) — **PARTIAL**

Shell: `Hero + CategoryPills + ProductsGrid + Services + Contact`, all wrapped
in `<Reveal>` (`src/app/page.tsx`).

| Area | State | Evidence / what's missing |
|---|---|---|
| Hero | Partial | Logo-centric, no product photo at all (`src/components/Hero.tsx` — big `Image /assets/boox-logo-outline.png` 356×400, which is also the missing file X-1). Slogan is hardcoded in the `<h2>` while `DEFAULT_CONFIG.hero_slogan_line1/line2` go unused. Stats bar: `displayCount` starts at 0 and shows placeholder text "أجهزة متوفرة" until the `boox-stats` event fires; "100%" warranty and "24/7" support are hardcoded claims with no proof/source. No price, no featured product, no WhatsApp CTA in the hero (only "تصفح الكتالوج" + "مقارنة الأجهزة"). |
| Category pills | Partial | `src/components/CategoryPills.tsx` — 6 pills incl. `repairs: '🔧 قطع غيار'`, but `src/lib/products.ts` labels the same category `'صيانة'` — naming mismatch. Emoji in every pill (violates interface-copy). No images, no counts. |
| Catalog (home) | Partial | See §1.2/§1.3 — same grid. Empty state leaks a developer string: "حاول تقليل فلاتر البحث أو تغيير الكود" (`src/components/ProductsGrid.tsx`, empty state). Price filter defaults to 75,000 cap while slider max is 90,000. Filter state is `window` CustomEvents only — no URL, can't share/refresh a filtered view. |
| Services strip | **Stub-like** | `src/components/Services.tsx` — 4 cards, icon + one-line description each, **no images, no prices, no durations, no "احجز" CTA per service** (whole card just links to `/products` or `/services`). "صيانة احترافية / إصلاح سريع مع ضمان" — no repair price, no repair time, no warranty length anywhere. |
| Contact / footer | Partial | `src/components/Contact.tsx` — WhatsApp card (number `201113614021` ✓ verified in use) + Maps card (link `maps.app.goo.gl/ryLFkd2CCWUFcsxV6` ✓ verified in use) + 3 social cards (Facebook `ahmed.m.yahia.2025`, TikTok `@boox_store`, Instagram `@ahmed_boox22`). **Missing:** address text, phone number displayed as text, working hours, delivery info. Footer brand block re-uses the missing logo file. "Designed by yehia helal" links to a *different* WhatsApp number `201062028428` (designer, not store) — confusing on a store page. |
| Missing sections entirely | — | No reviews section (a complete `ReviewSection` exists but is never mounted — §5), no order-tracking section (`TrackingSection` exists, never mounted), no offers/coupons strip (coupons exist in the cart only, `src/store/coupon.ts:43` `DEFAULT_COUPONS`), no brands strip (`BrandsMarquee` exists, never mounted — and its copy claims "Apple Authorized / AppleCare / Pay Later", which are **unverified claims and must not ship as-is**), no store/interior photo, no "why us / فحص فني شامل" proof section. |

**Complete version needs:** hero rebuilt around one real iPhone + battery ring
(DESIGN-PLAN §4.3/§4.4); services cards with a real photo + starting price +
duration + per-service WhatsApp CTA; contact block with address text + hours +
delivery areas (needs owner); mount reviews + tracking; delete the fake
"100% / 24/7" stats or source them.

### 1.2 `/products` — Catalog (`src/app/products/page.tsx` → `src/components/products/ProductsCatalog.tsx`) — **PARTIAL (closest to complete)**

| Area | State | Evidence / what's missing |
|---|---|---|
| Hero banner | Partial | Logo again (missing file X-1) + "اكتشف عالم Apple" + subtitle. Stats: product count and category count are live; **"30 يوم ضمان" is hardcoded** (`ProductsCatalog.tsx` catalog-hero-stats) — is 30 days true for every product, incl. new sealed ones? Needs owner confirmation. |
| Filters / toolbar | Complete-ish | URL-state filters (category, condition, storage, color, price, battery, search), sort, grid/compact toggle, mobile drawer — the best-implemented part of the site. No defects found in logic; styling only (neon tokens). |
| Empty state | Complete | `src/components/products/ProductGrid.tsx:6-16` — "لا توجد منتجات / جرّب تغيير الفلاتر أو البحث باسم مختلف" — good copy, but no illustration and no "امسح كل الفلاتر" button in this component (the button exists in the home grid only). |
| Product cards | Partial | Same card as home (§1.1): fake 4.8/124 rating, `motion.img` not `next/image`, no image fallback design (broken image if `image_url` empty). |
| Missing | — | No category hero images (iPad/MacBook/accessories have no photos at all — §2); no "كسر زيرو vs جديد" explainer; no per-category landing content for SEO. |

**Complete version needs:** replace logo hero with a real category photo strip;
confirm the "30 يوم ضمان" claim with the owner (or make it per-product from
`warranty_days`); add an illustrated empty state with a reset-filters button.

### 1.3 `/products/[id]` — Product detail (`src/app/products/[id]/page.tsx`) — **PARTIAL (best public page)**

| Area | State | Evidence / what's missing |
|---|---|---|
| Gallery | Partial | Main stage + thumbnails + chevrons + dots — good structure. But: no-image fallback is bare text "لا توجد صور للمنتج" (`:172`); images are `motion.img` / plain `<img>`, not `next/image`; no zoom/lightbox; no `mixBlendMode` note — images rely on white-background PNGs with `multiply` blending, so any non-white product photo looks wrong. |
| Specs | Partial | 7 fields only (model, storage, color, condition, battery, network, warranty). **Missing:** chip, RAM, camera, screen size, year, Face ID status, SIM (physical/eSIM), included accessories (box/charger/cable), inspection report ("فحص فني شامل" — what was checked?). Warranty shows `warranty_days` or falls back to the invented sentence "ضمان سنة كاملة ضد عيوب الصناعة" — needs owner: is the fallback true? |
| Description | Stub | `{product.description \|\| 'لا يوجد وصف إضافي للمنتج.'}` (`:255`) — most products will show this sentence. No per-model description template. |
| Variants | Complete-ish | Same-model variants selector works; labels are built from color/storage/battery. |
| Trade-in tab | Complete-ish | Full form → WhatsApp to `201113614021` (verified). Minor: condition options in the form (`كالجديد تماماً / ممتاز / جيد / مقبول`, `services/page.tsx`) don't match this page's options (`new / like_new / good / fair`) — unify labels. No valuation/estimate shown — user gets no price signal before sending. |
| Reviews | **Missing** | `ReviewSection` (complete, localStorage-based) is never mounted here. Product shows fake 4.8/124 on the card, then zero reviews on its own page — contradictory. |
| Trust / delivery | Missing | No delivery info, no pickup address, no return policy, no "فحص قبل الاستلام" note. Only CTAs are WhatsApp + "شوف باقي المنتجات". |
| Share | Missing | `ShareButton` exists but is only used inside the orphaned `ProductDetail` component — the live page has no share button. |
| Error / loading | Partial | Loading is bare text "جاري تحميل المنتج..." (no skeleton); error shows the **raw fetch error string** to the user (`setError(requestError.message)`); no retry button, no WhatsApp fallback on error. |
| Similar products | Partial | "منتجات أخرى قد تعجبك" shows 3 items — fine, but uses the same fake-rating card. |

**Complete version needs:** description template per model (chip/camera/screen/
year/battery/warranty/accessories) filled from data, not invented; mount
`ReviewSection`; add delivery + pickup + returns strip (needs owner); add
share button; skeleton loading + friendly error with retry + WhatsApp fallback.

### 1.4 `/compare` — Compare (`src/app/compare/page.tsx`) — **PARTIAL**

| Area | State | Evidence / what's missing |
|---|---|---|
| Table | Partial | Works: 7 spec rows (price, battery, condition, storage, color, model, stock) with winner highlighting (lowest price / highest battery). **Missing rows:** chip, camera, screen, year, warranty — the specs buyers actually compare. No summary verdict ("الأفضل قيمة / الأفضل بطارية") — the winner badges are the only guidance. No per-product WhatsApp CTA (only "أضف للسلة الفورية"); to ask about a compared phone the user must leave the page. |
| Images | Partial | 96×96 thumb from `p.image_url`; no-image fallback is a bare "📷" emoji (`compare/page.tsx`, header card). |
| Empty state | **Stub** | Big "📊" emoji + "جدول المقارنة فارغ حالياً" + link to `/#products` — **that link only works from the homepage** (anchor, not `/products`); on `/compare` it does nothing useful. No illustration, no suggested products to add. |
| Mobile | Partial | Table `min-w-[700px]` inside horizontal scroll — usable but not a designed mobile comparison (no stacked cards). |
| Copy | Partial | Emoji in every spec label (`💰 السعر`, `🔋 صحة البطارية`…) and in the header "📊 مقارنة الأجهزة الفورية" — violates interface-copy; labels should be plain text. |

**Complete version needs:** add chip/camera/screen/year/warranty rows; a
one-line verdict per comparison; WhatsApp CTA per column; empty state with 3
suggested products + link to `/products` (not `/#products`); stacked mobile
cards; strip emoji from labels.

### 1.5 `/services` — Services: trade-in / maintenance / special order (`src/app/services/page.tsx`) — **PARTIAL (forms complete, service catalogue missing)**

This is the shop's repair + trade-in front door, and it is **forms only** —
there is no service catalogue at all.

| Area | State | Evidence / what's missing |
|---|---|---|
| Header | Partial | Logo again (missing file X-1) + "خدمات Boox Store". No photo, no trust line, no price hint. |
| Trade-in tab | Partial | Full working form (model list, storage, condition, target product from store or custom, photo upload, Supabase insert into `trade_requests`). **Missing:** any valuation signal (no estimated range, no "نقيّم جهازك خلال…" time), no example ("iPhone 13 مقابل 15 Pro Max = فرق تقريبي…"), no condition guide with photos (what counts as "كالجديد" vs "مقبول"?). Condition labels here differ from the product page (§1.3). `ALL_MODELS` list is hardcoded and already stale (stops at iPhone 16 / iPad M4 / Watch Ultra 2 — no iPhone 17 family, though the store sells iPhone 17 Pro Max). |
| Maintenance tab | Partial | Working form (device, problem description, photos, Supabase `maintenance_requests`). **Missing — the whole catalogue:** no repair price list (screen, battery, charging port, camera…), no repair durations ("تغيير بطارية خلال ساعة"), no warranty on the repair itself, no "فحص مجاني" terms, no before/after photos, no genuine-vs-copy parts note. The customer is asked to describe a problem with zero price/time anchor. |
| Special-order tab | Partial | Working form → `/api/orders` + WhatsApp to `201113614021` (verified). **Missing:** no shipping fees, no delivery areas, no delivery time, no "منتجات نجيبها بالطلب خلال…" note. |
| Tracking | **Missing** | `TrackingSection` (complete: phone lookup + live Supabase updates + admin replies) is never mounted — neither here nor on the homepage. A customer who submits a repair/trade request has **no way to follow it** except WhatsApp. |
| Success state | Partial | "تم إرسال طلبك بنجاح! سنتواصل معك قريباً." — no reference/tracking number, no "تابع طلبك" link, no WhatsApp shortcut. |
| Copy | Partial | Generic toasts ("حدث خطأ أثناء الإرسال" — no fix offered); "جاري التحميل..." bare text while store products load (`:336`). |

**Complete version needs (needs owner for all prices/times):** repair price
table + durations + repair warranty; trade-in condition guide with photos;
valuation-time promise; mount `TrackingSection` under the form; success state
with a tracking number + link; update `ALL_MODELS` to include iPhone 17
family.

### 1.6 `/share/invoice` — Shared invoice / maintenance receipt / sales contract (`src/app/share/invoice/page.tsx`) — **PARTIAL**

| Area | State | Evidence / what's missing |
|---|---|---|
| Sales invoice | Complete-ish | Items, discount, installment interest, tax, paid/remaining, installments table with paid/due states. Solid. |
| Maintenance receipt | Complete-ish | 4-step visual tracker (received → repair → ready → delivered), device/serial/problem, deposit vs final price. Solid. |
| Sales contract | Partial | Legal text + seller ID + IMEI + price. No signature area, no date of signing shown separately, no store stamp/logo (header is a letter "B" in a box, not the real logo). |
| Header/branding | Stub | Letter "B" + "Boox Store" + "مبيعات - صيانة - إكسسوارات" + `boox-store.vercel.app`. No logo image (missing file X-1 again), no phone in the header. |
| Actions | **Missing** | **No print button, no download/PDF, no share-via-WhatsApp button.** A customer opening their invoice on a phone cannot print it or forward it except via browser menu. This is the page's main job and it has no action. |
| Footer | Partial | Only place on the whole storefront that prints an address: "كورنيش النيل - المناشي البلد | هاتف: 01113614021" — **verify with the owner** (is this the current branch address? is 01113614021 the store phone vs. WhatsApp `201113614021`?). No hours, no Maps link here. |
| Error/loading | Partial | Loading is a spinner + "جاري جلب الفاتورة من السحابة..."; error card has retry only, no "تواصل معنا على واتساب" fallback. |
| Print CSS | Missing | No `@media print` styles found — printing this page prints the dark gradient background (wastes ink, low contrast on paper). Needs verification in the print stylesheet (none referenced in the file). |

**Complete version needs:** print + WhatsApp-share + download buttons; real
logo in the header; print stylesheet (white background, black text); footer
address/phone confirmed by the owner; signature area on the contract.

### 1.7 `/auth/login` — Admin login (`src/app/auth/login/page.tsx` + `LoginForm.tsx`) — **PARTIAL (functional, minor gaps)**

- Works: server-side admin check + redirect, error mapping (`session_expired /
  invalid_credentials / not_admin`), split layout with a feature panel.
- Missing: **no "forgot password" / password-reset link** (grep for نسيت/forgot
  in `LoginForm.tsx` → none). An admin who forgets the password has no path.
- Copy issue: the side panel says "الدخول ما زال معتمد على Supabase Auth…" —
  internal implementation detail shown to the user; rewrite as a benefit
  ("دخول آمن بكلمة مرور").
- Note: this is an admin page, not a customer page — it does not need
  marketing imagery. Keep it clean and fast, not decorative.

### 1.8 `/auth/register` — "Create a new shop" (`src/app/auth/register/page.tsx` + `RegisterForm.tsx`) — **COMPLETE AS A FORM, WRONG FOR THIS STORE**

- The form itself works (shop name/slug/phone/address + admin email/password
  → `/api/auth/register` → redirect to `/admin/login`).
- **Problem:** this is a **multi-tenant SaaS signup** ("نظام المتاجر المتعددة
  (SaaS)", "ابنِ لوحة تحكم وفواتير مخصصة لمتجرك") on a single-shop storefront.
  It is not linked from the nav/footer (orphaned), but it is public: anyone
  can open `/auth/register` and create a shop on the owner's system.
- **Wrong example data:** placeholders use a *different* store —
  "مثال: البركة ستور", slug `albaraka-store`, address "المنصورة - شارع الجيش",
  email `admin@albaraka.com`, phone `201012345678`. None of these are Boox
  Store. Default logo is `/assets/boox-logo.jpg`.
- **Decision needed from the owner (do not guess):** either (a) this SaaS
  onboarding is intentional — then rebrand it fully to Boox, fix the
  examples, add pricing/terms and link it deliberately; or (b) it is
  leftover — then remove the route or gate it behind admin. Until decided,
  do not polish it as a customer page.

### 1.9 `/auth/forbidden` — 403 page (`src/app/auth/forbidden/page.tsx`) — **COMPLETE (minimal, fine)**

- Clear message, back-to-home + logout actions. No imagery needed. No change
  except token restyle.

### 1.10 Route-only auth endpoints (no UI by design)

- `/auth/logout` (`route.ts`, POST) and `/auth/sign-in` (`route.ts`) — no page
  needed. Not incomplete.

### 1.11 `loading.tsx` / `error.tsx` / `not-found.tsx` — **STUB (all three)**

| File | Current state | What's missing |
|---|---|---|
| `src/app/loading.tsx` | Bare spinner, no text, no skeleton | Skeleton matching the page (hero block + card grid) or at minimum "جاري تحميل…" with the Boox wordmark; currently every route transition shows an anonymous spinner. |
| `src/app/error.tsx` | "حدث خطأ غير متوقع" + retry button only | No "back to home" link, no WhatsApp fallback ("لو المشكلة مستمرة، كلمنا واتساب"), no error reference. Also uses `var(--neon)` — off-token. |
| `src/app/not-found.tsx` | "404 / عذراً، الصفحة غير موجودة" + home link only | No search box, no popular products, no category shortcuts, no WhatsApp CTA. A lost visitor gets one link and leaves. |

**Complete version needs:** skeleton loading; error page with home + WhatsApp
+ retry; 404 with search, 4 popular products (real photos), and category
shortcuts — all in the titanium/apple tokens.

### 1.12 `/admin/*` — Admin area (not customer-facing; noted briefly)

- Routes exist: `dashboard`, `products`, `products/new`, `products/[id]`,
  `categories`, `filters`, `homepage`, `leads`, `accounts`, `login`
  (`src/app/admin/`). Files are substantial (dashboard 953 lines, products
  289 lines) — the admin is a real working area, not a stub, and is out of
  scope for this customer-facing audit. One flag: `admin/products/page.tsx:173`
  falls back to `/placeholder.png`, which does not exist (X-2).
- The admin login link is exposed in the public Navbar (`/admin/login`,
  `src/components/Navbar.tsx`) — intended, keep.

### 1.13 Global shell — Navbar / BottomNav / Cart / Footer (`src/app/layout.tsx`)

| Area | State | Evidence / what's missing |
|---|---|---|
| Navbar | Partial | Search with live autocomplete works (Supabase client fetch). Issues: logo is the missing file X-1 (450×500 `Image`); search only filters the *home* grid via `boox-search` CustomEvent — on `/products` it does nothing (the catalog uses URL `?search=` instead); no "الخدمات / تواصل" links in the navbar (only logo, search, catalog, admin, cart). |
| BottomNav (mobile) | Partial | 4 buttons; "الخدمات" does a full page load to `/services` while the others smooth-scroll — inconsistent. Filter floating button (`ProductsGrid.tsx`, `bottom-6 left-6`) sits above the bottom nav — overlap risk on small screens (verify live). |
| Cart drawer | Partial | Full flow works: items, qty, coupon (`DEFAULT_COUPONS`, `src/store/coupon.ts:43`), pickup/delivery toggle, `/api/orders` save, WhatsApp checkout to `201113614021`, confetti success. **Missing:** delivery fee (always free in the math — is that true? needs owner), delivery areas/times, no order-number shown to the customer, empty cart has no "تصفح المنتجات" CTA (just "السلة فاضية حاليًا"), success auto-closes after 3 s (too fast to read), confetti uses neon colors (off-token). |
| Footer (live `FooterV2`) | Partial | 3 columns: brand, quick links (الرئيسية / المنتجات / الخدمات only — no compare, no services sub-links, no contact anchor), social (Facebook/Instagram/TikTok/WhatsApp ✓ verified URLs). **Missing:** address, hours, phone as text, payment/delivery note, copyright is fine. |
| AnnouncementBar | Partial | Fetches `/api/announcement`; renders nothing when hidden/empty (correct). No fallback content — if the admin never sets an announcement, the bar simply never exists; that's fine, but there is no default offer strip for new visitors. |

## 2. Image inventory — `public/images/` (50 files, ~18 MB total)

### 2.1 What exists (real photos — reuse these, do not regenerate)

| Coverage | Files | Notes |
|---|---|---|
| iPhone 11 (black, green, red) | 6 PNGs (`iphone-11-black-1/2`, `-green-1/2`, `-red-1/2`) | 355–828 KB each — heavy; the `-2` shots are the largest (up to 828 KB). |
| iPhone 11 Pro gold | `iphone-11-pro-gold-1.png` (453 KB) + `-1.webp` (19 KB) + `-2.png` (541 KB) | Same shot in 2 formats — dedupe to one WebP. |
| iPhone 11 Pro Max green | 2 PNGs | 482–484 KB each. |
| iPhone 12 Pro gold | 2 PNGs | 495–511 KB. |
| iPhone 13 blue | 2 PNGs | 438–456 KB. |
| iPhone 13 Pro gold | 2 PNGs | 490–503 KB. |
| iPhone 13 Pro Max Sierra | 2 PNGs | 468–519 KB. |
| iPhone 15 Pro Max Natural | 2 PNGs | 485–501 KB. |
| iPhone 16 Pro Max Desert | 2 PNGs | 479–539 KB. |
| iPhone 17 Pro Max (orange, silver, indigo) | 5 files (`-orange.png` + `-1/-2.png`, `-silver-1/2.png`, `-indigo.png`) | Orange has 3 near-duplicates (396/533/898 KB) — dedupe. |
| iPhone XS Max gold | `1.jpg` (14 KB) + `1.png` (518 KB) + `2.png` (970 KB) | Same shot in 3 formats — dedupe to one WebP. |
| Anker chargers | `anker-20w-charger.png` (293 KB), Zolo 20W black ×4 JPGs, Zolo 30W ×3 + "new" ×3 JPGs | Zolo 30W vs 30W-new have identical sizes (84/110/40 KB) — almost certainly the same photos duplicated. |
| Apple 35W charger | `1.jpg` (16 KB) + `1.png` (329 KB) + `2.jpg` (5 KB) + `2.png` (362 KB) | Same shots duplicated across formats. |
| HK23 Pro Plus (smartwatch) | `1.png` (631 KB) + `2.jpg` (182 KB) + `3.png` (212 KB) | Only non-Apple-branded device photo in the folder. |

### 2.2 What is missing entirely (0 files)

- **iPad — 0 photos** (category pill exists, catalog filter exists).
- **MacBook — 0 photos.**
- **AirPods / Apple Watch (Apple) — 0 photos** (only the HK23 watch above).
- **Cases, screen protectors, cables, power banks — 0 photos** (accessories category).
- **Repair / spare parts — 0 photos** (no cracked-screen, battery-swap, or workbench photo).
- **Store / interior / counter / staff — 0 photos.**
- **Hero product shot — 0 photos** (hero uses the logo only).
- **Category banners — 0 photos.**
- **Trust imagery — 0 photos** (no inspection, warranty card, or packaging photo).

### 2.3 Duplicates / weight to fix (no new photography needed)

- Same shot in 2–3 formats (PNG + JPG + WebP): `iphone-11-pro-gold-1`,
  `apple-35w-charger-1/2`, `iphone-xs-max-gold-1`. Keep **one WebP per shot**.
- Near-duplicate `-1/-2` pairs for nearly every iPhone are front/back or
  angle variants — keep at most 2 angles per model, convert to WebP ≤ 120 KB.
- Total folder is ~18 MB of mostly 400–970 KB PNGs; the catalog loads them via
  plain `<img>` with no `sizes` — this is the single biggest image-performance
  fix, before any new image is added.

## 3. Image plan — what each incomplete page needs

Style rules (from DESIGN-PLAN §4.1/§4.3, apply to every image below):
flat titanium disc/surface (`#F5F5F7` on `#050507`), one apple-red accent
(`#FF3B30`) only on price/CTA/battery ring, **no neon glow, no gradient
backgrounds**, real product photography carries the colour. All images:
**WebP, `next/image`, `sizes` set, ≤ 120 KB each (hero ≤ 200 KB)**,
aspect ratios as listed. Prefer the real photos in §2.1 wherever they exist.

### 3.1 Reuse real photos (no generation needed)

| Page / slot | Image | Source file | Treatment |
|---|---|---|---|
| `/` hero | iPhone 17 Pro Max orange, front 3/4 on titanium disc | `iphone-17-pro-max-orange-1.png` → WebP | 4:5, hero, `priority`, battery ring drawn in SVG (not baked into the photo) |
| `/` services — repair card | iPhone 13 Pro Max Sierra (represents a serviced device) | `iphone-13-pm-sierra-1.png` → WebP | 16:10 crop, counter surface |
| `/` services — trade-in card | iPhone 15 Pro Max Natural + iPhone 11 black (old → new) | `iphone-15-pm-natural-1.png`, `iphone-11-black-1.png` → WebP | 16:10, two-device composition |
| `/` services — accessories card | Apple 35W charger + Anker Zolo | `apple-35w-charger-1.jpg`, `anker-zolo-30w-1.jpg` → WebP | 16:10, flat lay on titanium |
| `/products/[id]` gallery | Existing per-model `-1/-2` photos | As stored | Convert to WebP, max 2 angles, add zoom |
| `/compare` header thumbs | Existing per-model `-1` photos | As stored | 1:1 thumbs, 96 px display |
| `/services` trade-in condition guide | iPhone 11 red (good condition example) + iPhone 11 Pro gold (like-new example) | `iphone-11-red-1.png`, `iphone-11-pro-gold-1.webp` | 4:3, side-by-side "كالجديد / جيد" |
| Invoice header | Real logo (once X-1 is fixed) | `/assets/boox-logo-outline.png` (to be supplied) | 1:1, 56 px, print-safe (black on white) |

### 3.2 To generate — ONLY where no real photo exists (do NOT generate yet)

Each entry: subject, composition, style, ratio, format. All prompts are for
a clean product photo on the titanium counter, matching the tokens above.
**No prices, phone numbers, or addresses are invented in any prompt.**

| # | Page / slot | Subject & composition | Ratio / size |
|---|---|---|---|
| G-1 | `/` hero — fallback if the 17 Pro Max photo is unusable | One iPhone Pro, titanium back, floating 12 px above a flat `#F5F5F7` disc on `#050507`, soft top light, no text, no glow | 4:5, WebP ≤ 200 KB |
| G-2 | `/products` — iPad category banner | iPad Pro on titanium counter, keyboard-free, screen showing a neutral home screen (no readable text), same lighting as G-1 | 16:9, WebP ≤ 120 KB |
| G-3 | `/products` — MacBook category banner | MacBook Air, half-open, on titanium counter, same lighting | 16:9, WebP ≤ 120 KB |
| G-4 | `/products` — AirPods / Apple Watch banner | AirPods Pro case open + Apple Watch on a titanium stand, same lighting | 16:9, WebP ≤ 120 KB |
| G-5 | `/products` — accessories banner | Flat lay: case, screen protector, cable, power bank in a neat row on titanium, top-down | 16:9, WebP ≤ 120 KB |
| G-6 | `/services` — repair hero | Technician hands (no face) replacing an iPhone battery on a clean workbench, tools arranged, warm neutral light, no logos | 16:9, WebP ≤ 120 KB |
| G-7 | `/services` — repair price cards (3 small) | Cracked screen close-up; battery with health 85% indicator; charging port close-up — each on titanium, no text baked in | 4:3 each, WebP ≤ 100 KB |
| G-8 | `/` — store / trust strip | Shop counter interior: glass display with iPhones, warm light, no people facing camera, no readable signage | 16:9, WebP ≤ 120 KB |
| G-9 | `/` — inspection proof | iPhone on a diagnostic stand with a checklist card beside it (blank card, no text), same lighting | 4:3, WebP ≤ 100 KB |
| G-10 | `not-found.tsx` (404) | One iPhone on titanium disc, slightly out of frame as if "lost", minimal, no text | 1:1, WebP ≤ 100 KB |
| G-11 | `/compare` empty state | Three iPhones standing in a row on titanium, middle one slightly forward, minimal | 16:9, WebP ≤ 100 KB |
| G-12 | `/products` empty state | One iPhone on titanium disc with a magnifier beside it, minimal, no text | 4:3, WebP ≤ 100 KB |

**Generation rules:** real photos first (§3.1); generate only G-2–G-12 (and
G-1 only if the 17 Pro Max file proves unusable). Never generate a photo of a
specific product the shop actually stocks if a real file exists. Never bake
prices, phone numbers, addresses, or the words "Apple Authorized" into a
generated image.

## 4. What the professional complete version needs per page (checklist)

| Page | Sections a complete version must have | Copy (Arabic, final wording per interface-copy) | CTAs | Data needed |
|---|---|---|---|---|
| `/` | Hero (real phone + battery ring + price) · category pills with counts · catalog · services with photo+price+duration · reviews · tracking shortcut · contact (address + hours + delivery) · footer | Hero: product name + "كسر زيرو · بطارية 100% · ضمان 30 يوم" (only if true) | "اسأل على واتساب" (hero) · "احجز صيانة على واتساب" · "تتبع طلبك" | Hero product + price; hours; delivery areas/fees |
| `/products` | Category banners (real photos) · filters · grid · illustrated empty state | Category one-liners, no emoji in headings | "اسأل على واتساب" per card (already) | "30 يوم ضمان" confirmation; per-category banner photos (G-2–G-5) |
| `/products/[id]` | Gallery + zoom · full specs (chip/camera/screen/year) · description template · warranty card · delivery/pickup/returns strip · reviews · share · similar | Spec labels plain; error: "تعذّر تحميل المنتج — تحقّق من الاتصال وحاول مجددًا" + retry | "اسأل على واتساب" · "أضف إلى السلة" · "شارك المنتج" | Spec data per model; warranty truth; delivery/returns terms |
| `/compare` | Spec table incl. chip/camera/screen/year/warranty · verdict line · WhatsApp per column · stacked mobile cards · empty state with suggestions | Verdict: "الأفضل قيمة: …" / "الأفضل بطارية: …" | WhatsApp per product | Spec data per model |
| `/services` | Repair price table + durations + repair warranty · trade-in guide + valuation time · special-order fees/times · tracking section · success with tracking no. | "تغيير البطارية — خلال ساعة — ضمان …" (owner values only) | "احجز صيانة على واتساب" · "تتبع طلبك" | **All repair prices, durations, repair warranty, delivery fees/areas** |
| `/share/invoice` | Branded header (real logo) · document body · print/WhatsApp/download actions · print stylesheet · footer with confirmed address/phone | "فاتورة Boox Store" + document no. + date | "اطبع الفاتورة" · "أرسلها واتساب" | Address/phone confirmation; logo file |
| `loading` / `error` / `not-found` | Skeleton / error with home+WhatsApp+retry / 404 with search + popular products + shortcuts | Error: "حدث خطأ — جرّب مجددًا أو كلمنا واتساب" | "العودة للرئيسية" · "اسأل على واتساب" | 4 popular products (from sales data) |
| `/auth/login` | Login form + forgot-password link | "نسيت كلمة المرور؟" | "تسجيل الدخول" | Reset flow decision |
| `/auth/register` | **Owner decision first** (§1.8) — do not build further until decided | — | — | Owner: SaaS onboarding intentional or leftover? |
| Cart drawer | Items + coupon + pickup/delivery + fee line + order no. + browse CTA when empty | Empty: "السلة فاضية — تصفح المنتجات" + button | "تصفح المنتجات" (empty) · "إتمام الشراء" | Delivery fee + areas + times |

## 5. Orphaned complete components (built, never mounted — wire them in, don't rebuild)

| Component | File | What it is | Where it belongs |
|---|---|---|---|
| `ReviewSection` | `src/components/ReviewSection.tsx` | Full reviews: list, breakdown bars, write-a-review form, localStorage | `/products/[id]` under the specs |
| `TrackingSection` | `src/components/TrackingSection.tsx` | Phone lookup for trade/maintenance requests + live updates + admin replies | `/services` below the form + a "تتبع طلبك" shortcut on `/` |
| `ProductDetail` (+ `ShareButton`, `ReserveForm`, `CallbackForm`) | `src/components/products/ProductDetail.tsx` | Alternate detail view with share/reserve/callback | Either delete or merge its share/reserve pieces into the live `[id]` page — do not keep two detail pages |
| `BrandsMarquee` | `src/components/BrandsMarquee.tsx` | Scrolling brand strip | **Do NOT mount as-is** — copy claims "Apple Authorized / AppleCare / Pay Later" are unverified; rewrite to true claims only ("فحص فني شامل / ضمان حقيقي / استبدال") or delete |
| `MaintenanceForm` / `TradeForm` | `src/components/MaintenanceForm.tsx`, `src/components/TradeForm.tsx` | Standalone forms (older versions of the `/services` tabs) | Delete after confirming `/services` covers them, or mount one as the canonical form — do not keep three versions |
| `AlsoViewed` | `src/components/AlsoViewed.tsx` | "Viewed" strip | Optional on `[id]`; verify usage first |
| `home/*`, `layout/*`, `products/ProductCard`, `ui/ProductCardV2` | `src/components/home/`, `src/components/layout/`, etc. | Duplicate heroes/cards/navs/footers | Verify usage, keep one of each (DESIGN-PLAN §5 item 9) |

## 6. Needs owner (do NOT invent — implementation is blocked on these)

1. **Logo file** — supply `/assets/boox-logo-outline.png` (or confirm the JPG is the logo). Blocks X-1 on every page.
2. **Address + hours** — branch address text (invoice footer says "كورنيش النيل - المناشي البلد" — confirm current), working hours, and whether there is a second branch.
3. **Phones** — store WhatsApp is `201113614021` (verified in code); store voice phone appears as `01113614021` on the invoice footer (verify); designer WhatsApp `201062028428` appears in the footer (confirm it should stay public).
4. **Warranty truth** — is "30 يوم ضمان" true for all products? Is the product-page fallback "ضمان سنة كاملة ضد عيوب الصناعة" true? What is the warranty on a *repair*?
5. **Repair catalogue** — price + duration for every repair (screen, battery, charging port, camera, back glass…), genuine-vs-copy parts policy, free-inspection terms.
6. **Trade-in** — valuation time ("نقيّم جهازك خلال…"), condition guide (photos of each grade), whether an estimate range can be shown.
7. **Delivery** — fees, areas, times; pickup terms; returns/exchange policy.
8. **`/auth/register` decision** — SaaS onboarding intentional (rebrand + link it) or leftover (remove/gate it)? (§1.8)
9. **Reviews** — are there real customer reviews to seed, or does the store start from zero (then remove the fake 4.8/124 and mount the empty `ReviewSection`)?
10. **Product data** — per-model specs (chip, camera, screen, year), real descriptions, and real photos for iPad / MacBook / AirPods / accessories (or approve generating G-2–G-5).
11. **Popular products** — which 4 products go on the 404 page (from sales data, not guessed).
12. **"Apple Authorized / AppleCare"** — confirm the shop is *not* Apple-authorized before anyone mounts `BrandsMarquee` or similar claims.

## 7. Verified contact facts (from code — reuse, do not re-invent)

- WhatsApp (store): `201113614021` — used in `src/lib/products.ts`
  (`buildWhatsAppUrl`/`getWhatsAppNumber`), `src/components/Contact.tsx`
  (`DEFAULT_CONFIG.whatsapp_number`), `src/app/services/page.tsx`
  (shipping tab, hardcoded `wa.me/201113614021`), `src/components/cart/CartDrawer.tsx`
  (`buildCheckoutMessage`), `src/components/ui/FooterV2.tsx` (env fallback).
- Maps: `https://maps.app.goo.gl/ryLFkd2CCWUFcsxV6` — `Contact.tsx` only.
- Social: Facebook `https://www.facebook.com/ahmed.m.yahia.2025`,
  TikTok `https://www.tiktok.com/@boox_store`,
  Instagram `https://www.instagram.com/ahmed_boox22` — `Contact.tsx` +
  `FooterV2.tsx` (Facebook/TikTok/Instagram handles agree across both files).
- Invoice footer (unverified, needs owner): "كورنيش النيل - المناشي البلد |
  هاتف: 01113614021" (`src/app/share/invoice/page.tsx`, footer).
- Designer WhatsApp in the site footer: `201062028428`
  (`src/components/Contact.tsx`, "Designed by yehia helal" block).

## 8. Priority order for completing the pages

1. **P0 — X-1 logo file** (breaks every page's branding + PWA icons).
2. **P0 — Remove fake 4.8/124 ratings** (X-4) and the "غيّر الكود" empty-state
   string; fix the raw-error display on `[id]`.
3. **P1 — `/products/[id]`**: mount reviews, add delivery/returns strip,
   description template, skeleton + friendly error.
4. **P1 — `/services`**: repair price table + durations + warranty, mount
   tracking, success state with tracking number (all blocked on owner §6.5–6.7).
5. **P1 — `/`**: hero rebuild (DESIGN-PLAN), services cards with photo/price/
   duration, contact block with address + hours.
6. **P2 — `/compare`**: extra spec rows, verdict, WhatsApp per column,
   fixed empty-state link (`/products` not `/#products`).
7. **P2 — `/share/invoice`**: print + share actions, real logo, print CSS.
8. **P2 — `loading` / `error` / `not-found`**: skeleton, error with
   WhatsApp fallback, 404 with search + popular products.
9. **P2 — Images**: dedupe `public/images/` to one WebP per shot (≤ 120 KB),
   convert cards/detail to `next/image`; generate only G-2–G-12.
10. **P3 — `/auth/register` decision** (§1.8) + `/auth/login` forgot-password;
    delete/merge orphaned duplicates (§5); fix dead `/maintenance` + `/trade`
    links and the BottomNav observer list.
