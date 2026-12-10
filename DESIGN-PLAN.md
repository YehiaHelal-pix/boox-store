# Boox Store — Design Plan (Anthropic frontend-design skill)

- Site: https://boox-store.vercel.app/ — "Boox Store | ملك التفاح 🍎"
- Repo: `YehiaHelal-pix/boox-store`, public, Next.js 15 / React 19 / TypeScript
- Head at clone time: `8dae1ea0d5eca9b5f0ad9762a32ce5dc44e42cac` ("Trigger Vercel build for installments - sync tabs")
- Work copy: `~/workspace/boox-store-work/` (public clone, no credentials)
- Status: **PLAN ONLY.** No source edited, no push, no deploy, no merge.
- Method: read-only code audit (plain file reads; no build/test/run inside the repo).
  A clone-output execution-risk notice appeared after cloning, so no further
  shell/git/npm commands were run inside the repo afterwards. `.env.vercel.local`
  (present in the repo root) was **not opened**. No secrets are reproduced here.
- Live-browser analysis is running separately; this plan is from the code audit alone.

## 1. Subject / audience / primary job

- **Subject:** a Cairo shop selling iPhones (new + "كسر زيرو"), iPads, MacBooks,
  accessories, and repair — trading on trust: real battery health, real warranty,
  real inspection ("فحص فني شامل").
- **Audience:** Egyptian buyers on phones, comparing used iPhones by price,
  battery %, storage, and condition. They decide on WhatsApp, not in a cart.
- **Primary job (one sentence):** help a buyer pick the right iPhone in under a
  minute and start a WhatsApp conversation about it — with the price, battery,
  and warranty visible before anything else.
- **Evidence the job is WhatsApp, not checkout:** `src/lib/products.ts`
  `buildWhatsAppUrl()` / `getWhatsAppNumber()` (default `201113614021`) builds a
  full product inquiry message; `src/components/Contact.tsx` DEFAULT_CONFIG
  carries the same number and the Maps link
  `https://maps.app.goo.gl/ryLFkd2CCWUFcsxV6`; the cart (`src/store/cart.ts`,
  zustand `persist`, key `boox-cart`) exists but the product card's real
  conversion path is WhatsApp. Design must make WhatsApp the hero action.

## 2. Repo structure (what exists now)

```
src/app/            layout.tsx, page.tsx, globals.css (~4,300 lines), catalog.css,
                    loading.tsx, error.tsx, not-found.tsx
                    products/  products/[id]/  compare/  services/  share/invoice/
                    auth/  admin/ (dashboard, products, categories, leads, homepage…)
                    api/   (products, categories, orders, leads, maintenance, settings,
                            announcement, trade, auth, admin, dashboard, share)
src/components/    Hero.tsx, ProductsGrid.tsx, ProductCard.tsx, CategoryPills.tsx,
                    Navbar.tsx, BottomNav.tsx, Preloader.tsx, StarsCanvas.tsx,
                    Services.tsx, Contact.tsx, MaintenanceForm.tsx, TradeForm.tsx,
                    AnnouncementBar.tsx, ScrollObserver.tsx, Toast.tsx,
                    BrandsMarquee.tsx, ReviewSection.tsx, TrackingSection.tsx,
                    effects/ (FloatingStars.tsx, ScrollProgress.tsx),
                    home/ (HeroSection, FeaturedProducts, ServicesSection,
                           LocationSection, StatsSection, TrustBadges),
                    layout/ (Navbar, BottomNav, Footer, PromoBanner),
                    cart/ (CartButton, CartDrawer),
                    products/ (ProductCard, ProductGrid, ProductDetail,
                               ProductFilters, ProductsCatalog, AddToCartBtn,
                               ReserveForm, CallbackForm, ShareButton, …),
                    ui/ (Reveal, MagneticButton, CountUp, ProductCardV2,
                         CategoryChipsV2, FooterV2, AskBooxButton, Skeleton, Toast)
src/lib/            products.ts, whatsapp.ts, apple-data.ts, utils.ts, types.ts,
                    supabase/ (client, server, queries, admin, env…), auth/admin.ts
src/hooks/          useProducts.ts (+ others)
src/store/          cart.ts, compare.ts, coupon.ts
public/             images/ (~50 product photos, mixed .png/.jpg/.webp duplicates),
                    assets/boox-logo.jpg, manifest.json, robots.txt
                    — NO sw.js (see §4.8)
Root clutter: legacy/ (old static site), اقساط/ (separate Vite installments app),
  ~25 *.bat / *.ps1 deploy scripts, *.json dumps (api_response, team_info,
  patch_output_dir…), scratch/, extract_legacy.js, test_db.js, .env.vercel.local
```

Actually-used home shell (from `src/app/layout.tsx` + `src/app/page.tsx`):
`Preloader + StarsCanvas + ambient orbs + Navbar + AnnouncementBar + Hero +
CategoryPills + ProductsGrid + Services + Contact + FooterV2 + BottomNav +
AskBooxFloating + ToastContainer + ScrollObserver`. The `home/*`, `layout/*`,
`products/ProductCard`, and `ui/ProductCardV2` variants look unused — verify
before deleting anything.

## 3. Audit — what is wrong now (code evidence)

