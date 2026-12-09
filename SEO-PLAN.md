# SEO PLAN — Boox Store (booxstore.dev)

Prepared 2026-11-30 15:35 EET. Implementation is CODE work: it rides with the
implementation phase, AFTER the frontend verdict (frontend approval gate).
Nothing in this file changes the design or the live site by itself.

## Facts checked 2026-11-30
- Google indexes ZERO pages of boox-store.vercel.app (`site:` search = no results).
- `public/robots.txt` exists (Allow all; Disallow /admin, /api) but its Sitemap
  line points to `https://boox-store.vercel.app/sitemap.xml` which returns **404**
  — no `src/app/sitemap.*` and no `public/sitemap.xml` exist in the repo.
- Homepage metadata (`src/app/layout.tsx:25`): title `Boox Store | ملك التفاح 🍎`
  (emoji — violates the zero-emoji rule), description
  `من بوكس تشتري تفاح وانت بالك مرتاح - أجهزة Apple الأصلية بضمان في مصر`,
  keywords English-heavy, no Arabic model keywords.
- Search Console: Domain property `booxstore.dev` created + VERIFIED 15:34 EET
  (account ym924190@gmail.com, DNS TXT method). The TXT record must STAY in
  Name.com DNS — removing it can lose verification.
- DNS: A record @ → 216.198.79.1 set 15:23 EET; propagation check cron 17:30 EET.

## 1. Sitemap (fix the 404) — `src/app/sitemap.ts` (dynamic, Next.js)
- Static routes: `/`, `/products`, `/compare`, `/services`, `/support`
  (exclude `/admin/*`, `/auth/*`, `/api/*`, `/share/invoice`).
- Dynamic: every VISIBLE product from Neon (`/products/[id]`) — only products
  the owner marked visible; never include hidden/unavailable variants as
  separate URLs.
- BUILD RULE (repo AGENTS.md): the build runs with NO env vars and must pass
  without them — so `sitemap.ts` must be `force-dynamic` (per-request, never
  prerendered at build) and create the DB client lazily, like the rest of the
  app. Never query the DB during static generation.
- After the domain is live, the Sitemap line in robots must read
  `https://booxstore.dev/sitemap.xml` (not the vercel.app URL).
- Keep `public/robots.txt` (or move to `src/app/robots.ts`) with the same
  Disallow rules.

## 2. Metadata per page — Arabic-first, zero emoji
Rule: title = Arabic brand + page keyword; description = one honest Arabic
sentence; never invent a price, rating, or promise.

- `/` (homepage): title `بوكس ستور | آيفون وصيانة في منشأة القناطر`
  — description: `بوكس ستور — آيفون جديد وكسر زيرو، وصيانة آيفون في منشأة القناطر، الجيزة.`
- `/products`: `آيفون للبيع | بوكس ستور` — `تصفح آيفون جديد وكسر زيرو في بوكس ستور.`
- `/products/[id]` (dynamic): `{model} {condition} | بوكس ستور`
  — new: include the real price ONLY if the owner entered one;
  used (كسر زيرو): `اطلب عرض سعر` — never a made-up price.
- `/services`: `صيانة آيفون في منشأة القناطر | بوكس ستور`
  — `صيانة آيفون، فك قفل التنشيط، استبدال جهازك القديم — بوكس ستور، منشأة القناطر.`
- `/compare`: `قارن بين موديلات آيفون | بوكس ستور`
- `/support`: `خدمة العملاء | بوكس ستور`
- `metadataBase`: `https://booxstore.dev`; canonical URL on every page;
  `hreflang` ar + en (site is AR + EN); Open Graph titles without emoji.

## 3. Structured data (JSON-LD)
- `LocalBusiness` (homepage): name `Boox Store` / `بوكس ستور`,
  address `كورنيش النيل، المناشي البلد، منشأة القناطر، الجيزة 12964`,
  geo + opening hours (owner to confirm hours), `sameAs` = social links from
  admin settings (never hardcoded). Public phone: owner to confirm which number
  is public (shop WhatsApp 201113614021 vs registrant +20 1062028428).
- `Product` per product page: only with the owner's real price when set
  (new devices); used devices = offer without price + `اطلب عرض سعر`.
- No fake `aggregateRating` — never invent ratings.

## 4. After deploy (Search Console, ym924190 account)
1. Submit `https://booxstore.dev/sitemap.xml` in Search Console → Sitemaps.
2. Request indexing for `/`, `/products`, `/services` and the top model pages.
3. Watch Coverage/Performance; check back ~1 day after submit (new property).

## 5. Google Business Profile — ALREADY EXISTS + VERIFIED (confirmed 15:45 EET)
- Profile under ym924190@gmail.com: `Boox Store`, category `متجر هواتف جوالة`,
  managed + blue verification badge, 353 customer interactions.
- Address: `عند موقف معرض المراتب، كورنيش النيل، الجلاتمة، منشأة القناطر،
  الجيزة 12964`. Public phone (confirmed): `01113614021`. Hours: 24/7.
  Opening date shown: 1 March 2020.
- REMAINING: the Website field still points to the OLD domain
  `https://boox-store.vercel.app/#location` — switch it to
  `https://booxstore.dev` once the domain is confirmed live (check 17:30 EET)
  and the owner says yes.
- LocalBusiness JSON-LD can reuse these exact values (address, phone,
  opening date 2020-03-01).

## 7. Keyword strategy (added 2026-11-30 16:36 EET — user goal: anyone searching
`بوكس ستور`, `استور`, or phones in Egypt sees the site)

Checked live on Google 16:36 EET — who actually ranks today:
- `هواتف في مصر`: page 1 = news sites (El Watan, Banker) + the giants
  (Amazon, Jumia, Raya, B-Tech, Carrefour). No small shop anywhere near it.
- `استور` alone: noise — other brands/stores (Storage TE, Yazan Store,
  Noon/Kanteen Store, an `استور` surveying-instrument brand, Ustores).
  The bare word is ambiguous; intent is unclear.

Tiers (honest):
- **Tier 1 — winnable now:** `بوكس ستور` / `Boox Store` (unique brand);
  local: `محل موبايلات منشأة القناطر`، `صيانة ايفون منشأة القناطر`،
  `ايفون منشأة القناطر` (Business Profile + local pages); model pages
  (`ايفون 18 برو ماكس`، `17 برو ماكس` …) once built.
- **Tier 2 — months of content + real prices:** `ايفون 18 برو ماكس سعر مصر`،
  `ايفون كسر زيرو`، `اسعار الايفون في مصر`.
- **Tier 3 — NOT winnable organically:** `استور` alone and `هواتف في مصر`.
  The only fast path to page 1 for these is **Google Ads (paid search)** —
  needs a budget decision from the owner; no campaign started or priced.
  SEO alone will not put a small shop above Amazon/Jumia/news sites for
  these terms, and promising that would be dishonest.

## 8. What NOT to do
- No keyword stuffing, no doorway pages, no copied prices from other stores.
- No fake reviews/ratings anywhere. No prices except the owner's own.
- Do not delete the Search Console TXT record from Name.com DNS.

## Realistic expectations (told to the user 15:27 EET)
- `بوكس ستور`: unique brand — ranks once indexed.
- iPhone model searches: possible with one real Arabic page per model,
  over weeks; generic `ايفون` against Noon/Amazon is very hard.
- Repair: local intent + Business Profile is the fastest win.
