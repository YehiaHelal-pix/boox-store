import { NextRequest, NextResponse } from 'next/server'
import { fail, jsonError } from '@/lib/api-helpers'
import { getObjectStorageProvider } from '@/lib/object-storage'
import { rateLimit } from '@/lib/rate-limit'
import { customerOwnsOrder } from '@/lib/supabase/queries'
import { isValidPhone, normalizePhone } from '@/lib/products'
import { isOwnBlobUrl } from '@/lib/object-storage'

export const dynamic = 'force-dynamic'
// Stay under Vercel Functions' 4.5 MB request-body limit, including multipart overhead.
const MAX_RECEIPT_SIZE = 4 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'order-receipt-upload', 5, 60_000)
  if (limited) return limited
  try {
    const form = await request.formData()
    const orderNumber = typeof form.get('order_number') === 'string' ? String(form.get('order_number')).trim() : ''
    const phone = typeof form.get('customer_phone') === 'string' ? String(form.get('customer_phone')).trim() : ''
    if (!/^BX-\d{4}$/.test(orderNumber) || !isValidPhone(phone)) {
      return jsonError('رقم الطلب أو الهاتف غير صحيح', 400)
    }
    if (!await customerOwnsOrder(orderNumber, normalizePhone(phone))) {
      return jsonError('الطلب غير موجود أو لا يطابق رقم الهاتف', 404)
    }
    const file = form.get('receipt')
    if (!(file instanceof File)) return jsonError('اختر صورة الإيصال أولاً', 400)
    if (!ALLOWED_TYPES.has(file.type) || file.size <= 0 || file.size > MAX_RECEIPT_SIZE) {
      return jsonError('ارفع صورة JPG أو PNG أو WebP بحجم لا يتجاوز 4 ميجابايت', 400)
    }
    const signature = Buffer.from(await file.slice(0, 12).arrayBuffer())
    const validJpeg = signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff
    const validPng = signature.length >= 8 && signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    const validWebp = signature.length >= 12 && signature.toString('ascii', 0, 4) === 'RIFF' && signature.toString('ascii', 8, 12) === 'WEBP'
    if (!(validJpeg || validPng || validWebp)) return jsonError('محتوى الملف ليس صورة مدعومة', 400)
    const upload = await getObjectStorageProvider().upload(file, `payment-receipts/${crypto.randomUUID()}`)
    const url = new URL(upload.url)
    if (!isOwnBlobUrl(url.toString())) return jsonError('خدمة التخزين أعادت رابطاً غير تابع لمتجرنا', 502)
    return NextResponse.json({ receipt_url: url.toString() }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message.includes('BLOB_READ_WRITE_TOKEN')) {
      return jsonError('رفع الإيصال غير مفعّل حالياً. يُرجى إبلاغ إدارة المتجر بإعداد تخزين الإيصالات.', 503)
    }
    return fail(error)
  }
}