### 3.1 Performance (F4) — the site fights its own speed
1. **Fixed 2.5–2.8 s preloader blocks first paint.** `src/components/Preloader.tsx`:
   two stacked loaders (`#preloader` fades at 2.8 s, `#loading-screen` at 2.5 s)
   on `setTimeout`, unrelated to actual load. This alone can push LCP past 2.5 s.
2. **Always-on animation layers on every page.** `src/app/layout.tsx` mounts
   `Preloader`, `StarsCanvas` (fixed canvas, `requestAnimationFrame` loop,
   40 stars — `src/components/StarsCanvas.tsx`), three ambient orbs
   (`globals.css` `.ambient-orb`, 30–45 s infinite animations) and a grid
   pattern. All paint/composite forever, including on admin pages.
3. **Two font families × 8 weights.** `src/app/layout.tsx`: Cairo
   400/600/700/900 + Tajawal 400/500/700/800, both `arabic` + `latin` subsets.
4. **Images bypass `next/image`.** `src/components/ProductCard.tsx` uses
   `motion.img src={p.image_url}` — no `sizes`, no blur placeholder, no
   format selection. `public/images/` holds the same shot in several formats
   (e.g. `iphone-11-pro-gold-1.png` + `.webp`, `apple-35w-charger-1.jpg` +
   `.png`, `iphone-17-pro-max-orange.png` + `-1.png` + `-2.png`).
5. **Homepage products are client-fetched, never SSR'd.**
   `src/hooks/useProducts.ts`: `fetch('/api/products', { cache: 'no-store' })`
   in `useEffect` → first paint is a spinner (`ProductsGrid.tsx` loading state),
   no server-rendered products for LCP/SEO. `page.tsx` is a server component
   that renders client components only.
6. **Heavy / suspicious runtime deps** (`package.json`): `framer-motion ^11`,
   `react-intersection-observer`, `canvas-confetti`, plus `jimp`, `jsdom`,
   `pg` in `dependencies` (not devDependencies). `pg`/`jsdom`/`jimp` have no
   obvious storefront use — verify usage, then move/remove.
7. **A ~4,300-line monolith stylesheet.** `src/app/globals.css` holds two
   overlapping token sets (`--bg/--neon-1…3` and `--bg-primary/--neon-cyan…`),
   a "fluid system" of `!important` overrides, dead legacy rules, and
   `catalog.css` imported inside it. `tailwind.config.ts` is v3-style while
   the project uses Tailwind v4 (`@tailwindcss/postcss`) — the config is
   likely ignored; tokens live in raw CSS instead.

### 3.2 Design — generic defaults, not a designed store
8. **The exact default the skill warns against:** near-black background
   (`--bg: #03030a`) + indigo/cyan/violet neon gradients + glass cards
   everywhere + gradient text on every heading. Nothing in it is specific to
   an iPhone shop except the logo and the slogan.
9. **Big-number + gradient stats** (the other named default):
   `src/components/Hero.tsx` — "100%" warranty, "24/7" support, "+N أجهزة
   متوفرة" (and `displayCount` starts at 0, so the first stat reads the
   placeholder text "أجهزة متوفرة" until the `boox-stats` event fires).
10. **Fake social proof, hardcoded.** `src/components/ProductCard.tsx`:
    `const rating = (p as any).rating ?? 4.8; const reviewCount = (p as any).reviewCount ?? 124;`
    — every product shows 4.8 (124 تقييم) regardless of real data. Remove or
    wire to real reviews.
