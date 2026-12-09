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

## 10. صفحة الموديل — `/models/[slug]` (تصميم كامل، معاينة 2026-11-27)
المعاينة: `model-page-iphone-18-pro-max.html` (iPhone 18 Pro Max — الألوان الأربعة الرسمية: Black / Silver / Glacier / Burgundy).

**البنية:** هيدر (لوجو + EN/ع + داكن/فاتح) · مسرح coverflow · لوحة معلومات (الاسم، الألوان، السعة، الضريبة، CTA، مشاركة، تتبّع) · تبويبات (التعليقات | جرابات الهاتف) · صفحة جرابات الموديل (`#cases`).

**Coverflow (بدون Three.js/WebGL):** كل لون = صورة بطل حقيقية من الـ zip بعد قصّ الخلفية وتوحيد الحجم (بدون أي تلوين CSS). `perspective` + لكل عنصر `translateX/translateZ/rotateY/scale` + `opacity` فقط. سحب/سهمين/كيبورد. اختيار لون (نقطة أو صورة) يحرّك العنصر للمركز ويفرد الزاوية له. لحظة التحميل: دخول بعمق مرة واحدة ≤900ms. لا حركة لانهائية. `prefers-reduced-motion` = حالة نهائية فورية.

**المنتج غير المتاح:** `opacity:.3` على الصورة والنقطة فقط. لا نص/شطبة/شارة. الضغط يفتح «نبّهني لما يتوفر». زر الـ CTA الرئيسي يتحول لـ «نبّهني» لما اللون المحدد غير متاح.

**الضريبة (لكل منتج، يدخلها الأدمن — لا نسب مخترعة):** حقلان في الأدمن: الحالة {معفي | عليه ضريبة (القيمة غير معروضة) | عليه ضريبة + القيمة معروضة | غير محدد (البلوك يختفي)} + نص القيمة الحر. الواجهة تعرض ما أدخله الأدمن حرفياً.

**الطلب والرد الحي (من غير حسابات عملاء):**
1. «اطلب السعر والتفاصيل» أو «نبّهني لما يتوفر» ← نموذج: المنتج (تلقائي: موديل + لون + سعة) + الاسم + الموبايل (تحقق `01[0125]xxxxxxxx`).
2. يتولد رقم طلب `BX-####` ويظهر كارت متابعة على شاشة العميل «بانتظار رد المتجر».
3. الطلب يصل لوحة الأدمن بكل التفاصيل + رقم العميل؛ الأدمن يكتب الرد (السعر/التفاصيل).
4. الرد يظهر فوراً في كارت العميل. إعادة الفتح: «تتبّع طلبك» = رقم الموبايل + رقم الطلب.
- **للتنفيذ الحقيقي:** جدول Supabase `requests` (id, kind, name, phone, product, variant, status, reply, created_at) + Supabase Realtime على صف الطلب؛ القراءة بالـ `id + phone` فقط عبر route handler (لا قراءة مفتوحة للجدول) + rate limit. في المعاينة الحالة داخل الصفحة فقط.

**التعليقات:** مجهول أو باسم حقيقي (تبديل). تبدأ من الصفر — لا تقييمات نجوم ولا تعليقات وهمية. (قرار مطلوب: مراجعة الأدمن قبل النشر؟)

**المشاركة:** WhatsApp / Facebook / نسخ الرابط، squircle داكن + توهج دخاني بلون العلامة (أخضر / أزرق / أبيض)، نفس الحجم والشكل.

**جرابات الهاتف:** `#cases` صفحة جرابات الموديل (سيليكون / شفاف / جلد / مضاد للصدمات) — كل كارت يفتح نفس نموذج الطلب. صور الجرابات والأنواع الفعلية من المالك.

**بيانات/صور:** iPhone 18 Pro Max عنده صورة واحدة لكل لون (من 126 صورة)، فالزاوية تتغير بالـ coverflow مش بصور زوايا مختلفة. اللوجو الحقيقي غير موجود في الملفات → علامة BOOX نصية كخلفية مؤقتة حتى يوصل الملف.

