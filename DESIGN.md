# Boox Store — DESIGN.md

> Single source of truth for the Boox Store brand and interface system.
> Written for Google Stitch (stitch.withgoogle.com) and for any coding agent
> (Codex) that implements the store. Built Dec 8, 2026 from the owner's
> LOCKED rules — verified against `AGENTS.md`, `DESIGN-PLAN.md`,
> `CLAUDE-MESSAGE-C.md`, `CODEX-INTERFACES-PACKAGE.md` §2–§4 and the
> finished Claude interfaces. Nothing in this file is invented: every exact
> token cites its source; anything not stated in the sources is marked
> `STITCH DECISION` with its constraint in words.
>
> Owner: Yehia Helal. Shop: Boox Store ("ملك التفاح") — iPhones,
> accessories, repair. Site: booxstore.dev. Repo: YehiaHelal-pix/boox-store,
> branch `boox-store-2`.

---

design:
  name: "Boox Store"
  tagline: "ملك التفاح"
  language: "ar-EG"
  direction: "rtl"
  themes: ["dark", "light"]
  default_theme: "dark"

colors:
  # VERIFIED — DESIGN-PLAN.md §4.1 token table ("Titanium counter, one apple")
  # + AGENTS.md + CODEX-INTERFACES-PACKAGE.md §4. These six are the ONLY colors.
  midnight: "#050507"   # page background — true black, NOT blue-black
  counter: "#121216"    # card / counter surface — flat, NO glass blur
  titanium: "#F5F5F7"   # primary text (dark theme) / light-theme background
  steel: "#9A9AA3"       # muted text — AA-safe on #050507 (>= 4.5:1 at 14px+)
  apple: "#FF3B30"       # THE ONE accent — PRICE ONLY (see rule below)
  whatsapp: "#25D366"    # WhatsApp actions ONLY — never decoration
  # STITCH DECISION — light theme: light background #F5F5F7 is verified
  # (model page), but light-theme surface / muted-text hexes are NOT stated
  # in any source. Stitch: derive them from these same tokens (midnight text
  # on titanium, counter surfaces one step darker than the background), keep
  # AA contrast, keep apple-red price-only in both themes.

typography:
  # VERIFIED — locked by owner 2026-11-24 (AGENTS.md, DESIGN-PLAN.md §4.1).
  # Message C item 17 asked Claude to PROPOSE alternatives; no proposal was
  # verified — these locked fonts stand until the owner picks a replacement.
  headline:
    family: "Alexandria"
    weights: [800, 900]
    use: "display headlines only"
  body:
    family: "IBM Plex Sans Arabic"
    weights: [400, 500, 700]
    use: "body, prices, specs, buttons"
  rules:
    - "Variable fonts only, arabic subset only, display: swap"
    - "Preload the headline weight only; max 3 weights total per family"
    - "Roles are face + weight + size, never decoration"
    - "Line length < 80 chars; no all-caps labels; no eyebrow label above the hero"
    - "Body minimum 14px; NO 9px labels anywhere"

spacing:
  # STITCH DECISION — no spacing scale is stated in any source. Stitch: set
  # one consistent scale (8px-base grid recommended), generous Apple-like
  # whitespace, same scale on every page. Do NOT invent a second scale.

radii:
  # VERIFIED — DESIGN-PLAN.md §4.1
  card: "20px"
  control: "14px"
  battery_ring: "full-round (only full-round element)"
  # VERIFIED — DESIGN-PLAN.md §8/§12 (social/contact icons)
  squircle: "~28% (iPad dark-mode squircle, continuous curve)"

shadows:
  # VERIFIED — DESIGN-PLAN.md §4.1
  card: "one soft black shadow"
  forbidden: ["neon glow", "coloured drop-shadows"]
  # STITCH DECISION — exact blur/offset/opacity of the one soft shadow is
  # not stated; Stitch: one subtle value, same everywhere.

elevation:
  # VERIFIED — flat surfaces (DESIGN-PLAN.md §4.1: counter surface "flat, no glass blur")
  surfaces: "flat"
  glass:
    allowed_on: ["sticky header", "Dynamic Island", "filter bar", "drawers/modals", "quiz card"]
    style: "macOS-style STRONG frost — background shows through BLURRED/foggy, never sharp, never opaque"
    rules:
      - "Blur is a static style, NEVER animated"
      - "Page content stays solid midnight #050507"
      - "Small blur radius, small surfaces only, never animate blur, never stack multiple blurred layers"
      - "Solid fallback where backdrop-filter is unsupported"
      - "Glass must NOT slow the site (owner performance rule)"
    gated: "Flagship-creativity stage — gated on the owner's still-unanswered rhyme-line pick. Do NOT invent a rhyme line; leave the slot empty."

