import { NextRequest, NextResponse } from 'next/server'
import { jsonError } from '@/lib/api-helpers'
import { getConfiguredBooxStoreShopId } from '@/lib/tenant-context'
import { rateLimit } from '@/lib/rate-limit'
import { withTenantTransaction } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const ALLOWED_ISSUERS = new Set([
  'nbe',
  'banque_misr',
  'cib',
  'qnb',
  'banque_du_caire',
  'alexbank',
  'other',
])
const ALLOWED_TENORS = new Set([6, 9, 12, 18, 24, 36])
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const EGYPTIAN_MOBILE = /^01[0125][0-9]{8}$/

type RequestBody = {
  customer_name?: unknown
  customer_phone?: unknown
  product_id?: unknown
  preferred_card_issuer?: unknown
  preferred_tenor_months?: unknown
  customer_message?: unknown
  consent?: unknown
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'installment-leads', 5, 60_000)
  if (limited) return limited

  let body: RequestBody
  try {
    const parsed: unknown = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonError('بيانات الطلب غير صحيحة', 400)
    }
    body = parsed as RequestBody
  } catch {
    return jsonError('تعذّر قراءة بيانات الطلب', 400)
  }

  const customerName = typeof body.customer_name === 'string' ? body.customer_name.trim() : ''
  const rawPhone = typeof body.customer_phone === 'string' ? body.customer_phone : ''
  const phoneDigits = rawPhone.replace(/\D/g, '')
  const customerPhone = phoneDigits.startsWith('20')
    ? `0${phoneDigits.slice(2)}`
    : phoneDigits.startsWith('0020')
      ? `0${phoneDigits.slice(4)}`
      : phoneDigits

  if (customerName.length < 2 || customerName.length > 100) {
    return jsonError('اكتب الاسم بشكل صحيح', 400)
  }
  if (!EGYPTIAN_MOBILE.test(customerPhone)) {
    return jsonError('أدخل رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015', 400)
  }
  if (body.consent !== true) {
    return jsonError('يجب الموافقة على تواصل المتجر بخصوص الاستفسار', 400)
  }

  let productId: string | null = null
  if (body.product_id !== undefined && body.product_id !== null && body.product_id !== '') {
    if (typeof body.product_id !== 'string' || !UUID_PATTERN.test(body.product_id)) {
      return jsonError('المنتج المحدد غير صحيح', 400)
    }
    productId = body.product_id
  }

  let preferredIssuer: string | null = null
  if (body.preferred_card_issuer !== undefined && body.preferred_card_issuer !== null && body.preferred_card_issuer !== '') {
    if (typeof body.preferred_card_issuer !== 'string' || !ALLOWED_ISSUERS.has(body.preferred_card_issuer)) {
      return jsonError('اختيار البنك غير صحيح', 400)
    }
    preferredIssuer = body.preferred_card_issuer
  }

  let preferredTenor: number | null = null
  if (body.preferred_tenor_months !== undefined && body.preferred_tenor_months !== null && body.preferred_tenor_months !== '') {
    const parsedTenor = Number(body.preferred_tenor_months)
    if (!Number.isInteger(parsedTenor) || !ALLOWED_TENORS.has(parsedTenor)) {
      return jsonError('المدة المختارة غير صحيحة', 400)
    }
    preferredTenor = parsedTenor
  }

  const customerMessage = typeof body.customer_message === 'string'
    ? body.customer_message.trim()
    : ''
  if (customerMessage.length > 500) {
    return jsonError('الرسالة أطول من الحد المسموح', 400)
  }

  let shopId: string
  try {
    shopId = getConfiguredBooxStoreShopId()
  } catch {
    return jsonError('خدمة التقسيط لم تُجهّز على الخادم بعد. تواصل مع المتجر مباشرة.', 503)
  }

  try {
    const lead = await withTenantTransaction(shopId, async (client) => {
      let productName: string | null = null
      if (productId) {
        const product = await client.query<{ name: string }>(
          `SELECT name
             FROM public.products
            WHERE id = $1 AND shop_id = $2
              AND is_visible = true
            LIMIT 1`,
          [productId, shopId],
        )
        if (!product.rows[0]) {
          throw new Error('INSTALLMENT_PRODUCT_NOT_AVAILABLE')
        }
        productName = product.rows[0].name
      }

      const inserted = await client.query<{ lead_number: string }>(
        `INSERT INTO public.installment_leads (
           shop_id,
           customer_name,
           customer_phone,
           product_id,
           product_name_snapshot,
           preferred_card_issuer,
           preferred_tenor_months,
           customer_message,
           consented_at,
           consent_version,
           source
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now(),'installments-contact-v1','installments_page')
         RETURNING lead_number`,
        [
          shopId,
          customerName,
          customerPhone,
          productId,
          productName,
          preferredIssuer,
          preferredTenor,
          customerMessage || null,
        ],
      )
      return inserted.rows[0] ?? null
    })

    if (!lead?.lead_number) {
      return jsonError('تعذّر تسجيل الاستفسار', 500)
    }

    return NextResponse.json(
      {
        success: true,
        lead_number: lead.lead_number,
        message: 'تم استلام استفسارك. سيتواصل معك فريق Boox Store لتأكيد الخيارات المتاحة.',
      },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'INSTALLMENT_PRODUCT_NOT_AVAILABLE') {
      return jsonError('المنتج غير متاح حالياً أو لم يعد ظاهراً في المتجر', 409)
    }
    return jsonError('تعذّر تسجيل الاستفسار حالياً. حاول مرة أخرى أو تواصل مع المتجر.', 503)
  }
}
