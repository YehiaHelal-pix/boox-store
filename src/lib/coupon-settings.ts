import type { PoolClient } from 'pg'
import { getPool, queryOne } from '@/lib/db'
import {
  DEFAULT_COUPONS,
  isCouponCurrentlyUsable,
  type Coupon,
  type PublicCoupon,
} from '@/lib/coupons'

const COUPON_SETTING_KEY = 'store_coupons'
const COUPON_LOCK_KEY = 'boox-store-coupons'

export class CouponSettingsError extends Error {
  readonly statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'CouponSettingsError'
    this.statusCode = statusCode
  }
}

function normalizeStoredCoupons(value: unknown): Coupon[] {
  if (!Array.isArray(value)) {
    throw new CouponSettingsError('إعدادات الكوبونات المخزنة غير صالحة. راجع إعدادات المتجر.', 500)
  }

  const seen = new Set<string>()
  return value.map((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new CouponSettingsError('يوجد كوبون تالف في الإعدادات. راجع إعدادات المتجر.', 500)
    }
    const raw = item as Record<string, unknown>
    const code = typeof raw.code === 'string' ? raw.code.trim().toUpperCase() : ''
    const discountType = raw.discount_type
    const discountValue = Number(raw.discount_value)
    const minOrder = Number(raw.min_order ?? 0)
    const maxUses = raw.max_uses === null || raw.max_uses === undefined || raw.max_uses === ''
      ? null
      : Number(raw.max_uses)
    const usedCount = Number(raw.used_count ?? 0)
    const expiresAt = raw.expires_at === null || raw.expires_at === undefined || raw.expires_at === ''
      ? null
      : String(raw.expires_at)
    const isActive = raw.is_active

    if (!/^[A-Z0-9_-]{3,32}$/.test(code) || seen.has(code)) {
      throw new CouponSettingsError('رمز كوبون غير صالح أو مكرر في الإعدادات.', 500)
    }
    seen.add(code)
    if (discountType !== 'percentage' && discountType !== 'fixed') {
      throw new CouponSettingsError('نوع خصم غير صالح في إعدادات الكوبونات.', 500)
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0 || (discountType === 'percentage' && discountValue > 100) || (discountType === 'fixed' && discountValue > 1_000_000)) {
      throw new CouponSettingsError('قيمة خصم غير صالحة في إعدادات الكوبونات.', 500)
    }
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      throw new CouponSettingsError('حد أدنى غير صالح في إعدادات الكوبونات.', 500)
    }
    if (!Number.isSafeInteger(usedCount) || usedCount < 0) {
      throw new CouponSettingsError('عداد استخدام غير صالح في إعدادات الكوبونات.', 500)
    }
    if (maxUses !== null && (!Number.isSafeInteger(maxUses) || maxUses < usedCount || maxUses < 1)) {
      throw new CouponSettingsError('حد الاستخدام أقل من عدد مرات الاستخدام المسجل.', 500)
    }
    if (typeof isActive !== 'boolean') {
      throw new CouponSettingsError('حالة الكوبون غير صالحة في الإعدادات.', 500)
    }
    if (expiresAt && !Number.isFinite(Date.parse(expiresAt))) {
      throw new CouponSettingsError('تاريخ انتهاء غير صالح في إعدادات الكوبونات.', 500)
    }

    return {
      code,
      discount_type: discountType,
      discount_value: discountValue,
      min_order: minOrder,
      max_uses: maxUses,
      used_count: usedCount,
      is_active: isActive,
      expires_at: expiresAt,
    }
  })
}