motion:
  # VERIFIED — AGENTS.md + DESIGN-PLAN.md §4.4/§4.7 + CLAUDE-MESSAGE-C.md item 14
  allowed_properties: ["transform", "opacity"]
  max_simultaneous: 2
  load_moment:
    duration: "<= 900ms"
    sequence:
      - "phone rises 12px + fades in"
      - "battery ring draws 0 to 100%"
      - "price counts up once to the real price"
    after: "STOPS. Forever. No loops."
  micro_interactions: "on user action ONLY (add-to-cart press scale .97 + toast, filter drawer spring close, card press subtle lift)"
  reduced_motion: "global kill-switch: all animation/transition off, show final state instantly"
  forbidden: ["preloader", "StarsCanvas", "ambient orbs", "grid pattern", "electric lines", "neon pulsate", "logo glow loop", "floating badges", "infinite card bob", "mousemove tilt", "Reveal on every section (max ONE reveal: catalog heading, or none)", "aurora / living gradient behind the hero (EXPLICITLY REJECTED — repaints, reintroduces killed neon identity)"]
  cinematic_scroll: "GSAP for the service page's 4 scroll-synced scenes ONLY"
  filter_animation: "matching cards fade/scale in staggered, non-matching fade out, cards glide (FLIP), result count pops; transform/opacity only; disabled under prefers-reduced-motion"
  hero_tilt: "desktop ONLY, ±6deg max, rAF-throttled, pointer:fine only; off on touch and under prefers-reduced-motion"
  magnetic_button: "main CTA only; touch fallback is press scale(.97)"

performance:
  # VERIFIED — DESIGN-PLAN.md §4.5 (F4 targets)
  lcp: "<= 2.5s"
  inp: "<= 200ms"
  cls: "<= 0.1"
  images: "next/image everywhere, sizes + AVIF/WebP, one format per shot, priority on hero image only"
  rule: "Any trick that breaks one target is deleted, however impressive."

accessibility:
  contrast: "steel #9A9AA3 on midnight #050507 is >= 4.5:1 at 14px+ (AA)"
  min_body_size: "14px"
  reduced_motion: "respected everywhere (see motion)"
  touch: "press feedback scale(.97) on touch; no hover-only interactions"
  themes: "dark + light toggle; both themes keep the same rules"

---

## Brand voice — "ملك التفاح" (King of Apples)

- **The subject is a real Apple counter in Cairo, not a neon SaaS site.**
  Real product photography carries the colour. One real iPhone, large, on a
  flat titanium disc — like a phone lying on the shop counter.
- **Apple-designer CRAFT standard** (precision, simplicity, detail, spacing,
  typography) — NOT a copy of Apple's look. Boox's own identity stays:
  motion, illusions, inspection-workshop identity, smoky-neon icons,
  Dynamic Island search.
- **One bold element only: the hero iPhone + battery ring.** Everything else
  is quiet: flat cards, one red, no glow. If the hero photo is weak, the
  whole page is weak — photography is the design.
- **The logo is the constant behind every product.** Original neon logo ONLY
  (`unification-package/boox-store-logo-neon.png`). The v2 logo is REJECTED
  (Nov 28, 2026) — never use it or its pack files.
- **Plain language, no jargon, no dead ends.** Few steps, one clear action
  per screen. Any flow over 3 steps must be simplified.
- **Live and dynamic:** replies, availability and request status reach the
  customer on screen without refresh, where it matters.

## Colour rule — the one accent (BINDING)

- **`#FF3B30` (apple) is for PRICE ONLY. NO red buttons anywhere.**
  Buttons follow the Account 1 homepage v3 approach (not red).
- **Conflict note (recorded honestly):** DESIGN-PLAN.md §4.1 also lists
  "primary CTA, battery ring, sale badge" as apple-red uses. That text is
  SUPERSEDED by the general rule of Dec 1, 2026 (AGENTS.md +
  CODEX-INTERFACES-PACKAGE.md §4 + owner order): price only. In this file,
  price-only wins.
  - Sale badge: must NOT be red — STITCH DECISION (non-red badge treatment
    inside these tokens; propose, do not invent a new colour).
  - Battery ring: must NOT be red — STITCH DECISION (ring in titanium/steel
    family; the price at its centre is the red element).
  - Active-tab underline: must NOT be red (recorded divergence on the model
    page — fix in unification).
