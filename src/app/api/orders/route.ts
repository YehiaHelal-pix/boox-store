import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { isValidPhone, normalizeOrderRow, normalizePhone, shownPrice } from '@/lib/products'
import { queryOne } from '@/lib/db'
import { insertRow, updateRowById } from '@/lib/sql-helpers'
import { getOrderWithProduct, listOrdersWithProduct } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { OrderRow, OrderStatus } from '@/types/database'

export const dynamic = 'force-dynamic'

const VALID_ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const rows = await listOrdersWithProduct()
    return NextResponse.json(rows.map((row) => normalizeOrderRow(row)))
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'orders', 10, 60_000)
  if (limited) return limited
  try {
    const body = (await request.json()) as {
      customer_name?: string
      customer_phone?: string
      customer_address?: string
      product_id?: string
      quantity?: number
      // NOTE: a client-supplied total_price is ignored — the total is
      // computed server-side from the product price (see below).
      notes?: string
    }

    if (!body.customer_name?.trim()) {
      return jsonError('الاسم مطلوب', 400)
    }

    if (!body.customer_phone?.trim() || !isValidPhone(body.customer_phone)) {
      return jsonError('رقم الهاتف غير صحيح', 400)
    }

    const quantity = body.quantity ?? 1
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 2_147_483_647) {
      return jsonError('الكمية غير صحيحة', 400)
    }

    // SECURITY: the total is computed server-side from the product's real
    // price — the client's total_price is never trusted (price tampering).
    // Price-on-inquiry products have no fixed price yet; the owner confirms
    // the amount manually before marking the order paid.
    let totalPrice: number | null = null
    if (body.product_id) {
      const product = await queryOne<{
        price: number | string | null
        price_on_inquiry: boolean | null
        price_hidden: boolean | null
        condition: string | null
        is_available: boolean | null
        is_visible: boolean | null
      }>(
        `SELECT price, price_on_inquiry, price_hidden, condition, is_available, is_visible
         FROM public.products WHERE id = $1`,
        [body.product_id],
      )

      if (!product) {
        return jsonError('المنتج غير موجود', 400)
      }

      if (!product.is_available || !product.is_visible) {
        return jsonError('المنتج غير متاح للطلب حاليًا', 409)
      }

      // Only a publicly shown price may become an order total; a
      // hidden/inquiry/used price stays quote-only (total null, owner
      // confirms) so the total can never leak the hidden number.
      const publicPrice = shownPrice(product)
      if (publicPrice !== null) {
        totalPrice = publicPrice * quantity
        if (!Number.isFinite(totalPrice) || totalPrice > 9_999_999_999.99) {
          return jsonError('قيمة الطلب تتجاوز الحد المسموح', 400)
        }
      }
    }

    const inserted = await insertRow<OrderRow>(
      'public.orders',
      {
        customer_name: body.customer_name.trim(),
        customer_phone: normalizePhone(body.customer_phone),
        customer_address: body.customer_address?.trim() || null,
        product_id: body.product_id ?? null,
        quantity,
        total_price: totalPrice,
        notes: body.notes?.trim() || null,
      },
      ['customer_name', 'customer_phone', 'customer_address', 'product_id', 'quantity', 'total_price', 'notes'],
    )

    if (!inserted) {
      return jsonError('فشل إنشاء الطلب', 500)
    }

    const created = await getOrderWithProduct(inserted.id)

    return NextResponse.json(
      normalizeOrderRow(created ?? inserted),
      { status: 201 },
    )
  } catch (error) {
    return fail(error)
  }
}

export async function PUT(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const body = (await request.json()) as {
      id?: string
      status?: OrderStatus
      notes?: string
    }

    if (!body.id) {
      return jsonError('رقم الطلب غير موجود', 400)
    }

    if (body.status && !VALID_ORDER_STATUSES.includes(body.status)) {
      return jsonError('حالة الطلب غير صحيحة', 400)
    }

    const previous = await queryOne<OrderRow>(
      `SELECT * FROM public.orders WHERE id = $1`,
      [body.id],
    )

    if (!previous) {
      return jsonError('الطلب غير موجود', 404)
    }

    const data = await updateRowById<OrderRow>(
      'public.orders',
      {
        status: body.status ?? previous.status,
        notes: body.notes?.trim() ?? previous.notes,
        updated_at: new Date().toISOString(),
      },
      ['status', 'notes', 'updated_at'],
      body.id,
    )

    if (!data) {
      return jsonError('فشل تحديث الطلب', 500)
    }

    const updated = await getOrderWithProduct(body.id)

    await logAdminActivity({
      action: 'update_order',
      entityType: 'order',
      entityId: body.id,
      oldData: previous as unknown as Record<string, unknown>,
      newData: (updated ?? data) as unknown as Record<string, unknown>,
    })

    return NextResponse.json(normalizeOrderRow(updated ?? data))
  } catch (error) {
    return fail(error)
  }
}