11. **Copy contradicts the config.** `Hero.tsx` hardcodes the `<h2>` slogan
    "من بوكس تشتري تفاح وانت بالك مرتاح 🍎" while `DEFAULT_CONFIG` carries
    `hero_slogan_line1/line2` that the h2 never uses. Emoji inside buttons
    ("تصفح الكتالوج 📱", "مقارنة الأجهزة 📊") and headings ("🛍️ الكتالوج
    الرئيسي") — interface-copy rule: buttons name their result, no filler.
12. **Duplicated components (F2).** Three product cards
    (`components/ProductCard.tsx`, `components/products/ProductCard.tsx`,
    `components/ui/ProductCardV2.tsx`), two Navbars, two BottomNavs, two
    Footers, two Toasts, two Heroes (`components/Hero.tsx` vs
    `components/home/HeroSection.tsx`), and three scroll-reveal systems
    (`ui/Reveal.tsx` + `ScrollObserver.tsx` + `.anim-reveal` CSS).
    `page.tsx` wraps **every** section in `<Reveal>` — fade-in on every
    section, the exact pattern the skill forbids.

### 3.3 Motion — decoration everywhere, action nowhere
13. **Infinite ambient motion, zero of it answering the user:** hero logo glow
    (4 s infinite), neon slogan pulsate (2.5 s infinite), electric lines
    (2.5–3 s infinite), floating spec badges (`animate-bounce`), product image
    bob (5 s infinite, `ProductCard.tsx`), orbs (30–45 s), stars rAF loop.
    Card tilt re-renders on **every mousemove** (`setRotateX/setRotateY` per
    move, `ProductCard.tsx`) — pointer-only delight that costs mobile nothing
    and desktop frames, and does nothing on touch.
14. **No `prefers-reduced-motion` found** in the files inspected (globals.css,
    Reveal, Hero, Preloader, StarsCanvas). WCAG 2.2 AA failure state, F3.

### 3.4 Mobile / RTL / accessibility (F3)
15. Tiny text: hero badges `text-[9px]`, labels `text-[10px]–[11px]`;
    `--text-dim: #64748b` on `#03030a` is ~4:1 — below AA for small text.
16. Mobile filter drawer (`ProductsGrid.tsx`): panel slides `x: '100%'`
    inside a `dir="rtl"` `justify-end` container — verify the slide direction
    is correct in RTL; the floating filter button (`bottom-6 left-6`) sits
    above the fixed bottom nav — check overlap on small screens.
17. Search/category/filter state travels by `window` CustomEvents
    (`boox-category`, `boox-search`, `boox-stats`) — no URL state, so a
    filtered/search view cannot be shared or refreshed. Focus management in
    the filter drawer / cart drawer is not evident; icon-only nav buttons
    need verified accessible names.
18. **Failure states:** `useProducts.ts` shows the raw fetch error string
    (`setError(message)` from the caught error) to users; the empty state
    says "حاول تقليل فلاتر البحث أو تغيير الكود" ("change the code" — a
    developer string leaked into user copy). Price filter defaults to a
    75,000 cap while the slider max is 90,000 (`ProductsGrid.tsx`) — arbitrary.

### 3.5 Security / correctness (F5, F6)
19. `next.config.ts`: `experimental.serverActions.allowedOrigins: ['*']` —
    over-permissive. `layout.tsx` registers `/sw.js`, but `public/` has no
    `sw.js` — a 404 on every page load (verify in network log).
20. `.env.vercel.local` is committed in the repo root — owner must check git
    history and rotate any real values; `.env.example` ships a default admin
    username. (Values not reproduced here.)

## 4. Design plan (token system first)

### 4.1 Tokens — "Titanium counter, one apple"
Drawn from the subject (an Apple counter in Cairo), not from neon-SaaS defaults.
Light text on true black like an Apple product page; **one** fruit-red accent
(the apple, the price, the CTA); WhatsApp green only ever means WhatsApp.

| Token | Hex | Role |
|---|---|---|
| `midnight` | `#050507` | Page background (true black, not blue-black) |
| `counter` | `#121216` | Card / counter surface (flat, no glass blur) |
| `titanium` | `#F5F5F7` | Primary text (Apple's signature light grey) |
| `steel` | `#9A9AA3` | Muted text — AA-safe on `#050507` (≥ 4.5:1 at 14 px+) |
| `apple` | `#FF3B30` | **The one accent:** price, primary CTA, battery ring, sale badge |
| `whatsapp` | `#25D366` | WhatsApp actions only — never decoration |

- **Type — LOCKED 2026-11-24 by owner choice: Alexandria headlines + IBM Plex Sans Arabic body.** Alexandria 800/900 for display headlines (modern geometric Arabic, tech-premium, distinctive at large sizes); IBM Plex Sans Arabic 400/500/700 for body, prices, specs and buttons (clean, highly readable). Variable fonts only, `arabic` subset only, `display: swap`, preload only the headline weight, max 3 weights total per family. Roles are face + weight + size, never decoration. Line length < 80 chars; no all-caps labels, no eyebrow label above the hero.
- **Radii:** 20 px cards, 14 px controls, full-round only for the battery ring.
- **Shadows:** one soft black shadow; no neon glow, no coloured drop-shadows.
- **Review vs. generic defaults:** the old plan (near-black + indigo/cyan/violet
  neon + glass everywhere + gradient headings) is the listed generic default —
  replaced by flat titanium surfaces, a single red accent, and real product
  photography carrying the colour. The red is justified by the subject
  (تفاح / Apple) and is used in exactly three places: price, primary CTA,
  battery ring.

### 4.2 Layout concept — "the counter"
Desktop: a product-counter page. The hero is **one real iPhone, large**,
on a flat titanium disc, with a spec strip underneath (battery ring, storage,
warranty) — like a phone lying on the shop counter. Below: category chips,
then the catalog grid (4 cols), then repair as a service counter, then contact.

```
Desktop (1280)
┌──────────────────────────────────────────────────────┐
│ Boox Store        [ بحث ]            واتساب   السلة │
├──────────────────────────────────────────────────────┤
│                                                      │
│        ( iPhone photo, large, on titanium disc )     │
│        iPhone 15 Pro Max — كسر زيرو                  │
│        [○ 100% بطارية] [256GB] [ضمان 30 يوم]         │
│        42,500 ج.م        [ اسأل على واتساب ]         │
│                                                      │
├──────────────────────────────────────────────────────┤
│ آيفون | آيباد | ماك بوك | إكسسوارات | صيانة          │
├──────────────────────────────────────────────────────┤
│ [card] [card] [card] [card]   ← catalog, price first │
│ [card] [card] [card] [card]                          │
├──────────────────────────────────────────────────────┤
│ الصيانة: فحص مجاني… [ احجز صيانة على واتساب ]         │
├──────────────────────────────────────────────────────┤
│ واتساب | العنوان على الخريطة | انستجرام | تيك توك    │
└──────────────────────────────────────────────────────┘

Mobile (390)
┌──────────────────┐
│ Boox   [بحث] [سلة]│
├──────────────────┤
│  ( iPhone photo ) │
│  iPhone 15 Pro Max│
│  42,500 ج.م       │
│ [ اسأل على واتساب ]│
├──────────────────┤
│ chips (scroll →) │
├──────────────────┤
│ [card]  [card]   │
│ [card]  [card]   │
├──────────────────┤
│ [تصفية الأجهزة]  │  ← above bottom nav, never under it
│ الرئيسية | بحث | سلة | تواصل │  ← bottom nav
└──────────────────┘
```

### 4.3 The one bold element
**The hero iPhone + battery ring.** One oversized real product photo (not the
logo, not a gradient) with a circular battery gauge drawn around its price.
Everything else is quiet: flat cards, one red, no glow. If the hero photo is
weak, the whole page is weak — photography is the design.

### 4.4 Motion plan — one orchestrated moment, then only answers
- **The one moment (hero, on load, ≤ 900 ms, transform/opacity only):**
  phone rises 12 px + fades in → battery ring draws 0→100% → price counts up
  once to the real price. Then it stops. Forever.
- **Micro-interactions on user action only:** add-to-cart button press
  (scale .97 + toast "أضيفت إلى السلة"), filter apply (drawer spring close),
  card press (subtle lift), WhatsApp button (no animation — it leaves the site).
- **Removed outright:** Preloader, StarsCanvas, ambient orbs, grid pattern,
  electric lines, neon pulsate, logo glow loop, floating badges, infinite
  card bob, mousemove tilt, `Reveal` on every section (keep at most one
  reveal: the catalog heading, or none).
- **`prefers-reduced-motion`:** a global media query in `globals.css` that
  kills all animation/transition, plus `useReducedMotion` gating in the hero
  (show final state instantly). Verified manually + in the production gate.
- **No new animation library.** framer-motion stays only if the drawer/hero
  needs it; otherwise CSS transitions replace it on cards (see §5).

### 4.5 Performance plan (F4 targets)
- Targets (production build, mobile + desktop): **LCP ≤ 2.5 s, INP ≤ 200 ms,
  CLS ≤ 0.1.** Proof: saved report with conditions, not a single Lighthouse run.
- Delete the preloader (or cap it at real `load` event, never a fixed timer).
- Server-render the catalog: `page.tsx` fetches products server-side with
  revalidation (replace `cache: 'no-store'` client fetch in `useProducts.ts`
  for the homepage); keep client fetch only for filter/search interactions.
- `next/image` for every product photo, with `sizes`, AVIF/WebP, one format
  per shot (dedupe `public/images/`), `priority` only on the hero image.
- Locked fonts: Alexandria 800/900 headlines + IBM Plex Sans Arabic 400/500/700 body, variable, `arabic` subset only, `display: swap`; drop Cairo + Tajawal.
- Remove `StarsCanvas`/orbs/grid (kills a permanent rAF loop + paint cost);
  remove `jimp`/`jsdom`/`pg`/`canvas-confetti` if usage search confirms they
  are unused; audit `framer-motion` + `react-intersection-observer` per
  component and drop where CSS suffices.
- Split `globals.css` (~4,300 lines) into `tokens.css` + `base.css` +
  component styles; delete dead legacy rules and the `!important` fluid
  overrides; resolve the Tailwind v4 vs v3-config conflict (tokens in CSS).
- Fix the `/sw.js` 404 (remove registration or ship a real worker) and tighten
  `serverActions.allowedOrigins` from `'*'`.

### 4.6 Interface copy (interface-copy skill)
- Buttons name their result: "اسأل على واتساب" (not "تواصل"), "أضف إلى السلة",
  "احجز صيانة على واتساب", "طبّق الفلاتر". No emoji in buttons/headings.
- Errors say what happened + the fix: "تعذّر تحميل المنتجات — تحقّق من
  الاتصال وحاول مجددًا" (never the raw error, never "غيّر الكود").
- Empty state is an invitation: "لا توجد أجهزة بهذه المواصفات — جرّب إزالة
  فلتر البطارية أو السعر" + button "امسح كل الفلاتر".
- One action name through the whole flow: WhatsApp inquiry stays "اسأل على
  واتساب" everywhere.

### 4.7 لحظة الدهشة (Wow Moment) — إضافة بطلب المستخدم
**القاعدة الملزمة (من السكيل):** لحظة واحدة منسّقة قوية عند التحميل + تفاعلات
على فعل المستخدم فقط — وليس أنيميشن على كل قسم. وكل حركة بـ
`transform` / `opacity` فقط (لا `filter` ولا `blur` ولا خصائص layout، لأن
توهج الشعار الحالي يحرّك `filter: drop-shadow()` وهو من أغلى ما يمكن تحريكه).
من الخدع الخمس التالية، **واحدة فقط** تُشغَّل كاللحظة المنسّقة عند التحميل،
والباقي إمّا تفاعل على فعل المستخدم أو يُرفَض/يُؤجَّل. لا تُشغَّل خدعتان
معًا أبدًا.

| # | الخدعة | ماذا يرى العميل | التكلفة على الأداء | الموبايل | `prefers-reduced-motion` | الحكم |
|---|---|---|---|---|---|---|
| 1 | **الهيرو ثلاثي الأبعاد يميل مع المؤشر** — الآيفون في الهيرو يميل ±6° ويتبع المؤشر، مع انعكاس ضوئي يتحرك معه | الهاتف "حي" تحت يدك، كأنك تمسكه | متوسطة: `transform` فقط، لكن يجب تقييدها بـ `requestAnimationFrame` + `pointer: fine` فقط — النسخة الحالية في `ProductCard.tsx` تستدعي `setState` مع كل `mousemove` (إعادة رسم لكل حركة) وهذا هو الخطأ الذي يجب عدم تكراره | لا يعمل باللمس كما هو؛ البديل على الموبايل: إمالة خفيفة أثناء السحب على الهيرو فقط، أو ثابت تمامًا (المقبول: ثابت) | يُلغى تمامًا — صورة ثابتة | **تُشحن كجزء من اللحظة المنسّقة** (مع الخدعة 5)، سطح مكتب فقط، بحدّ ±6° وعودة نابضة عند المغادرة |
| 2 | **كشف المنتج بأسلوب Apple عند التمرير** — بطاقات الكتالوج ترتفع 16px وتظهر، والصورة تكبّر من 1.04 إلى 1.0، مرة واحدة لكل بطاقة، بتتابع 60ms | الكتالوج "يُبنى" أمامك وأنت تنزل | منخفضة: `transform`/`opacity` فقط عبر `IntersectionObserver` + CSS (يستبدل `ui/Reveal.tsx` و`framer-motion` على البطاقات) | يعمل — `IntersectionObserver` مدعوم، والتتابع يُختصَر على الشاشات الصغيرة | تظهر البطاقات فورًا بدون حركة | **تُشحن** — لكنها تفاعل على التمرير، وليست اللحظة المنسّقة؛ بطاقة واحدة لكل صف كحدّ أقصى للحركة المتزامنة |
| 3 | **أزرار مغناطيسية** — زر "اسأل على واتساب" ينجذب نحو المؤشر ويعود بنابض عند المغادرة | الزر "يلحق" يدك قبل أن تضغطه | منخفضة: `translate` فقط، بلا إعادة رسم للمحتوى؛ مكوّن جاهز أصلًا: `src/components/ui/MagneticButton.tsx` — إعادة استخدام، لا كود جديد | لا `hover` على اللمس → لا يعمل؛ البديل: ضغطة `scale(.97)` عند اللمس | يُلغى المغناطيس، يبقى زرًا عاديًا | **تُشحن** — على زرّ CTA الرئيسي فقط، لا على كل الأزرار |
| 4 | **بارالاكس عند التمرير (هيرو فقط)** — صورة الهاتف تتحرك أبطأ من العنوان أثناء التمرير، كأنها تطفو فوق الصفحة | عمق سينمائي في أول شاشة | منخفضة–متوسطة: `translateY` فقط مع `will-change: transform`، ويجب أن يكون على طبقة واحدة؛ أي بارالاكس على أكثر من طبقتين يُلغى | يُخفَّف (نصف المسافة) أو يُلغى تحت 768px — التمرير باللمس لا يتحمّل طبقات ثقيلة | يُلغى تمامًا | **تُشحن مخففة** — طبقة واحدة، هيرو فقط، وملغاة على الموبايل الصغير |
| 5 | **حلقة البطارية تُرسَم + السعر يعدّ** — حلقة حول السعر تُرسم من 0 إلى 100% ثم يقفز السعر عدًّا إلى قيمته الحقيقية (مكوّن `ui/CountUp.tsx` موجود أصلًا) | "100% بطارية" تتحول من رقم إلى إثبات بصري أمام عينك | منخفضة: `stroke-dashoffset` (رسم SVG) + عدّاد رقمي؛ كلها خصائص رخيصة، وتحدث مرة واحدة | يعمل بالكامل — لا يعتمد على المؤشر | تُعرض النتيجة النهائية فورًا (100% والسعر كامل) بدون رسم أو عدّ | **هذه هي اللحظة المنسّقة** — تُشغَّل مرة واحدة عند التحميل خلال ≤ 900ms مع خدعة 1، ثم تتوقف نهائيًا |

**المرفوض صراحة (رغم قوته البصرية): التدرج اللوني الحي / الشفق المتحرك
(aurora) خلف الهيرو.** تكلفته دهان مستمر (repaint) على مساحة كبيرة، ويعيد
إدخال هوية النيون التي ألغتها التوكنات في §4.1، ويتعارض مع "كل شيء هادئ
عدا عنصر جريء واحد". البديل المقبول: لمعة تيتانيوم واحدة تكنس قرص الهيرو
مرة واحدة مع اللحظة المنسّقة (ترجمة طبقة `transform` فقط)، لا حلقة لانهائية.

**قواعد تنفيذ اللحظة (تُقاس في بوابة الإنتاج F4):**
- حدّ أقصى لحركتين متزامنتين على الشاشة في أي لحظة (الهيرو فقط).
- لا حركة لانهائية في أي مكان بعد التعديل: تُلغى النجوم، والهالات، وخطوط
  الكهرباء، وتوهج النيون، وتأرجح الشارات، وتأرجح صورة البطاقة.
- كل حركة تحترم `prefers-reduced-motion` عبر قاعدة CSS عامة + فحص
  `useReducedMotion` في الهيرو؛ يُختبر يدويًا بإعدادات النظام قبل التسليم.
- الهدف يبقى: LCP ≤ 2.5s / INP ≤ 200ms / CLS ≤ 0.1 — أي خدعة تُخلّ
  بهدف واحد تُحذف، مهما كانت مبهرة.

## 5. Prioritized change list

### Critical (do first, one at a time, each verified)
1. **Kill the preloader + ambient layers.** Delete `Preloader` (2.5/2.8 s
   fixed timers) and `StarsCanvas`/orbs/grid from `layout.tsx`; remove the
   `sw.js` registration or ship the worker. *Files: `src/components/Preloader.tsx`,
   `src/components/StarsCanvas.tsx`, `src/app/layout.tsx`, `src/app/globals.css`
   (`.ambient-orb`, `.space-grid-pattern`, `#loading-screen`).*
2. **Server-render the catalog.** Move the homepage product fetch server-side
   with revalidation; keep `useProducts.ts` only for interactive filtering.
   *Files: `src/app/page.tsx`, `src/hooks/useProducts.ts`, `src/app/api/products/`.*
3. **Apply the token system (§4.1) and delete the neon theme.** Replace the
   dual token sets and gradient headings with midnight/titanium/steel/apple;
   drop Cairo + Tajawal, use locked Alexandria + IBM Plex Sans Arabic. *Files: `src/app/globals.css`,
   `src/app/layout.tsx`, `tailwind.config.ts`.*
4. **Rebuild the hero around one real iPhone + battery ring (§4.3/§4.4).**
   Replace logo-centric hero + floating badges + stats bar with the product
   hero and the single 900 ms orchestrated moment; remove `Reveal` wrapping
   every section in `page.tsx`. *Files: `src/components/Hero.tsx`,
   `src/app/page.tsx`.*
5. **Remove fake ratings + fix copy.** Delete hardcoded `4.8 / 124` in
   `ProductCard.tsx`; use the config slogan (or hardcode once, not both);
   strip emoji from buttons/headings; rewrite error + empty states per §4.6.
   *Files: `src/components/ProductCard.tsx`, `src/components/Hero.tsx`,
   `src/components/ProductsGrid.tsx`.*
6. **Images: `next/image` everywhere + dedupe `public/images/`.**
   Replace `motion.img` in `ProductCard.tsx`; one format per shot; `sizes` +
   `priority` only on hero. *Files: `src/components/ProductCard.tsx`,
   `src/components/products/ProductDetail.tsx`, `public/images/`.*

### Important
7. **One motion system, reduced-motion respected.** Delete the infinite
   animations (neon pulsate, electric lines, logo glow, card bob, tilt);
   add the global `prefers-reduced-motion` rule; keep micro-interactions
   on user action only. *Files: `src/app/globals.css`,
   `src/components/ProductCard.tsx`, `src/components/ui/Reveal.tsx`.*
8. **URL state for search/category/filters** (replace the `boox-*`
   CustomEvent bus) so filtered views are shareable/refreshable; verify the
   RTL drawer direction and the filter-button vs bottom-nav overlap on mobile.
   *Files: `src/components/ProductsGrid.tsx`, `src/components/CategoryPills.tsx`,
   `src/components/Navbar.tsx`.*
9. **Dedupe components (F2).** Verify usage, then keep one Navbar, one
   BottomNav, one Footer, one Toast, one ProductCard, one Hero; delete the
   unused `home/*`, `layout/*`, `products/ProductCard`,
   `ui/ProductCardV2` variants. *Files: `src/components/**` (see §2).*
10. **Split `globals.css` + fix Tailwind v4 tokens.** Tokens file, base file,
    component files; delete dead rules and `!important` fluid overrides.
    *Files: `src/app/globals.css`, `src/app/catalog.css`, `tailwind.config.ts`.*
11. **Accessibility pass (F3, WCAG 2.2 AA):** raise `--text-dim` to the
    `steel #9A9AA3` token, minimum 14 px body / no 9 px labels, verify
    accessible names on icon-only buttons, focus order + focus management
    in drawers, keyboard completion of search → filter → WhatsApp flow.
12. **Security/correctness (F5/F6):** rotate anything in `.env.vercel.local`
    history, remove the default admin username from `.env.example`, tighten
    `serverActions.allowedOrigins`, audit/remove `jimp`/`jsdom`/`pg`/
    `canvas-confetti` from runtime deps. *Files: `next.config.ts`,
    `package.json`, `.env.example`.*

### Nice-to-have
13. Repair as a first-class flow: dedicated `/services` booking that
    pre-fills the WhatsApp message with device + problem (reuse
    `buildWhatsAppUrl` pattern).
14. Compare page polish (it exists at `src/app/compare/page.tsx`) — keep, but
    only after the catalog is fast; it is not the primary job.
15. Real reviews: only re-add ratings when a real review source exists.
16. Repo hygiene (separate, owner-approved): archive `legacy/` and `اقساط/`,
    delete the `.bat`/`.ps1` deploy scripts and JSON dumps from the repo root.

## 6. Production gate (before any change ships)
F1 functionality (every button works, forms validate, empty/loading/error
states) · F2 architecture (reuse conventions, no duplicates) · F3 accessibility
(WCAG 2.2 AA, keyboard + reduced-motion checks) · F4 performance (LCP ≤ 2.5 s,
INP ≤ 200 ms, CLS ≤ 0.1, production build, mobile + desktop, saved report) ·
F5 security (no secrets in bundle, `allowedOrigins` tightened) · F6 failure
states (console clean, offline/error handling, `/sw.js` resolved).

## 7. What this plan deliberately does NOT do
- No source code edited in this step; no push/deploy/merge.
- No new animation library, no new font, no new colour beyond the six tokens.
- No cart/checkout rebuild — WhatsApp is the checkout; the cart stays secondary.
- No claim about live-browser findings (separate analysis running); any
  conflict between this code audit and the live findings must be reconciled
  before implementation, with the live evidence winning on visual facts.

## 6. Model & color system — every iPhone, every color (added 2026-11-24 per owner request)

**Owner requirement:** every iPhone model is present with ALL its colors; the customer picks a color; the same background logo / distinctive Boox identity stays behind every model; the shop owner decides per color, at that time, whether it is available or not.

**What exists today (verified in code):**
- `src/lib/apple-data.ts` already lists iPhone models X → 16 Pro Max with per-model colors (English names) and storage options, plus `getColorsForModel()` — but it stops at 16; the 17 family (17 / 17 Pro / 17 Pro Max / 17 Air) is missing even though 17 Pro Max photos exist in `public/images/`.
- A product today is ONE row = one model + one color + one storage (`src/lib/products.ts`: `color: string`, `color_hex: null`, `in_stock`, `is_available`). There is no variant grouping: the same model in 4 colors is 4 separate product rows.
- Availability control already exists per row (`is_available`, `in_stock` in `src/lib/admin-products.ts:173-176`, filtered in `src/lib/supabase/queries.ts` and `src/app/api/products/route.ts:75`), but the storefront never shows an unavailable color — it just disappears.

**Design (no schema break):**
- **One model page, color swatches:** each model page shows its full official color list as swatch dots (real hex per color, Arabic name under the selected one, e.g. "تيتانيوم صحراوي"). Selecting a color swaps the product photo + price + battery (for used) but NOT the frame: the same titanium disc, the same Boox logo watermark behind the phone, the same layout — the identity is the constant, the color is the variable.
- **Availability is a state, not a disappearance:** available color = full color dot, price visible, WhatsApp CTA "اسأل على واتساب" with the model + color + storage in the message. Unavailable color = dot shown greyed with a slash, photo dimmed, label "غير متاح حالياً" + secondary CTA "اسأل عن توفره" (WhatsApp inquiry, lead). Never hide a color the customer is looking for.
- **Owner control (admin):** in `admin/products`, per variant row a single toggle "متاح / غير متاح" (the existing `is_available` field) + price and stock for that color/storage. No new table needed in v1; a `product_variants` table is the v2 cleanup if rows multiply.
- **Data to extend:** add 17 family to `IPHONE_MODELS` in `apple-data.ts` with official colors + storage, add a `color_hex` + Arabic-name map (today `COLOR_OPTIONS` in `products.ts:31` is only 10 generic Arabic names and `color_hex` is always `null`), and group the catalog by model so the customer browses models first, colors second.
- **iPhone 18 — CONFIRMED by owner 2026-11-24, availability control per variant (model + color + storage).** Verified from web sources 2026-11-24: **iPhone 18 Pro and 18 Pro Max were announced 9 Sep 2026 and released 18 Sep 2026** (A20 Pro, 12GB RAM). Official colors for BOTH Pro models: **Black, Silver, Glacier, Burgundy**. Storage for both: **256GB / 512GB / 1TB / 2TB**. Add exactly these two models to `IPHONE_MODELS` with those colors/storage; each of the 4 colors × 4 storages is a variant the owner toggles متاح/غير متاح. **Base iPhone 18 is NOT added as in-stock:** it was not released with the Pro models and is expected Spring 2027 (Mar/Apr), with conflicting unconfirmed color reports — list it only as "قريباً — اسأل عن الحجز" with no colors invented, until Apple confirms them. Do not copy any price from web sources into the store; prices come from the owner only.
- **Images:** one hero shot per model on the shared Boox background; per-color shots reuse the same background/logo framing where a real photo exists, otherwise the same phone render tinted to the color swatch — never a different background per color.
- **Needs owner (do not invent):** confirm the 17/18 color lists and which models are actually stocked (new vs "كسر زيرو"), per-color prices, and whether an unavailable color should take a "notify me" WhatsApp lead or just an inquiry. Used units: availability is per physical unit, so a color can be available in 256GB and unavailable in 512GB — the toggle is per variant (model + color + storage), not per model.

## 7. Payment — Vodafone Cash + InstaPay to 01113614021 (added 2026-11-24 per owner request)

**Owner requirement:** the customer can pay for anything bought through Vodafone Cash and InstaPay, both to **01113614021**.

**Verified facts (web research 2026-11-24, do not invent otherwise):**
- There is NO direct merchant API that lets a website take a Vodafone Cash payment straight into a personal wallet number. The automatic route is a licensed gateway: Paymob's Mobile Wallet integration (Vodafone Cash / Orange / Etisalat / WE) — customer enters wallet phone, Paymob sends OTP, Paymob confirms via webhook; needs a Paymob merchant account (KYC, API key, wallet integration ID, HMAC), fees ~2.5% + 1 EGP/transaction.
- There is NO public InstaPay merchant API. Routes are: (a) a licensed provider that offers InstaPay inside checkout (e.g. Kashier / Flash — InstaPay via Flash, "launching soon" at Paymob), or (b) manual transfer to the owner's number/IPA + receipt upload + admin confirmation. InstaPay limits per CBE: 70,000 EGP/transaction, 120,000/day, 400,000/month; fee 0.1% (min 0.50, max 20 EGP).

**Design — v1 (ship this): manual transfer + proof, owner confirms**
1. Checkout → payment step: customer picks Vodafone Cash or InstaPay; page shows the exact total + number 01113614021 with copy buttons for both.
2. Customer pays from their own app, then enters the transaction reference + uploads a screenshot proof, taps "تأكيد الدفع".
3. Order status becomes "بانتظار تأكيد الدفع من المتجر" with an order number. It NEVER shows "تم الدفع" before the owner confirms.
4. Owner confirms/rejects in admin (existing orders/leads flow); on confirm, order moves to confirmed; a "send payment details on WhatsApp" button sends order no. + amount + method + reference to 201113614021.
5. Copy on the pay page: "الدفع تحويل مباشر — يتم تأكيد طلبك بعد مراجعة الإثبات". No fake "payment successful" state, no invented API, no fees shown that were not confirmed.

**v2 (later, needs owner decision + onboarding):** Paymob wallet integration for automatic Vodafone Cash confirmation, and Flash/Kashier for automatic InstaPay — both need merchant onboarding (ID / commercial register, bank account) and gateway fees. Do not start v2 until the owner chooses a provider and completes onboarding; never put gateway keys in client code or in the repo.

## 8. Contact icons — iPad dark-mode squircles (added 2026-11-24 per owner request)

All contact/social icons (WhatsApp, Facebook, TikTok, Instagram, Maps/location, phone) use one shape everywhere (contact section, footer, payment page, floating WhatsApp button): an **iPad dark-mode squircle** — continuous-curve rounded square (~28% radius), dark glass surface #121216 with a subtle top gradient, a thin light top edge and a deep bottom shadow, brand-colored or pure-white glyph depending on legibility, hover lifts slightly and brightens the edge, press `scale(.96)`. Same size/grid everywhere; no plain circles, no sharp squares, no neon. Respects `prefers-reduced-motion` (no lift/glow when enabled).

## 9. Owner dashboard — private admin (added 2026-11-24 per owner request)

**Owner requirement:** a page only for the owner to manage the site: visitor numbers and where visitors opened the site from, and add / delete / edit products and everything else.

**What exists today (verified in code):** an admin area already exists at `/admin` (login-gated, `admin/dashboard/page.tsx` with tabs dashboard / products / orders / maintenance / trade / settings / logs; stats from `/api/dashboard/stats`: total/active products, pending/completed orders; product CRUD in `admin/products/*`; leads in `admin/leads`). **What does NOT exist:** any visitor analytics — no pageviews, no geo, no country/city tracking anywhere in `src/`.

**Design:**
- **Access:** owner-only, behind the existing admin login; remove the public "لوحة الإدارة" link from the main navbar (browser finding #17) — admin is reached only by direct URL + login. No visitor ever sees it.
- **Overview:** visitors today/week/month, top-viewed products, pending vs completed orders, pending payment confirmations.
- **Visitor places:** aggregate country/city only (e.g. Cairo, Giza, Alexandria), from Vercel geo headers / IP geolocation on the server — never precise GPS, never a named person, never an individual IP shown. Implementation: a lightweight server-side pageview log (Supabase table `page_views`: path, country, city, device type, day — no IP stored, no cookies for tracking) + a dashboard aggregation; or Vercel Analytics / Plausible as the no-code alternative. Privacy note shown in the dashboard.
- **Products:** full CRUD per variant (model + color + storage + price + battery + photos + is_available toggle) — the same toggle from §6; edits reflect in the catalog immediately.
- **Orders & payments:** list orders with payment method (Vodafone Cash / InstaPay), reference, proof screenshot, status (pending confirmation / confirmed / rejected), confirm/reject actions.
- **Settings:** store name, WhatsApp number, address, hours, homepage announcement, repair price list, delivery/returns text — all editable without code.
- **Preview note:** the interactive preview will show this dashboard with clearly-labelled DEMO data; real visitor numbers only exist after the real code ships with the pageview log enabled.


## 10. Checkout / payment preview — 2026-12-10

- Interactive design preview: \`previews/checkout-payment-preview.html\`.
- The preview is mobile-first and supports Arabic/English plus dark/light themes.
- It demonstrates method selection (Vodafone Cash / InstaPay), the configured transfer-number presentation with copy action, transaction reference, receipt upload, order summary, and the pending-confirmation state.
- All order values are explicitly demo data. The preview does not submit a payment, upload a receipt, create an order, or mark an order paid.
- Implementation is intentionally held until the owner reviews the preview, per the workflow in \`AGENTS.md\`.
- The live payment page still contains a hardcoded display number. The next implementation step is to expose only the public transfer-number setting through the storefront settings API, read it in the payment page, and update the separate admin application to edit the same \`site_config.payment_number\` setting.
- The admin application is not among the connected GitHub repositories currently available in this session. Do not invent its path or add admin pages to the storefront repository.
- Keep manual payment confirmation: customer submits reference + receipt; order remains \`waiting_confirmation\` until an authorized admin explicitly verifies it. Do not represent a screenshot or customer submission as proof of successful settlement.
