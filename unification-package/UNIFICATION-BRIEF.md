# Unification brief — send to Claude account 1 (main)

Prepared 2026-11-29 ~12:47 EET. User order (12:41 EET): «جمع الشغل الي خلص من الحسابين وابعته للحساب الاساسي عشان يظبته بنفس التنسيق الخاص بيه ويتجمعو».
Send at 15:12 EET Nov 29 (usage returns 3:10 PM) via cron `claude-continue-acct1-1512` (replaces the iCloud-wording send — the wording is already applied inside the account-3 service page in this package).

## Files in ~/workspace/boox-store-work/unification-package/
- `acct2-model-page.html` (410 KB) — account 2's finished model page (iPhone 18 Pro Max), original neon logo, dual pricing, zero emoji.
- `acct3-project.zip` (679 KB) — account 3's finished work: payment page (Main/Status/Mobile/Admin) + service page «طلباتك» (Services/ServicesMobile), original neon logo.
- `acct2-DESIGN-PLAN.md` (66 KB) — updated plan incl. §12 icon-set spec + §13 dual pricing.
- `acct2-CLAUDE-BRIEF.md` (10 KB) — updated brief (zero emoji, dual pricing).
- `boox-store-logo-neon.png` (401 KB) — the ORIGINAL neon logo (approved, only logo).

## Message to send to Claude (Sonnet, Effort High, all 5 files attached)

دي مرحلة التجميع الأخيرة (Unification). معاك شغل حسابين خلصوا، وعايزك تجمّع كل الصفحات في تصميم واحد متماسك بنفس تنسيقك وهويتك في الشات ده.

الملفات المرفقة:
1. صفحة الموديل كاملة (iPhone 18 Pro Max) من حساب تاني — فيها اختيار اللون والـ coverflow والتعليقات والجرابات والضريبة والتسعير المزدوج.
2. أرشيف صفحة الدفع وصفحة «طلباتك» (صيانة واستبدال) من حساب تالت — الدفع تحويل مباشر (فودافون كاش + إنستاباي)، و«طلباتك» فيها KING PHONE وصياغة iCloud المعتمدة والـ 6 مراحل والتجارة والتوصيل.
3. خطة التصميم المحدّثة والملخص، واللوجو النيون الأصلي المعتمد.

المطلوب:
- ادمج صفحة الموديل وصفحة الدفع وصفحة «طلباتك» في نفس أرتيفاكت المتجر هنا، بنفس تنسيقك وهويتك (الشبكة المتدرجة، تفاصيل ورشة الفحص، العناوين بأوزان مختلطة)، وخلّي كل الصفحات بنفس الهوية والألوان والخطوط والأيقونات والحركة.
- طبّق نفس نظام الثيمات (داكن/فاتح) واللغات (عربي/إنجليزي RTL/LTR بمبدل «ع»/«E») على كل الصفحات، بما فيها الدفع والخدمات.
- احذف بطاقة «لوحة التحكم (انتقلت)» من المتجر.
- صحّح لون الـ midnight عندك إلى #050507 (المقفول)، واللوجو إلى النيون الأصلي المرفق في كل مكان (مش اللوجو القديم)، والتسعير المزدوج (جديد بسعر ظاهر، مستعمل «اطلب عرض سعر» بدون أي سعر ظاهر)، والأحمر للسعر وزر الـ CTA بس (شريط التبويب النشط في صفحة الموديل لا يكون أحمر).
- أيقونات التواصل squircle داكنة بتوهج smoky بلون العلامة، نفس الشكل والحجم في كل مكان.
- صفر إيموجي في كل مكان، أيقونات ورسوم SVG احترافية بس، لا تحفظ قانوني في الواجهة، لا رابط أدمن في المتجر.
- ما تغيّرش صياغة iCloud المعتمدة حرفيًا في صفحة الخدمات، ولا محتوى الصفحات، والأسعار تفضل XX,XXX كـ placeholder لحد ما المالك يبعت الحقيقية.
- بعد الدمج راجع كل اللوحات وقولّي إيه اللي اتوحّد وإيه اللي لسه مختلف أو ناقص.

## Notes for the run (not for Claude)
- Account 1 chat: https://claude.ai/chat/1b6a3a7f-fff4-43d3-b4bc-0b3d832be484 — cloud browser, Environment 1, default profile.
- Homepage reply (msg 54) is COMPLETE; do not resend the homepage task. If a reply is still pending/paused instead, press Continue ONCE (Sonnet/High) and STOP.
- Known gaps carried over as-is (do NOT fix in this message — later stages): account 3's service page is static cards not scroll-synced animation, English partial, XXX prices, form not wired, no photo upload in trade-in stage 3; account 3 payment page has no EN/light yet beyond this unification's theme/language pass.
- If Claude pauses mid-reply, report the new resume time and STOP (do not resend). If usage has NOT returned yet, report the exact resume time shown and stop.
- Update the watermark file ~/workspace/goals/boox-store-website-analysis/hidden_files/claude-usage-state.md with the new state. If Claude pauses again, create the next run for the stated resume time + 2 minutes and tell the user.
- NOTE: the hourly follow-up job (claude-followup-hourly) may fire at the same time — if another run already sent a message or pressed Continue in this window, do not send/press again.
- CORRECTION 2026-12-01 16:41 EET (user order — GENERAL UNIFICATION RULE, recorded after the msg 55 send): NO red buttons anywhere. The sent message above says red is "for price and CTA button only" — the CTA-button part is SUPERSEDED: red stays for PRICE only; every button follows the Account 1 homepage (v3) button approach exactly (same form, states, typography) in non-red colors from the same identity, with the highest professionalism. Send this correction to Account 1 as soon as the current unification reply completes (do NOT interrupt the in-flight reply to send it).
