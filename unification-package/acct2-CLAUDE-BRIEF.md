# Boox Store — Brief for Claude (world-class redesign)

**Owner:** Yehia Helal (Cairo, Egypt). **Site:** https://boox-store.vercel.app/ — "Boox Store | ملك التفاح".
**Repo:** YehiaHelal-pix/boox-store (public, main). **Stack:** Next.js 15, React 19, TypeScript, Tailwind v4, Supabase, Zustand, framer-motion 11.
**Business:** iPhone / accessories / repair shop, Arabic RTL, customers in Egypt, contact via WhatsApp **201113614021**, Maps https://maps.app.goo.gl/ryLFkd2CCWUFcsxV6.

## Locked decisions (do not re-litigate)
- **Fonts:** Alexandria 800/900 headlines + IBM Plex Sans Arabic 400/500/700 body (Google Fonts, arabic subset, display:swap).
- **Identity:** Boox logo is the constant behind every product; preserve it. Tokens (v2 light direction): white/titanium #F5F5F7 background, black/dark text, apple red #FF3B30 only for price + primary CTA, WhatsApp green #25D366 for WhatsApp only.
- **Model & color system:** every iPhone model on one model page with ALL its official colors; customer picks color on the model page; owner toggles availability per variant (model + color + storage); unavailable colors stay visible, greyed with slash, "غير متاح حالياً" + "اسأل عن توفره" WhatsApp CTA — never hidden. Models X → 18 Pro Max; iPhone 18 Pro / 18 Pro Max colors: Black, Silver, Glacier, Burgundy; storage 256GB/512GB/1TB/2TB; base iPhone 18 "قريباً — اسأل عن الحجز" only, no invented colors. **No web prices copied — prices come from the owner only; no invented prices, no fake ratings.**
- **Motion:** exactly ONE orchestrated load moment ≤900ms, transform/opacity only, `prefers-reduced-motion` respected. No preloader, no animated stars, no neon.
- **Payment:** checkout offers Vodafone Cash + InstaPay, both to **01113614021**. Manual transfer flow: show exact total + number with copy buttons, customer enters transaction reference + uploads screenshot proof, order becomes "بانتظار تأكيد الدفع من المتجر" — never "paid" before owner confirms. (No direct Vodafone Cash/InstaPay merchant API exists; automatic confirmation later via Paymob wallet / Flash — owner decision, not now.)
- **Owner dashboard (owner-only, behind admin login):** visitors today/week/month, visitor places (aggregate country/city only, no personal tracking), product CRUD per variant, orders & payments with confirm/reject, store settings (name, WhatsApp, address, hours, repair prices). It REPLACES the old admin settings tab (dashboard/page.tsx 'settings' tab via /api/settings) — delete the old one when the new dashboard ships. Remove the public "لوحة الإدارة" navbar link.
- **Contact icons:** iPad dark-mode squircle style, same size/shape everywhere.
- **Workflow (owner's rule):** preview first — build an interactive preview, owner reviews and gives edits, only then implement on real code, on a branch, one change at a time with verification. No merge/deploy without his explicit approval.

## Known critical problems in the live site (verified 2026-11-24, browser analysis)
Zero prices anywhere (all "السعر عند الطلب"); cart totals 0 EGP with a working checkout button; cart drawer invisible (content in DOM, close X covered, Esc doesn't close); hero broken on desktop (60–70% black void, clipped title/buttons, overlapping benefit cards); product page horizontal overflow + broken gallery + overlapping color/spec buttons; literal "null" on HK23 watch card; "(no active)" leaked in slug + WhatsApp message; services cards are empty full-width strips; "تصفية الأجهزة" and floating "اسأل بوكس" buttons not clickable; catalog flashes "0 جهاز" then 20; fake 4.8/124 ratings on all products; no offers section; no address/phone/hours written; iPhone 11 listed 4× as separate cards; mobile bottom nav shows on desktop; duplicate footers; admin login error leaks table name `admin_users`; `.env.vercel.local` committed in repo (check git history, rotate any real secrets — never open it in chat); logo file `/assets/boox-logo-outline.png` referenced 7× but does NOT exist (only `public/assets/boox-logo.jpg`); `/sw.js` registered but missing; `next.config.ts` serverActions allowedOrigins `['*']`.

## History with Muse (yoyo) previews — read before redesigning
- **Preview v1 (dark titanium):** owner said "سيئة جداً" (very bad), asked to start over.
- **Preview v2 (Apple.com light style):** rebuilt from scratch, delivered 2026-11-24 ~15:12 EET, awaiting owner's verdict. Known flaw in v2: catalog cards still show extra details (availability badge, colors/storage line, color dots) — requested card is image + name + price only, color/storage selection belongs on the product page.
- Full plan: `DESIGN-PLAN.md` (tokens, motion §4.7, model/color §6, payment §7, icons §8, owner dashboard §9). Page audit: `INCOMPLETE-PAGES.md`.

## Owner inputs still needed (ask him, don't invent)
Logo file (or confirm boox-logo.jpg is the logo); address + hours; repair price list + durations + warranty; per-variant prices; real reviews or start from zero; per-model specs/descriptions + real photos for iPad/MacBook/AirPods/accessories; social links (Facebook/TikTok/Instagram URLs); confirm shop is NOT Apple-authorized before any such claim.

---
## تحديث 2026-11-27 — قرارات جديدة (تلغي أي تعارض أعلاه)
- **الأسعار (محدّثة، انظر قاعدة الأسعار الجديدة في آخر الملف — تلغي «لا أسعار مقدماً» للأجهزة الجديدة):** ~~لا أسعار ولا تفاصيل مقدماً أبداً.~~ العميل يملا (المنتج + الاسم + الموبايل) والأدمن يرد بالسعر والتفاصيل. أي «سعر» في البوردات القديمة (هيرو، كروت، عدّاد سعر، حلقة بطارية بسعر) = ملغي.
- **الثيم:** داكن (midnight #050507) + فاتح (titanium #F5F5F7)، عربي + إنجليزي RTL/LTR. الأحمر #FF3B30 للـ CTA فقط (الأسعار مش بتظهر).
- **الأدمن:** موقع منفصل بكلمة مرور، ومفيش أي رابط له في واجهة المتجر. لوحة الأدمن بتستقبل الطلبات وترد عليها.
- **مفيش إخلاء مسؤولية قانوني في الواجهة.**
- **المنتج غير المتاح:** صورته باهتة فقط — مفيش أي كتابة ولا شطبة ولا شارة. الضغط عليه يفتح «نبّهني لما يتوفر» (اسم + موبايل). (يلغي «غير متاح حالياً» + الشطبة في §6.)
- **أيقونات المشاركة:** squircle داكن + توهج نيون دخاني بلون العلامة (استثناء مقصود من «لا نيون»، للأيقونات فقط، توهج ثابت بدون حركة).
- **الدفع (Vodafone Cash / InstaPay):** مؤجل — السعر بيتحدد بعد رد الأدمن.

## تحديث (قرار المالك): التعليقات بمراجعة الأدمن + الشعار
- التعليق الجديد يبقى «بانتظار مراجعة المتجر» ولا يظهر للجمهور لحد موافقة الأدمن. الأدمن يوافق / يرفض / يحذف من لوحته. صاحب التعليق يشوف تعليقه فقط بشارة «بانتظار مراجعة المتجر».
- **الشعار الحقيقي:** `boox-logo.jpg` (تفاحة + مفك + سماعة طبيب، "Boox Store" بالأسود على أبيض) هو الشعار المعتمد. يُستخدم بقناع (mask) بلون النص → يتحول أبيض في الداكن وأسود في الفاتح. حل X-1: يتم رفع الملف الحقيقي ونقل الـ 7 مراجع + manifest له.


- **الشعار الرسمي الجديد (يلغي كل ما قبله):** نسخة النيون المتدرج المحسّنة عن لوجو الموقع القديم (تفاحة خط واحد بدون قضمة + ورقة + مفك + الاسم داخلها، تدرج سماوي←بنفسجي←وردي). التفاصيل والكود في `DESIGN-PLAN.md §11` والملفات في `boox-logo-pack.zip`. مستخدم في صفحة الموديل (هيدر أفقي متدرج، علامة مائية، favicon).

## قاعدة مقفولة: صفر إيموجي
- لا إيموجي في أي مكان بالموقع: نصوص، أزرار، أيقونات، عناوين، رسائل، favicon. ولا رموز نصية بتشتغل كأيقونة (◐ ‹ › ×).
- كل الأيقونات من مجموعة SVG واحدة: شبكة 24، خط 1.75، أطراف وزوايا دائرية، `currentColor`. الرسوم التوضيحية SVG بأسلوب Boox (خط متدرج `--g0..--g3`، بدون تعبئة ملوّنة). الصور حقيقية فقط. ممنوع clip-art.

## قاعدة الأسعار (محدّثة 2026-11-27 — هي المعتمدة)
- **جهاز جديد بسعر ثابت:** السعر يظهر على صفحة الموديل مباشرة (أحمر `#FF3B30`، Alexandria 900). حتى يرسل المالك الأسعار الحقيقية يُعرض سعر مؤقت `XX,XXX ج.م`. لا اختراع أسعار ولا نسخ من الويب. الزر: «اطلب الآن» (نموذج الاسم + الهاتف، والمتجر يرد ويؤكد على شاشة العميل).
- **جهاز مستعمل:** السعر لا يظهر أبداً. الزر «اطلب عرض سعر» يفتح نموذج الطلب (الاسم + الهاتف)، والأدمن يرد بالسعر من لوحته، والرد يظهر لحظياً على شاشة العميل (دورة الرد الحي).
- **حالة المنتج صفة يحددها الأدمن لكل منتج:** جديد / مستعمل / الاثنين (يظهر للعميل اختيار «جديد | مستعمل»).
- المنتج غير المتاح يبقى «نبّهني لما يتوفر». الإكسسوارات/الجرابات: حالياً «اطلب عرض سعر» (قرار المالك مطلوب).