### 10.1 تحديث: مراجعة التعليقات + الشعار
- **حالات التعليق:** `pending` (بانتظار مراجعة المتجر) → `approved` (يظهر للجميع) | `rejected` (يختفي عن الجمهور، يبقى في الأدمن ويمكن الموافقة عليه لاحقاً). الحذف نهائي. جدول `comments` (id, product_slug, author_name nullable = مجهول, body, status, created_at). سياسة RLS: القراءة العامة `status='approved'` فقط، الإدراج مفتوح بحالة `pending` فقط، والتعديل/الحذف للأدمن فقط. العميل يرى تعليقه المعلّق عبر معرّف محلي بالجلسة.
- **الشعار:** مستخدم كـ `mask-image` (أصل واحد، `--tx` يحدد اللون) في الهيدر (52px) وكعلامة مائية خلف المسرح (opacity .08) وأيقونة التبويب. أُزيلت علامة BOOX النصية المؤقتة.
- **10.2 الشعار:** نسختان فعليتان بدل القناع: `boox-logo-white.png` على الداكن (هيدر + علامة مائية .08 + توهج `drop-shadow` ثابت على الهيدر فقط) و`boox-logo.jpg` على الفاتح (multiply). التبديل عبر متغير `--logoimg` حسب `data-theme`.


## 11. الشعار الرسمي الجديد — Boox Store (نسخة النيون المتدرج، 2026-11-27)
**مرجع التصميم:** اللوجو الحقيقي القديم من الموقع الحي (`boox-store-logo-neon.png`: تفاحة نيون متدرجة + مفك + ورقة + Boox Store بخط يد). هذا الإصدار يحافظ على هويته (خط نيون متدرج سماوي ← بنفسجي ← وردي، تفاحة، مفك، ورقة، الاسم داخل التفاحة) لكن بتنفيذ أنضف. **يلغي** أي وصف سابق للشعار (النسخة السوداء B-مصمت) ويحل محل كل الشعارات القديمة.

**ما تحسّن عن القديم:**
- خط واحد بسمك ثابت 8.5 (القديم: سُمك متفاوت + خدوش/شرر) ومنحنيات مرسومة هندسياً.
- تفاحة **من غير قضمة** (القديم كان نسخة شبه حرفية من شكل آبل)، متماثلة، بحافة سفلية ناعمة.
- الاسم **مقروء**: «Boox» Poppins Bold + «STORE» Poppins Medium بتباعد حروف بنفس عرض الاسم (القديم: خط يد متصل صعب القراءة بالحجم الصغير). محوّل لمسارات — لا اعتماد على خط.
- مفك مصمت (وزن بصري) + ورقة بخط (توازن مع الخطوط)، حذف عناصر السماعة الطبية والنقط التي كانت تزحم الرمز.
- **نظام ألوان رسمي:** تدرّج بخمس نقاط للداكن `#22D3EE → #3B82F6 → #8B5CF6 → #E94BD0 → #FF7A59` (0/.38/.64/.84/1، اتجاه قطري 82% أفقي)، ونسخة أغمق للفاتح `#0891B2 → #2563EB → #6D28D9 → #C026D3 → #EA580C`. التوهج (نيون) على الداكن فقط، ثابت.

**النسخ** (كل واحدة: `-neon-dark` توهج للداكن · `-gradient-light` للفاتح · `-white` · `-black` · بلا لاحقة = `currentColor`، كلها SVG + PNG شفاف):
- `emblem` — التفاحة + الاسم بداخلها (الأساسي: غلاف، مطبوعات، سوشيال، 404).
- `symbol` — التفاحة + حرف B بداخلها (أيقونات، علامة مائية، favicon، `boox-app-icon-512/180.png`).
- `horizontal` — الرمز + «Boox STORE» (هيدر الموقع). في الصفحات: متغيرات `--g0..--g4` تبدّل التدرج مع الثيم، وتوهج `drop-shadow` ثابت على الداكن.