export function validateAdminCouponPayload(input: unknown, previous: Coupon[]): Coupon[] {
  if (!Array.isArray(input) || input.length > 100) {
    throw new CouponSettingsError('قائمة الكوبونات غير صالحة (الحد الأقصى 100 كوبون).')
  }

  const seen = new Set<string>()
  const normalized = input.map((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new CouponSettingsError('بيانات أحد الكوبونات غير صالحة.')
    }
    const raw = item as Record<string, unknown>
    const code = typeof raw.code === 'string' ? raw.code.trim().toUpperCase() : ''
    if (!/^[A-Z0-9_-]{3,32}$/.test(code) || seen.has(code)) {
      throw new CouponSettingsError('رمز الكوبون يجب أن يكون من 3 إلى 32 حرفًا أو رقمًا، دون تكرار.')
    }
    seen.add(code)

    const discountType = raw.discount_type
    const discountValue = Number(raw.discount_value)
    const minOrder = raw.min_order === '' || raw.min_order === null || raw.min_order === undefined ? 0 : Number(raw.min_order)
    const maxUses = raw.max_uses === '' || raw.max_uses === null || raw.max_uses === undefined ? null : Number(raw.max_uses)
    const isActive = raw.is_active
    const previousUsage = previous.find((coupon) => coupon.code === code)?.used_count ?? 0

    if (discountType !== 'percentage' && discountType !== 'fixed') {
      throw new CouponSettingsError(`حدد نوع الخصم للكوبون ${code}.`)
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0 || (discountType === 'percentage' && discountValue > 100) || (discountType === 'fixed' && discountValue > 1_000_000)) {
      throw new CouponSettingsError(`قيمة الخصم للكوبون ${code} غير صالحة.`)
    }
    if (!Number.isFinite(minOrder) || minOrder < 0 || minOrder > 10_000_000) {
      throw new CouponSettingsError(`الحد الأدنى للكوبون ${code} غير صالح.`)
    }
    if (maxUses !== null && (!Number.isSafeInteger(maxUses) || maxUses < 1 || maxUses < previousUsage || maxUses > 10_000_000)) {
      throw new CouponSettingsError(`حد الاستخدام للكوبون ${code} أقل من الاستخدام المسجل أو غير صالح.`)
    }
    if (typeof isActive !== 'boolean') {
      throw new CouponSettingsError(`حالة الكوبون ${code} غير صالحة.`)
    }

    let expiresAt: string | null = null
    if (raw.expires_at !== null && raw.expires_at !== undefined && raw.expires_at !== '') {
      const rawDate = String(raw.expires_at)
      const parsed = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? new Date(`${rawDate}T23:59:59.999Z`)
        : new Date(rawDate)
      if (!Number.isFinite(parsed.getTime())) {
        throw new CouponSettingsError(`تاريخ انتهاء الكوبون ${code} غير صالح.`)
      }
      expiresAt = parsed.toISOString()
    }

    return {
      code,
      discount_type: discountType,
      discount_value: discountValue,
      min_order: minOrder,
      max_uses: maxUses,
      used_count: previousUsage,
      is_active: isActive,
      expires_at: expiresAt,
    } satisfies Coupon
  })

  return normalized
}

export async function lockStoreCoupons(client: PoolClient): Promise<Coupon[]> {
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [COUPON_LOCK_KEY])
  const row = await client.query<{ value: unknown }>(
    `SELECT value
       FROM public.site_settings
      WHERE "key" = $1
      FOR UPDATE`,
    [COUPON_SETTING_KEY],
  )
  return row.rows[0] ? normalizeStoredCoupons(row.rows[0].value) : DEFAULT_COUPONS.map((coupon) => ({ ...coupon }))
}

export async function saveStoreCouponsWithClient(client: PoolClient, coupons: Coupon[]): Promise<void> {
  await client.query(
    `INSERT INTO public.site_settings ("key", value)
     VALUES ($1, $2::jsonb)
     ON CONFLICT ("key") DO UPDATE SET value = EXCLUDED.value`,
    [COUPON_SETTING_KEY, JSON.stringify(coupons)],
  )
}

export async function getStoreCoupons(): Promise<Coupon[]> {
  const row = await queryOne<{ value: unknown }>(
    `SELECT value FROM public.site_settings WHERE "key" = $1`,
    [COUPON_SETTING_KEY],
  )
  return row ? normalizeStoredCoupons(row.value) : DEFAULT_COUPONS.map((coupon) => ({ ...coupon }))
}

export async function getPublicStoreCoupons(): Promise<PublicCoupon[]> {
  const coupons = await getStoreCoupons()
  return coupons
    .filter((coupon) => isCouponCurrentlyUsable(coupon))
    .map(({ code, discount_type, discount_value, min_order }) => ({
      code,
      discount_type,
      discount_value,
      min_order,
    }))
}

export async function replaceStoreCoupons(input: unknown, adminId: string): Promise<Coupon[]> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const previous = await lockStoreCoupons(client)
    const next = validateAdminCouponPayload(input, previous)
    await saveStoreCouponsWithClient(client, next)
    await client.query(
      `INSERT INTO public.admin_activity_log (action, entity_type, entity_id, new_data)
       VALUES ('update_store_coupons', 'settings', $1, $2)`,
      [COUPON_SETTING_KEY, { admin_id: adminId, coupon_count: next.length }],
    )
    await client.query('COMMIT')
    return next
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}