- **WhatsApp green `#25D366` means WhatsApp only** — never decoration.
- **No other colours.** No gradients as decoration (no indigo/cyan/violet
  neon, no aurora). The old near-black `#03030a` + neon-gradient direction
  is REJECTED — never use it or its tokens (`#64748b` dim text included).

## Typography in use

- Headlines: Alexandria 800/900, display sizes only.
- Body / prices / specs / buttons: IBM Plex Sans Arabic 400/500/700.
- Prices are set in IBM Plex Sans Arabic (never a display face).
- Never all-caps labels. Never an eyebrow label above the hero.

## Zero emoji (LOCKED)

- No emoji anywhere — texts, buttons, icons, headings, favicon, empty
  states. Professional SVG icons from ONE consistent set (same stroke and
  size); custom professional SVG illustrations by the designer in Boox
  identity. Never emoji, never clip-art. Photos are real only.

## Products, models, colours

- **iPhone 18 Pro / 18 Pro Max only.** Official colours for BOTH:
  Black, Silver, Glacier, Burgundy. Storage: 256GB / 512GB / 1TB / 2TB.
  Each colour × storage is one variant; the owner toggles availability
  per variant.
- **Base iPhone 18 is "قريباً — اسأل عن الحجز" ONLY** — no colours
  invented, until Apple confirms them.
- Every iPhone model has ONE model page with ALL its official colours;
  the customer picks the colour on the model page. Colours use REAL
  photos per colour — never CSS recolouring.
- Categories are OPEN: the admin can list any product type (laptops,
  iPads, Apple displays, AirPods, cases, …). Photos and descriptions are
  editable from the admin dashboard.
- Each model page has a «جرابات الهاتف» (phone cases) tab opening the
  cases page for that model; cases are linked to their model in admin.

## Availability — faded photo, no words

- An unavailable product/variant shows NOTHING written on it — only its
  photo is faded/dimmed versus the other photos. Tapping it opens the
  «نبّهني لما يتوفر» waitlist flow. Never write «غير متاح» on the product,
  never grey it with a slash, never add a WhatsApp CTA on it.

## Pricing (BINDING — prices are the owner's alone)

- **NEW devices with a fixed price SHOW the price upfront** — in apple
  red, format `XX,XXX ج.م`.
- **USED («كسر زيرو») shows NO price at all** — only «اطلب عرض سعر».
  The customer fills in product + name + phone first; the admin replies
  with price + details from the dashboard; the reply appears live on the
  customer's screen.
- Trade-in = evaluation after physical inspection. Maintenance = service
  chosen first, then cost shown. Installments = full details (gated on
  real installment terms from the owner — placeholder driven by
  admin-entered terms until then).
- **Never invent a price. Never copy a price from the web.** Real prices
  come from the owner only.
- **Condition grades: ONLY «جديد» + «كسر زيرو».** The 4-grade section
  Claude showed was REJECTED by the owner (Nov 29, 2026) and REMOVED.
  «مستعمل» → «كسر زيرو» everywhere. «كسر زيرو» definition («مستعمل
  بحالة قريبة من الجديد») still needs the owner's approval — leave the
  wording slot, do not finalise it.
- **Tax (Egyptian system):** each product carries tax status per the
  admin's choice (has tax? value displayed? tax-exempt?). The admin
  enters the value; the site only displays what the admin sets. Never
  invent tax rates or rules.

## Payments — manual transfer only

- Vodafone Cash + InstaPay to 01113614021. The customer enters the
  transaction reference + uploads a screenshot proof.
- Order status is «بانتظار تأكيد الدفع من المتجر» — NEVER «paid» before
  the owner confirms.
- A rejected transfer has its own board: «تعذّر تأكيد التحويل», reason
  box, WhatsApp follow-up button.

## Components

### Top bar + Dynamic Island search
- Black pill in the top bar. Expands on hover/tap (smooth spring) into a
  full search bar with live suggestions, then collapses. Floats on mobile.
  When idle it shows a live activity (e.g. devices arrived today).
