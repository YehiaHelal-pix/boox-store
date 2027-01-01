import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth/server'
import { queryOne } from '@/lib/db'
import { deleteRowById, insertRow } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import { registrationAllowed } from '@/lib/app-role'

export const dynamic = 'force-dynamic'

// Multi-tenant shop signup, converted 1:1 (the flow itself is unchanged;
// the open rebrand-or-remove decision on /auth/register still stands).
//
// Order of steps is deliberate: slug check → shop → seed → auth user →
// admin_users link. The auth user is created AFTER the SQL steps, so a
// failure before it needs only SQL rollbacks. Better Auth's server API
// has no way to delete another user's account (deleteUser deletes the
// session user), so if the final admin_users insert fails after the user
// was created, the shop + seed are rolled back but the auth user stays
// orphaned in Neon Auth — that is the one known limitation here.
//
// Creating the user via the server API never establishes a browser
// session (no cookie is set), which matches the original
// supabaseAdmin.auth.admin.createUser behavior.
export async function POST(request: NextRequest) {
  // SECURITY (hardened 2026-11-29): public self-service admin creation is
  // DISABLED by default — anyone could register a shop and become an admin
  // over the whole store (no table is shop-scoped). The owner enables it
  // once (ALLOW_ADMIN_REGISTRATION=true in the deployment environment) to
  // create the admin account, then disables it again. The permanent model
  // (invite-only vs removed) is still the owner's decision.
  // Once separation is on (ADMIN_SEPARATED=true), registration is
  // additionally restricted to the admin deployment (APP_ROLE=admin),
  // never the public store domain. See src/lib/app-role.ts.
  if (!registrationAllowed()) {
    return jsonError('التسجيل مغلق — لإنشاء حساب أدمن تواصل مع مالك المتجر', 403)
  }

  let createdShopId: string | null = null

  try {
    const body = (await request.json()) as {
      email?: string
      password?: string
      shopName?: string
      shopSlug?: string
      shopPhone?: string
      shopAddress?: string
      shopLogo?: string
      bootstrapCode?: string
    }
    const { email, password, shopName, shopSlug, shopPhone, shopAddress, shopLogo, bootstrapCode } = body

    // 1. التحقق من المدخلات
    if (!email || !password || !shopName || !shopSlug || !shopPhone || !shopAddress) {
      return jsonError('برجاء كتابة جميع البيانات الأساسية المطلوبة', 400)
    }

    // Explicit minimum: the managed server's default is not verifiable
    // from this repo, so enforce it here.
    if (password.length < 8) {
      return jsonError('كلمة المرور قصيرة — 8 أحرف على الأقل', 400)
    }

    const trimmedSlug = shopSlug.trim().toLowerCase()
    // تحقق من الـ slug (أحرف، أرقام وشرطة فقط)
    if (!/^[a-z0-9-]+$/.test(trimmedSlug)) {
      return jsonError('رابط المحل غير صالح. يجب أن يحتوي فقط على أحرف إنجليزية صغيرة، أرقام، وشرطة (-)', 400)
    }

    const normalizedEmail = email.trim().toLowerCase()

    // Bootstrap race guard: registration is for the OWNER's first
    // account only. When BOOX_OWNER_EMAIL is configured the email
    // must match it, and once any active admin exists registration
    // is refused outright — opening the flag can never mint a
    // second admin for a stranger who finds the URL first.
    // This gate runs BEFORE any slug/database work so strangers
    // cannot enumerate slugs or hammer the DB while the flag is open.
    const ownerEmail = process.env.BOOX_OWNER_EMAIL?.trim().toLowerCase()
    const expectedCode = process.env.ADMIN_BOOTSTRAP_CODE?.trim()
    const codeOk =
      !!expectedCode &&
      !!bootstrapCode &&
      bootstrapCode.length === expectedCode.length &&
      timingSafeEqual(Buffer.from(bootstrapCode), Buffer.from(expectedCode))
    // Fail closed: without the owner email AND a one-time bootstrap
    // code configured in the environment, registration never opens.
    // The code is proof of ownership — the email alone is public.
    if (!ownerEmail || !codeOk || normalizedEmail !== ownerEmail) {
      return jsonError('التسجيل مغلق — لإنشاء حساب أدمن تواصل مع مالك المتجر', 403)
    }

    // 2. التحقق من فرادة الـ slug في قاعدة البيانات
    let existingShop: { id: string } | null
    try {
      existingShop = await queryOne<{ id: string }>(
        `SELECT id FROM public.shops WHERE slug = $1`,
        [trimmedSlug],
      )
    } catch (error) {
      // Server-side only: the pg error code/message names the real
      // cause (missing table, permission, bad connection) in the
      // deployment logs without leaking internals to the client.
      console.error('[register] slug check failed:', error instanceof Error ? `${(error as { code?: string }).code ?? ''} ${error.message}` : 'unknown')
      return jsonError('حدث خطأ أثناء التحقق من توفر رابط المحل', 500)
    }

    if (existingShop) {
      return jsonError('رابط المحل هذا محجوز مسبقاً، يرجى اختيار رابط آخر', 400)
    }

    const existingAdmin = await queryOne<{ id: string }>(
      `SELECT id FROM public.admin_users WHERE is_active = true LIMIT 1`,
    )
    if (existingAdmin) {
      return jsonError('التسجيل مغلق — لإنشاء حساب أدمن تواصل مع مالك المتجر', 403)
    }

    // 3. إدراج المحل الجديد في جدول shops
    const shopData = await insertRow<{ id: string }>(
      'public.shops',
      {
        name: shopName.trim(),
        slug: trimmedSlug,
        owner_email: normalizedEmail,
        is_active: true,
      },
      ['name', 'slug', 'owner_email', 'is_active'],
    )

    if (!shopData) {
      return jsonError('فشل تسجيل بيانات المحل الجديد', 500)
    }

    createdShopId = shopData.id

    // 4. تهيئة إعدادات المحل وقاعدة البيانات الافتراضية له في smart_invoice_data
    const defaultSettings = {
      shopName: shopName.trim(),
      shopAddress: shopAddress.trim(),
      shopPhone: shopPhone.trim(),
      shopLogo: shopLogo?.trim() || '/assets/boox-logo.jpg',
      last_updated: new Date().getTime(),
      purchaseInvoices: [],
      suppliers: [],
      maintenanceJobs: [],
    }

    let seed: { id: string } | null
    try {
      seed = await insertRow<{ id: string }>(
        'public.smart_invoice_data',
        {
          id: createdShopId,
          invoices: [],
          customers: [],
          settings: defaultSettings,
        },
        ['id', 'invoices', 'customers', 'settings'],
      )
    } catch {
      await deleteRowById('public.shops', createdShopId)
      return jsonError('فشل تهيئة قاعدة البيانات الافتراضية للمحل الجديد', 500)
    }

    if (!seed) {
      await deleteRowById('public.shops', createdShopId)
      return jsonError('فشل تهيئة قاعدة البيانات الافتراضية للمحل الجديد', 500)
    }

    // 5. إنشاء المستخدم في Neon Managed Auth (email+password).
    // signUp.email requires a name — the shop name is used.
    const { data: userData, error: userCreationError } = await getAuth().signUp.email({
      name: shopName.trim(),
      email: normalizedEmail,
      password,
    })

    if (userCreationError || !userData?.user) {
      // Rollback: حذف المحل (يحذف معه سجل smart_invoice_data تلقائياً
      // عبر ON DELETE CASCADE). Generic message: the auth library's text
      // can reveal whether an email is already registered.
      await deleteRowById('public.shops', createdShopId)
      return jsonError('فشل إنشاء حساب المستخدم الصلاحي', 500)
    }

    const createdUserId = userData.user.id

    // 6. ربط مستخدم الأدمن بالمحل الجديد في جدول admin_users.
    // shop_id is set directly (neon/0003 added the column): the shop is
    // no longer resolved only through the owner email. DEPLOY ORDER:
    // run 0003 on live Neon BEFORE deploying this code, or this insert
    // fails on the missing column.
    const link = await insertRow<{ id: string }>(
      'public.admin_users',
      {
        user_id: createdUserId,
        email: normalizedEmail,
        shop_id: createdShopId,
        is_active: true,
      },
      ['user_id', 'email', 'shop_id', 'is_active'],
    )

    if (!link) {
      // Rollback: حذف المحل (والـ seed معه عبر CASCADE). The auth user
      // cannot be deleted server-side — see the header note.
      await deleteRowById('public.shops', createdShopId)
      return jsonError('فشل ربط المستخدم بالمحل', 500)
    }

    // 7. الرد بنجاح التسجيل
    return NextResponse.json({
      success: true,
      message: 'تم تسجيل المحل وتهيئة النظام بالكامل بنجاح!',
      shopSlug: trimmedSlug,
    })
  } catch (error) {
    return fail(error)
  }
}