**قواعد:** أقل عرض للأفقي 120px، للإيمبلم 96px، للرمز 24px (أقل من كده الرمز فقط) · مساحة فارغة ≥ عرض الورقة · ممنوع تغيير التدرج أو تمطيطه · على الصور/الخلفيات المزدحمة استخدم `-white` أو `-black` · النيون ممنوع على الفاتح.

**الكود (SVG، نسخة `currentColor` — الألوان تُطبَّق بالـ CSS أو استخدم ملفات `-neon-dark`/`-gradient-light` الجاهزة):**

`boox-symbol.svg`
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="1.7 -43.1 196.5 244.4" role="img" aria-label="Boox Store"><defs></defs><path d="M100 76C104 60 120 50 142 52C168 54 179 86 172 122C166 152 150 182 122 182C113 182 107 180.6 100 180.6C93 180.6 87 182 78 182C50 182 34 152 28 122C21 86 32 54 58 52C80 50 96 60 100 76Z" fill="none" stroke="currentColor" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 49Q61.4 42.2 65 11Q95.6 17.8 92 49Z" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 49L71.1 19.5" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M111.1 42L114.9 44L120.3 36.7L127.6 22.9L134.6 16.4C136.9 17.2 139.7 15.4 142.4 10.4L154.7 -12.8C157.1 -17.2 155 -22 151.4 -23.9L147 -26.2C143.4 -28.1 138.2 -27.2 135.9 -22.8L123.6 0.3C120.9 5.4 121 8.7 123 10.2L121.5 19.7L114.2 33.4ZM141.9 -20.6L149.6 -16.5C150.2 -16.1 150.5 -15.3 150.1 -14.6L150.1 -14.6C149.8 -13.9 148.9 -13.7 148.3 -14L140.6 -18.1C139.9 -18.5 139.6 -19.3 140 -20L140 -20C140.4 -20.7 141.2 -20.9 141.9 -20.6ZM138.4 -14.1L146.1 -10C146.8 -9.6 147 -8.8 146.7 -8.1L146.7 -8.1C146.3 -7.4 145.5 -7.2 144.8 -7.5L137.1 -11.6C136.4 -12 136.2 -12.8 136.5 -13.5L136.5 -13.5C136.9 -14.2 137.7 -14.4 138.4 -14.1ZM135 -7.5L142.6 -3.5C143.3 -3.1 143.6 -2.3 143.2 -1.6L143.2 -1.6C142.8 -0.9 142 -0.6 141.3 -1L133.6 -5.1C133 -5.4 132.7 -6.3 133.1 -7L133.1 -7C133.4 -7.7 134.3 -7.9 135 -7.5Z" fill="currentColor" fill-rule="evenodd"/><path d="M124.7 135.1Q124.7 142.9 119.3 147.5Q113.9 152 104.2 152L75.3 152L75.3 90L103.2 90Q112.6 90 118 94.3Q123.3 98.7 123.3 106.1Q123.3 111.5 120.4 115.2Q117.6 118.8 112.8 120.2Q118.2 121.4 121.5 125.5Q124.7 129.7 124.7 135.1ZM90.4 115.1L100.3 115.1Q104 115.1 106 113.4Q107.9 111.8 107.9 108.6Q107.9 105.5 106 103.8Q104 102.1 100.3 102.1L90.4 102.1ZM109.5 133.1Q109.5 129.8 107.3 128Q105.1 126.1 101.3 126.1L90.4 126.1L90.4 139.8L101.5 139.8Q105.3 139.8 107.4 138.1Q109.5 136.4 109.5 133.1Z" fill="currentColor" fill-rule="evenodd"/></svg>
```

`boox-emblem.svg`
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="1.7 -43.1 196.5 244.4" role="img" aria-label="Boox Store"><defs></defs><path d="M100 76C104 60 120 50 142 52C168 54 179 86 172 122C166 152 150 182 122 182C113 182 107 180.6 100 180.6C93 180.6 87 182 78 182C50 182 34 152 28 122C21 86 32 54 58 52C80 50 96 60 100 76Z" fill="none" stroke="currentColor" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 49Q61.4 42.2 65 11Q95.6 17.8 92 49Z" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 49L71.1 19.5" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M111.1 42L114.9 44L120.3 36.7L127.6 22.9L134.6 16.4C136.9 17.2 139.7 15.4 142.4 10.4L154.7 -12.8C157.1 -17.2 155 -22 151.4 -23.9L147 -26.2C143.4 -28.1 138.2 -27.2 135.9 -22.8L123.6 0.3C120.9 5.4 121 8.7 123 10.2L121.5 19.7L114.2 33.4ZM141.9 -20.6L149.6 -16.5C150.2 -16.1 150.5 -15.3 150.1 -14.6L150.1 -14.6C149.8 -13.9 148.9 -13.7 148.3 -14L140.6 -18.1C139.9 -18.5 139.6 -19.3 140 -20L140 -20C140.4 -20.7 141.2 -20.9 141.9 -20.6ZM138.4 -14.1L146.1 -10C146.8 -9.6 147 -8.8 146.7 -8.1L146.7 -8.1C146.3 -7.4 145.5 -7.2 144.8 -7.5L137.1 -11.6C136.4 -12 136.2 -12.8 136.5 -13.5L136.5 -13.5C136.9 -14.2 137.7 -14.4 138.4 -14.1ZM135 -7.5L142.6 -3.5C143.3 -3.1 143.6 -2.3 143.2 -1.6L143.2 -1.6C142.8 -0.9 142 -0.6 141.3 -1L133.6 -5.1C133 -5.4 132.7 -6.3 133.1 -7L133.1 -7C133.4 -7.7 134.3 -7.9 135 -7.5Z" fill="currentColor" fill-rule="evenodd"/><path d="M72.6 120.1Q72.6 123.6 70.1 125.7Q67.6 127.8 63.2 127.8L50 127.8L50 99.4L62.8 99.4Q67.1 99.4 69.5 101.4Q72 103.4 72 106.8Q72 109.3 70.7 110.9Q69.3 112.6 67.2 113.2Q69.6 113.8 71.1 115.7Q72.6 117.6 72.6 120.1ZM56.9 110.9L61.4 110.9Q63.1 110.9 64 110.1Q64.9 109.4 64.9 107.9Q64.9 106.5 64 105.7Q63.1 105 61.4 105L56.9 105ZM65.6 119.1Q65.6 117.6 64.6 116.8Q63.7 115.9 61.9 115.9L56.9 115.9L56.9 122.2L62 122.2Q63.7 122.2 64.7 121.4Q65.6 120.6 65.6 119.1ZM74.6 116.5Q74.6 113 76.2 110.4Q77.7 107.7 80.4 106.3Q83 104.9 86.3 104.9Q89.7 104.9 92.3 106.3Q95 107.7 96.5 110.4Q98.1 113 98.1 116.5Q98.1 120 96.5 122.6Q95 125.3 92.3 126.7Q89.6 128.1 86.3 128.1Q83 128.1 80.3 126.7Q77.7 125.3 76.2 122.6Q74.6 120 74.6 116.5ZM91 116.5Q91 113.8 89.7 112.3Q88.3 110.9 86.3 110.9Q84.3 110.9 83 112.3Q81.7 113.8 81.7 116.5Q81.7 119.2 83 120.7Q84.3 122.1 86.3 122.1Q88.2 122.1 89.6 120.7Q91 119.2 91 116.5ZM99.8 116.5Q99.8 113 101.3 110.4Q102.8 107.7 105.5 106.3Q108.2 104.9 111.5 104.9Q114.8 104.9 117.4 106.3Q120.1 107.7 121.6 110.4Q123.2 113 123.2 116.5Q123.2 120 121.6 122.6Q120.1 125.3 117.4 126.7Q114.7 128.1 111.4 128.1Q108.1 128.1 105.4 126.7Q102.8 125.3 101.3 122.6Q99.8 120 99.8 116.5ZM116.2 116.5Q116.2 113.8 114.8 112.3Q113.4 110.9 111.5 110.9Q109.5 110.9 108.1 112.3Q106.8 113.8 106.8 116.5Q106.8 119.2 108.1 120.7Q109.4 122.1 111.4 122.1Q113.4 122.1 114.8 120.7Q116.2 119.2 116.2 116.5ZM139.6 127.8L135.3 121.5L131.6 127.8L124.2 127.8L131.6 116.3L123.9 105.2L131.7 105.2L136 111.5L139.7 105.2L147.1 105.2L139.6 116.6L147.3 127.8ZM50 145.4L52 145.4Q52 146.1 52.5 146.6Q53.1 147 54 147Q54.9 147 55.5 146.6Q56 146.1 56 145.4Q56 144.8 55.7 144.5Q55.3 144.1 54.8 143.9Q54.3 143.7 53.5 143.5Q52.4 143.2 51.7 142.9Q51 142.6 50.5 142Q50 141.3 50 140.3Q50 139.3 50.5 138.6Q51 137.9 51.9 137.5Q52.7 137.1 53.9 137.1Q55.5 137.1 56.6 137.9Q57.6 138.7 57.7 140.1L55.7 140.1Q55.6 139.5 55.1 139.1Q54.6 138.7 53.7 138.7Q52.9 138.7 52.4 139.1Q51.9 139.5 51.9 140.2Q51.9 140.7 52.2 141.1Q52.5 141.4 53 141.6Q53.5 141.8 54.3 142Q55.5 142.3 56.2 142.6Q56.9 142.9 57.4 143.6Q57.9 144.2 57.9 145.3Q57.9 146.1 57.4 146.9Q56.9 147.7 56.1 148.1Q55.2 148.6 54 148.6Q52.8 148.6 51.9 148.2Q51 147.8 50.5 147.1Q50 146.3 50 145.4ZM79.7 137.2L79.7 138.7L76.7 138.7L76.7 148.5L74.9 148.5L74.9 138.7L71.9 138.7L71.9 137.2ZM93.4 142.8Q93.4 141.2 94.2 139.9Q95 138.6 96.3 137.8Q97.6 137.1 99.2 137.1Q100.7 137.1 102.1 137.8Q103.4 138.6 104.1 139.9Q104.9 141.2 104.9 142.8Q104.9 144.5 104.1 145.8Q103.4 147.1 102.1 147.8Q100.7 148.6 99.2 148.6Q97.6 148.6 96.3 147.8Q95 147.1 94.2 145.8Q93.4 144.5 93.4 142.8ZM103 142.8Q103 141.6 102.5 140.6Q102 139.7 101.1 139.2Q100.3 138.7 99.2 138.7Q98 138.7 97.2 139.2Q96.3 139.7 95.8 140.6Q95.3 141.6 95.3 142.8Q95.3 144.1 95.8 145Q96.3 146 97.2 146.5Q98 147 99.2 147Q100.3 147 101.1 146.5Q102 146 102.5 145Q103 144.1 103 142.8ZM125 148.5L122.4 144L121 144L121 148.5L119.2 148.5L119.2 137.2L123 137.2Q124.3 137.2 125.2 137.7Q126.1 138.1 126.6 138.9Q127 139.7 127 140.6Q127 141.7 126.4 142.6Q125.7 143.5 124.4 143.8L127.2 148.5ZM121 142.5L123 142.5Q124.1 142.5 124.6 142Q125.1 141.5 125.1 140.6Q125.1 139.7 124.6 139.2Q124.1 138.7 123 138.7L121 138.7ZM143.7 138.7L143.7 142L147.5 142L147.5 143.5L143.7 143.5L143.7 147L148 147L148 148.5L141.8 148.5L141.8 137.2L148 137.2L148 138.7Z" fill="currentColor" fill-rule="evenodd"/></svg>
```