- Language switcher is a letter icon: «ع» for Arabic, «E» for English.
  Theme toggle (dark/light) beside it.

### Search filter (best possible form)
- Horizontal scrollable chips (model, condition, storage, price). Active
  filters become removable pills. Price slider with live result count.
  Mobile: bottom-sheet panel with Apply / Clear all. Sort is a segmented
  control. Light FLIP animation (see motion).

### Product card
- Real photo, price first. One action name through the whole flow.
- Unavailable = faded photo only (see availability). No badge, no text.

### Model page (iPhone 18 Pro Max — the verified reference)
- Colour picker with real photos per colour; 3D coverflow of photos
  (no WebGL); cases tab; share button (3 squircle buttons, same shape
  and size, smoky brand glow); comments shown ONLY after admin review,
  starting EMPTY; tax line per admin value; single request form with
  `BX-####` order number + tracking card.
- Device Passport (used devices only): demo data, badged «بيانات
  تجريبية», verified reviews, compare 2–3 devices, smart matching,
  real stock.
- «لاقي جهازك» quiz: 3 questions → 2–3 recommended models, sendable as
  an inquiry, with the live admin-reply loop.

### Social / contact icons
- Smoky neon (soft diffused brand-coloured glow) + iPad dark-mode
  squircle: dark squircle, same shape/size for ALL icons, ~28% radius,
  surface `#121216` with a subtle top gradient, thin light top edge,
  deep bottom shadow; brand-coloured or pure-white glyph by legibility.
  Hover lifts slightly and brightens the edge; press `scale(.96)`.
  Same size/grid everywhere — contact section, footer, payment page,
  floating WhatsApp button. No plain circles, no sharp squares, no neon.
  Respects `prefers-reduced-motion` (no lift/glow when enabled).

### Share button
- On EVERY product page. Opens share options (WhatsApp, Facebook, copy
  link), same icon identity as the social icons.

### Comments
- Customers comment; per comment the customer chooses anonymous or real
  identity (like Facebook). Comments show ONLY after admin review. The
  admin dashboard knows the real identity of every commenter even when
  anonymous; admin can delete any comment and move its position up/down.

### Service page «طلباتك»
- 4 cinematic GSAP scroll-synced scenes (maintenance teardown,
  activation lock, trade-in, delivery). Form wires to WhatsApp + owner
  dashboard (live-reply loop).
- **Activation Lock wording — finished and verified live:** title
  «إزالة قفل التنشيط» + ONE formal line «خدمة رسمية من بوكس ستور.»
  ONLY (EN: «Activation Lock Removal» + «An official service from Boox
  Store.»). The 3 process steps AND the «1 قفل / 2 مستندات / 3 طلب /
  4 قرار» timeline are DELETED. Never spell out the method anywhere;
  the service IS the official route (box + proof of ownership → formal
  Activation Lock removal request to Apple).

### Admin — SEPARATE site (NOT a store screen)
- The admin dashboard is a SEPARATE password-protected site, NOT part
  of this store. Do not add admin routes/pages inside the store app, and
  do not add any admin link anywhere in the store UI (navbar, footer,
  anywhere). The admin controls the visibility of EVERYTHING per product
  (price, discount, offer, any field) and runs the business modules
  (installments detail, P&L, inventory, purchases, sales) + the AI
  support inbox. All business data in previews is demo, badged
  «بيانات تجريبية».
- Security note (binding for implementation, not for Stitch screens): a
  4-digit admin password has only 10,000 possibilities — implementation
  MUST add an attempt limit + temporary lock + an audit log of who viewed
  passwords.

## Interface copy

- Buttons name their result: «اسأل على واتساب» (not «تواصل»),
  «أضف إلى السلة», «احجز صيانة على واتساب», «طبّق الفلاتر».
- Errors say what happened + the fix («تعذّر تحميل المنتجات — تحقّق من
  الاتصال وحاول مجددًا») — never the raw error, never «غيّر الكود».
- Empty state is an invitation («لا توجد أجهزة بهذه المواصفات — جرّب
  إزالة فلتر البطارية أو السعر» + button «امسح كل الفلاتر»).
- One action name through the whole flow: WhatsApp inquiry stays
  «اسأل على واتساب» everywhere.

## Page patterns

