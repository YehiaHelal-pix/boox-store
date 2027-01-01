# فصل أدمن Boox Store — دليل النشر (2027-01-01)

قرار المالك: «لا انا اريده منفصل». الأدمن موقع مستقل، لا صفحة داخل المتجر.

## التشخيص المؤكد (Vercel، قرائي)
- مشروع `boox-store-admin`: Root Directory = `admin`، والمجلد لم يكن موجوداً
  في المستودع، فكل نشرة تفشل قبل البناء:
  «The provided Root Directory "admin" does not exist».
- Production Branch = `main`، لا نشرة إنتاج ناجحة أبداً،
  `boox-store-admin.vercel.app` بلا نشرة.
- متغيراته 7 كلها Preview فقط ولا Production: `DATABASE_URL`،
  `NEXT_PUBLIC_NEON_AUTH_URL`، `NEON_AUTH_COOKIE_SECRET`،
  `NEXT_PUBLIC_SITE_URL`، `NEON_AUTH_BASE_URL`، `BOOX_OWNER_EMAIL`،
  `AUTH_BOOTSTRAP_ENABLED`. الكود الحالي لا يقرأ الأربعة
  `NEXT_PUBLIC_*`/`BOOX_OWNER_EMAIL`/`AUTH_BOOTSTRAP_ENABLED` أصلاً.

## ما بُني في الكود
1. **`admin/` تطبيق Next منفصل فعلياً** في نفس المستودع (root المشروع كما هو
   مضبوط في Vercel): صفحاته ومساراته ملفات إعادة تصدير فقط (15 صفحة أدمن/دخول
   + 36 مسار API تحتاجها واجهة الأدمن فقط) تعيد استخدام التنفيذ الواحد في `../src` — لا نسخة ثانية من
   المتجر ولا تكرار كود. له `package.json`/`next.config.ts`/`tsconfig.json`
   (alias `@/*` إلى `../src/*`) وproxy بوابة جلسة و`/` يحوّل `/admin`.
   البناء المعزول (نسخة بلا node_modules جذري، `npm ci` داخل admin ثم `next build --webpack` المضبوط في admin/vercel.json) نجح؛ Turbopack لا يحل حزم ../src فلا يُستخدم.
2. **بوابة إغلاق المتجر** (`src/lib/app-role.ts` + `src/proxy.ts`): المتجر
   كما هو اليوم حتى `ADMIN_SEPARATED=true` (بعد إثبات الأدمن المنفصل)،
   عندها `/admin/*` يحوّل إلى `ADMIN_ORIGIN` و`/api/admin/*` يرد 404.
3. تسجيل حساب المالك مقيد بـ `ALLOW_ADMIN_REGISTRATION=true`، وبعد الفصل
   بمشروع الأدمن فقط (`APP_ROLE=admin`).
4. لا رابط أدمن في واجهة المتجر (روابط `/admin` داخل صفحات الأدمن فقط).

## متغيرات Production المطلوبة في boox-store-admin (أسماء فقط)
- `APP_ROLE=admin` و`ADMIN_SEPARATED=true`
- `BOOX_OWNER_EMAIL` + `ADMIN_BOOTSTRAP_CODE` (رمز سري يضبطه المالك؛ التسجيل الأول fail-closed: بريد مطابق + الرمز + غياب أي أدمن نشط)
- `DATABASE_URL` (نفس Neon boox-store-v2)
- `NEON_AUTH_BASE_URL`، `NEON_AUTH_COOKIE_SECRET`
- `BLOB_V2_READ_WRITE_TOKEN` (و`BLOB_READ_WRITE_TOKEN` إن بقيت إيصالات قديمة)
- `SESSION_COOKIE_SECRET` (32+ حرفاً؛ ناقص في المتجر أيضاً — يُضبط في المشروعين)
- `ADMIN_ORIGIN` (أصل الأدمن نفسه، مثل https://boox-store-admin.vercel.app)
- `ALLOW_ADMIN_REGISTRATION` غائب افتراضياً (يُفتح دقائق فقط لإنشاء المالك)

## خطوات النشر بالترتيب (كل خطوة بموافقة المالك)
1. رفع هذا الالتزام على فرع `feat/premium-storefront-maintenance`.
2. في Vercel `boox-store-admin`: إبقاء Root Directory = `admin`، وضبط
   Production Branch على الفرع أعلاه (أو دمج main بموافقة منفصلة)،
   وإضافة متغيرات Production أعلاه بنفس قيم المتجر دون كشفها.
3. نشر الأدمن والتحقق: `/` يحوّل `/admin`، `/admin/login` يفتح،
   لا صفحات متجر.
4. هوية المالك (شخصية، مرة واحدة): `admin_users` فارغة. في مشروع الأدمن
   فقط `ALLOW_ADMIN_REGISTRATION=true` + نشر، المالك يسجل بنفسه في
   `/auth/register` على نطاق الأدمن ببريده وكلمة سر يختارها (لا في الشات
   أبداً)، ثم حذف المتغير وإعادة النشر فوراً. ينشئ shops +
   smart_invoice_data + مستخدم Neon Auth + admin_users. تحقق:
   shops=1 وadmin_users=1 — أي زيادة حادث يُفحص. بديل يدوي في ذيل
   `neon/0007_production_reconciliation.sql`.
5. دخول المالك على المنفصل + غير مالك مرفوض.
6. في المتجر Production: `ADMIN_ORIGIN=<أصل الأدمن>` +
   `ADMIN_SEPARATED=true` + إعادة نشر، والتحقق أن `booxstore.dev/admin`
   يحوّل للأدمن و`/api/admin/*` يرد 404 والمتجر كامل.
7. نطاق مخصص اختياري بقرار مالك (مثل admin.booxstore.dev) مع تحديث
   `ADMIN_ORIGIN` في المشروعين.
