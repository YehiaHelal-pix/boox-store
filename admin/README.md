# بوكس ستور — لوحة الإدارة

تطبيق Next.js مستقل عن تطبيق المتجر. يحتاج Node.js متوافقاً مع Next.js 16.

## الإعداد

1. انسخ `.env.example` إلى `.env.local` وأدخل القيم محلياً: `DATABASE_URL` و`NEON_AUTH_BASE_URL` و`NEON_AUTH_COOKIE_SECRET` و`BLOB_V2_READ_WRITE_TOKEN` و`BLOB_V2_STORE_HOST`، ويمكن ضبط `ADMIN_ORIGIN` في الإنتاج.
2. **بوابة ما قبل الإطلاق:** بعد تطبيق `neon/0001_init.sql` إلى `0004_phase3.sql` بواسطة مالك مشروع Neon، يضبط المالك كلمة مرور `boox_app` من وحدة Neon فقط بالأمر `ALTER ROLE boox_app LOGIN PASSWORD '<owner-chosen>';` ثم ينشئ connection string باستخدام هذا الدور. لا تكتب كلمة المرور في ملف أو مستودع. ضع اتصال `boox_app` في `DATABASE_URL` الخاص بكل تطبيق (وللإدارة ملف بيئة مستقل). يمنع الإطلاق باستخدام اتصال المالك أو superuser؛ يجب ألا يتصل أي من التطبيقين بهذا الدور.
3. ينشئ المالك المستخدم الأول من قسم Auth في وحدة تحكم مشروع `boox-store-v2` على Neon. بعد ذلك، وباستخدام جلسة مالك قاعدة البيانات، أضف المستخدم الذي أنشأته إلى قائمة الإدارة:

```sql
INSERT INTO public.admin_users (user_id, email)
VALUES ('<better-auth-user-id>', '<admin-email>');
```

استخدم معرّف المستخدم والبريد الحقيقيين محلياً في وحدة التحكم فقط؛ لا تضفهما إلى ملفات المشروع. المستخدمون غير الموجودين في `admin_users` لن يحصلوا على صلاحية الإدارة.

مسار `sign-up` محظور على مستوى التطبيق بواسطة حارس مسار المصادقة. عطّل التسجيل أيضاً من إعدادات Neon Auth إذا كان هذا الخيار متاحاً.

## التشغيل

```sh
npm install --no-audit --no-fund
npm run dev
```

يعمل التطوير على المنفذ 3001. للتحقق من الأنواع استخدم `npm run typecheck`، وللبناء `npm run build`.

لا تطبق ملفات الترحيل من التطبيق. ترحيلات Neon غير مطبقة بواسطة هذا المشروع.