- **Homepage:** hero — one real iPhone, large, on a flat titanium disc,
  spec strip underneath (battery ring, storage, warranty); category
  chips; catalog grid (4 cols desktop / 2 cols mobile, price first);
  repair as a service counter; contact. Mobile: bottom nav
  (الرئيسية | بحث | سلة | تواصل), «تصفية الأجهزة» above the bottom nav,
  never under it.
- **Model page:** as specified above (colour picker, coverflow, cases
  tab, share, comments, request form + tracking).
- **Payment:** Main / Status / Mobile / Admin boards; EN + light
  versions of all screens; rejected-transfer board.
- **Service requests («طلباتك»):** the 4 cinematic scenes + request form.
- **Cases («جرابات الهاتف»):** one page per model, case types are
  placeholders until real types + photos are sent.

## Do's and don'ts

DO:
- One real photo carrying the page; flat midnight surfaces; one red
  (price only); one SVG icon set; one load moment, then stillness.
- Verify every screen in AR + EN, dark + light, desktop + 390px mobile.
- Keep every price, term, hour, address and warranty value as an
  owner-filled placeholder — never invent one.

DON'T:
- No emoji. No red buttons. No legal disclaimer in the UI. Never claim
  the shop is Apple-authorized. No admin link anywhere in the store UI.
- No neon glow, no aurora, no preloader, no stars, no infinite motion.
- No fake data: no invented prices, no fake ratings or reviews
  (the old fake 4.8/124 ratings are removed, not restyled).
- No «لوحة التحكم (انتقلت)» board — it is deleted in unification.
- No admin routes/pages inside the store app.
- No prices copied from the web. No tax rates invented.

## NOT in this file (parked — review after the design finishes)

- The 5 parked visual ideas (X-Ray inspection mode, scroll assembly
  animation, VS comparison slider, «تم الفحص ✓» inspection stamp, live
  color glow) are PARKED by the owner (Nov 27, 2026). Do not build them
  into these screens; they are reviewed AFTER the design finishes.

## Open slots — owner fills these, never Stitch, never Codex

- Rhyme-line pick (3 options offered, unanswered — leave the slot).
- Real prices (new devices), real installment terms (banks, durations,
  down payment, fees), «كسر زيرو» definition/wording, shop hours,
  address confirmation, warranty terms, social links
  (Facebook/TikTok/Instagram URLs), expense categories, final inventory
  model list, invoice/receipt printing, availability-notification
  channel, how to re-contact a guest who closes the page.

## References — Claude-made inputs for Stitch (inventory, Dec 8, 2026)

Local files (verified on disk — see the inventory in the build report):
- `unification-package/acct2-model-page.html` (410 KB) — finished model
  page; upload/screenshot as image-to-UI reference + read its HTML as
  the structure reference.
- `unification-package/acct3-payment-service.html` (3.6 MB) — payment
  snapshot (pre-motion-upgrade); structure reference for the 4 payment
  boards; the 4 GSAP scenes live only in the artifact, not this file.
- `unification-package/acct3-project.zip` (679 KB) — payment project
  (Main/Status/Mobile/Admin/Services/ServicesMobile + neon logo asset).
- `unification-package/boox-store-logo-neon.png` (392 KB) — the ONE logo;
  upload as the brand mark on every screen.
- `unification-package/UNIFICATION-BRIEF.md`, `acct2-CLAUDE-BRIEF.md`,
  `acct2-DESIGN-PLAN.md` — the unification briefs behind the pages.
- `boox-logo-white-on-dark-preview.jpg` — logo preview asset.

URL-only artifacts (no local copy — open the artifact in Stitch's
reference slot or screenshot it first):
- Homepage design «Boox Store — ورقة المراجع + معاينة v3» (15 boards):
  https://claude.ai/artifact/4u9oiah4ws7xnFH6qPHVxn
- Admin + accounts «Boox Store | الحسابات والأدمن»:
  https://claude.ai/artifact/HqWEexMyjk2xr5mutQAH8R
  (finished per Claude; sections behind login screens were NEVER
  independently verified — verify in Stitch before treating as final).
- Payment page artifact: https://claude.ai/artifact/Cy73MCA86PQmu1VVbiqogS
  (same pages as the local 3.6 MB snapshot, plus the 4 GSAP scenes).

King Phone files (`~/workspace/king-phone-ui-redesign/`: `prototype.html`,
`screenshots/`) are a SEPARATE product — NOT Boox Store inputs. Do not
mix their tokens or screens into this file.