`boox-horizontal.svg`
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4.8 -49.7 351.3 257.5" role="img" aria-label="Boox Store"><defs></defs><path d="M100 76C104 60 120 50 142 52C168 54 179 86 172 122C166 152 150 182 122 182C113 182 107 180.6 100 180.6C93 180.6 87 182 78 182C50 182 34 152 28 122C21 86 32 54 58 52C80 50 96 60 100 76Z" fill="none" stroke="currentColor" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 49Q61.4 42.2 65 11Q95.6 17.8 92 49Z" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 49L71.1 19.5" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M111.1 42L114.9 44L120.3 36.7L127.6 22.9L134.6 16.4C136.9 17.2 139.7 15.4 142.4 10.4L154.7 -12.8C157.1 -17.2 155 -22 151.4 -23.9L147 -26.2C143.4 -28.1 138.2 -27.2 135.9 -22.8L123.6 0.3C120.9 5.4 121 8.7 123 10.2L121.5 19.7L114.2 33.4ZM141.9 -20.6L149.6 -16.5C150.2 -16.1 150.5 -15.3 150.1 -14.6L150.1 -14.6C149.8 -13.9 148.9 -13.7 148.3 -14L140.6 -18.1C139.9 -18.5 139.6 -19.3 140 -20L140 -20C140.4 -20.7 141.2 -20.9 141.9 -20.6ZM138.4 -14.1L146.1 -10C146.8 -9.6 147 -8.8 146.7 -8.1L146.7 -8.1C146.3 -7.4 145.5 -7.2 144.8 -7.5L137.1 -11.6C136.4 -12 136.2 -12.8 136.5 -13.5L136.5 -13.5C136.9 -14.2 137.7 -14.4 138.4 -14.1ZM135 -7.5L142.6 -3.5C143.3 -3.1 143.6 -2.3 143.2 -1.6L143.2 -1.6C142.8 -0.9 142 -0.6 141.3 -1L133.6 -5.1C133 -5.4 132.7 -6.3 133.1 -7L133.1 -7C133.4 -7.7 134.3 -7.9 135 -7.5Z" fill="currentColor" fill-rule="evenodd"/><path d="M124.7 135.1Q124.7 142.9 119.3 147.5Q113.9 152 104.2 152L75.3 152L75.3 90L103.2 90Q112.6 90 118 94.3Q123.3 98.7 123.3 106.1Q123.3 111.5 120.4 115.2Q117.6 118.8 112.8 120.2Q118.2 121.4 121.5 125.5Q124.7 129.7 124.7 135.1ZM90.4 115.1L100.3 115.1Q104 115.1 106 113.4Q107.9 111.8 107.9 108.6Q107.9 105.5 106 103.8Q104 102.1 100.3 102.1L90.4 102.1ZM109.5 133.1Q109.5 129.8 107.3 128Q105.1 126.1 101.3 126.1L90.4 126.1L90.4 139.8L101.5 139.8Q105.3 139.8 107.4 138.1Q109.5 136.4 109.5 133.1Z" fill="currentColor" fill-rule="evenodd"/><path d="M234.4 112.2Q234.4 116.4 231.4 118.9Q228.4 121.4 223.1 121.4L207.2 121.4L207.2 87.4L222.6 87.4Q227.8 87.4 230.7 89.8Q233.6 92.2 233.6 96.2Q233.6 99.2 232 101.2Q230.5 103.2 227.8 104Q230.8 104.6 232.6 106.9Q234.4 109.2 234.4 112.2ZM215.5 101.2L221 101.2Q223 101.2 224.1 100.3Q225.2 99.4 225.2 97.6Q225.2 95.9 224.1 95Q223 94 221 94L215.5 94ZM226 111.1Q226 109.3 224.8 108.2Q223.6 107.2 221.5 107.2L215.5 107.2L215.5 114.7L221.6 114.7Q223.7 114.7 224.9 113.8Q226 112.8 226 111.1ZM236.8 107.9Q236.8 103.7 238.7 100.6Q240.5 97.4 243.7 95.7Q246.9 94 250.9 94Q254.8 94 258 95.7Q261.2 97.4 263.1 100.6Q264.9 103.7 264.9 107.9Q264.9 112.1 263.1 115.2Q261.2 118.4 258 120.1Q254.7 121.8 250.8 121.8Q246.8 121.8 243.6 120.1Q240.4 118.4 238.6 115.3Q236.8 112.1 236.8 107.9ZM256.5 107.9Q256.5 104.7 254.9 102.9Q253.2 101.2 250.9 101.2Q248.4 101.2 246.8 102.9Q245.2 104.6 245.2 107.9Q245.2 111.2 246.8 112.9Q248.4 114.6 250.8 114.6Q253.1 114.6 254.8 112.9Q256.5 111.2 256.5 107.9ZM267 107.9Q267 103.7 268.8 100.6Q270.6 97.4 273.8 95.7Q277 94 281 94Q285 94 288.2 95.7Q291.4 97.4 293.2 100.6Q295.1 103.7 295.1 107.9Q295.1 112.1 293.2 115.2Q291.3 118.4 288.1 120.1Q284.9 121.8 280.9 121.8Q276.9 121.8 273.8 120.1Q270.6 118.4 268.8 115.3Q267 112.1 267 107.9ZM286.6 107.9Q286.6 104.7 285 102.9Q283.4 101.2 281 101.2Q278.6 101.2 277 102.9Q275.4 104.6 275.4 107.9Q275.4 111.2 277 112.9Q278.5 114.6 280.9 114.6Q283.3 114.6 285 112.9Q286.6 111.2 286.6 107.9ZM314.7 121.4L309.6 113.9L305.2 121.4L296.2 121.4L305.1 107.6L296 94.4L305.3 94.4L310.5 101.8L314.8 94.4L323.8 94.4L314.7 108L324.1 121.4ZM207.2 142.7L209.6 142.7Q209.7 143.6 210.3 144.2Q210.9 144.7 212 144.7Q213.2 144.7 213.8 144.2Q214.4 143.6 214.4 142.8Q214.4 142.1 214 141.7Q213.6 141.2 213.1 141Q212.5 140.8 211.4 140.5Q210.1 140.1 209.3 139.8Q208.5 139.4 207.9 138.7Q207.3 137.9 207.3 136.7Q207.3 135.5 207.9 134.6Q208.5 133.7 209.5 133.3Q210.5 132.8 211.9 132.8Q213.9 132.8 215.1 133.8Q216.4 134.8 216.5 136.5L214.1 136.5Q214 135.7 213.4 135.2Q212.7 134.7 211.7 134.7Q210.7 134.7 210.1 135.2Q209.5 135.7 209.5 136.6Q209.5 137.2 209.9 137.6Q210.3 138 210.9 138.2Q211.5 138.5 212.5 138.7Q213.8 139.1 214.6 139.5Q215.5 139.8 216.1 140.6Q216.7 141.4 216.7 142.6Q216.7 143.7 216.1 144.6Q215.6 145.5 214.5 146Q213.5 146.6 212 146.6Q210.7 146.6 209.6 146.1Q208.5 145.6 207.9 144.8Q207.2 143.9 207.2 142.7ZM242.9 133L242.9 134.8L239.3 134.8L239.3 146.5L237.1 146.5L237.1 134.8L233.5 134.8L233.5 133ZM259.4 139.7Q259.4 137.7 260.3 136.1Q261.2 134.6 262.8 133.7Q264.4 132.8 266.2 132.8Q268.1 132.8 269.7 133.7Q271.3 134.6 272.2 136.1Q273.1 137.7 273.1 139.7Q273.1 141.7 272.2 143.3Q271.3 144.8 269.7 145.7Q268.1 146.6 266.2 146.6Q264.4 146.6 262.8 145.7Q261.2 144.8 260.3 143.3Q259.4 141.7 259.4 139.7ZM270.9 139.7Q270.9 138.2 270.3 137.1Q269.7 136 268.6 135.4Q267.6 134.8 266.2 134.8Q264.9 134.8 263.9 135.4Q262.8 136 262.2 137.1Q261.6 138.2 261.6 139.7Q261.6 141.2 262.2 142.3Q262.8 143.5 263.9 144.1Q264.9 144.7 266.2 144.7Q267.6 144.7 268.6 144.1Q269.7 143.5 270.3 142.3Q270.9 141.2 270.9 139.7ZM297.2 146.5L294.1 141.1L292.4 141.1L292.4 146.5L290.2 146.5L290.2 133L294.9 133Q296.4 133 297.5 133.5Q298.6 134.1 299.1 135Q299.7 135.9 299.7 137Q299.7 138.3 298.9 139.4Q298.1 140.5 296.5 140.9L299.9 146.5ZM292.4 139.3L294.9 139.3Q296.1 139.3 296.8 138.7Q297.4 138.1 297.4 137Q297.4 136 296.8 135.4Q296.1 134.8 294.9 134.8L292.4 134.8ZM319.6 134.8L319.6 138.7L324.3 138.7L324.3 140.5L319.6 140.5L319.6 144.7L324.9 144.7L324.9 146.5L317.4 146.5L317.4 133L324.9 133L324.9 134.8Z" fill="currentColor" fill-rule="evenodd"/></svg>
```

## 12. مجموعة الأيقونات والرسوم (قاعدة صفر إيموجي)
- **الأيقونات** (sprite `<symbol>` واحد، 24×24، stroke 1.75، round، `currentColor`): `sun` `moon` `cl` `cr` `x` `share` `bell` `msg` `search` `wa` `fb` `link`. تُستدعى بـ `<svg class="ic"><use href="#i-…"/></svg>`. أي أيقونة جديدة تُرسم بنفس القواعد قبل الاستخدام.
- **المواضع:** تبديل الثيم (sun/moon حسب الحالة) · أسهم العارض (cl/cr) · زر المشاركة (share) · تتبّع الطلب (search) · CTA الطلب (msg) و«نبّهني» (bell) · إغلاق كارت المتابعة (x) · حالة التعليقات الفارغة (msg) · أيقونات المشاركة squircle (wa/fb/link).
- **رسوم الجرابات:** 4 رسوم SVG بأسلوب الخط المتدرج (سيليكون / شفاف / جلد / مضاد للصدمات) حتى تتوفر صور حقيقية للجرابات من المالك، وتُستبدل بها.
- **favicon:** رمز Boox SVG (لا إيموجي).


## 13. قاعدة الأسعار على صفحة الموديل (تحديث 2026-11-27)
**يعدّل §10 ويلغي «لا أسعار مقدماً» للأجهزة الجديدة.**

| الحالة | ما يظهر | الزر | النتيجة |
|---|---|---|---|
| جديد بسعر ثابت | كتلة السعر (أحمر، `XX,XXX ج.م` مؤقت) فوق الضريبة | «اطلب الآن» | نموذج اسم + هاتف → تذكرة `BX-####` → المتجر يؤكد ويرد على شاشة العميل |
| مستعمل | لا سعر ولا كتلة سعر | «اطلب عرض سعر» | نموذج اسم + هاتف → الأدمن يرد بالسعر → يظهر لحظياً للعميل |
| لون غير متاح | صورة باهتة فقط | «نبّهني لما يتوفر» | كما كان |

- **الحالة** (`condition`: new / used / both) صفة يحددها الأدمن لكل منتج؛ `both` يُظهر للعميل اختيار «جديد | مستعمل» تحت السعة. الاختيار يغيّر الكتلة والزر.
- **السعر:** حقل رقمي لكل متغير (موديل + لون + سعة) في الأدمن. حتى وصول الأسعار: `XX,XXX`. الصيغة `{{رقم}} ج.م` (`EGP` بالإنجليزي)، الرقم داخل `<bdi dir="ltr">`.
- **الأدمن:** صندوق الوارد يوضّح نوع الطلب (طلب شراء / طلب عرض سعر / نبّهني) ويعرض «السعر المعروض» وقت الطلب لطلبات الشراء (سجل لما ظهر للعميل).
- **مخطط البيانات:** `variants.condition`، `variants.price_egp` (nullable؛ إلزامي لـ new، ويُتجاهل في الواجهة لـ used)، و`requests.kind` ∈ {order, quote, notify} + `requests.price_shown`.
- **الجرابات:** تبقى «اطلب عرض سعر» حتى يقرر المالك أسعارها.
