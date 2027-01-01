import type { PoolClient } from 'pg'
import { randomUUID } from 'node:crypto'
import { getPool } from '@/lib/db'
import { calculateCouponDiscountCents, isCouponCurrentlyUsable, type Coupon } from '@/lib/coupons'
import { lockStoreCoupons, saveStoreCouponsWithClient } from '@/lib/coupon-settings'
import type { OrderItemSnapshot, OrderRow, OrderStatus } from '@/types/database'
import { parseOrderNotes, serializeOrderNotes, type OrderNoteMetadata } from '@/lib/order-notes'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_ORDER_CENTS = 999_999_999_999
const MAX_LINE_QUANTITY = 100
const MAX_CART_LINES = 20

export class OrderServiceError extends Error {
  readonly statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'OrderServiceError'
    this.statusCode = statusCode
  }
}

function toCents(value: number | string | null): number | null {
  if (value === null || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  const cents = Math.round(parsed * 100)
  return Number.isSafeInteger(cents) ? cents : null
}

function toAvailableStock(stockQuantity: number | null, inStock: boolean | null): number {
  const stock = stockQuantity === null ? (inStock === true ? 1 : 0) : Number(stockQuantity)
  return Number.isSafeInteger(stock) && stock >= 0 ? stock : -1
}

interface CreateOrderInput {
  customer_name: string
  customer_phone: string
  customer_address: string | null
  items: Array<{ product_id: string; quantity: number }>
  coupon_code: string | null
  idempotency_key: string
}

interface LockedProduct {
  id: string
  name: string
  model: string | null
  storage: string | null
  color: string | null
  condition: string | null
  price: number | string | null
  price_on_inquiry: boolean | null
  price_hidden: boolean | null
  is_available: boolean | null
  is_visible: boolean | null
  in_stock: boolean | null
  stock_quantity: number | null
}

interface InventoryProduct {
  id: string
  name: string
  in_stock: boolean | null
  is_available: boolean | null
  is_visible: boolean | null
  stock_quantity: number | null
}

export interface CreatedOrderResult {
  order_number: string
  total_price: number
  reused: boolean
}

function validateAndAggregateItems(items: CreateOrderInput['items']): Map<string, number> {
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_CART_LINES) {
    throw new OrderServiceError('السلة غير صالحة. حدّث الصفحة وحاول مرة أخرى.', 400)
  }

  const quantities = new Map<string, number>()
  for (const item of items) {
    if (!item || typeof item.product_id !== 'string' || !UUID_PATTERN.test(item.product_id)) {
      throw new OrderServiceError('أحد المنتجات في السلة غير صالح.', 400)
    }
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_LINE_QUANTITY) {
      throw new OrderServiceError('كمية أحد المنتجات غير صحيحة.', 400)
    }

    const nextQuantity = (quantities.get(item.product_id) ?? 0) + item.quantity
    if (nextQuantity > MAX_LINE_QUANTITY) {
      throw new OrderServiceError('الكمية المطلوبة من المنتج تتجاوز الحد المسموح.', 400)
    }
    quantities.set(item.product_id, nextQuantity)
  }

  if (quantities.size > MAX_CART_LINES) {
    throw new OrderServiceError('عدد المنتجات في السلة يتجاوز الحد المسموح.', 400)
  }
  return quantities
}

function validateCoupon(code: string | null, subtotalCents: number, coupons: Coupon[]) {
  if (!code) return { couponCode: null, discountCents: 0 }

  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    throw new OrderServiceError('كود الخصم غير صالح.', 400)
  }

  const coupon = coupons.find((candidate) => candidate.code === code)
  if (!coupon || !isCouponCurrentlyUsable(coupon)) {
    throw new OrderServiceError('كود الخصم غير صحيح أو غير متاح.', 409)
  }

  if (subtotalCents < Math.round(coupon.min_order * 100)) {
    throw new OrderServiceError(`الحد الأدنى لاستخدام الكود هو ${coupon.min_order} جنيه.`, 400)
  }

  return {
    couponCode: coupon.code,
    discountCents: calculateCouponDiscountCents(coupon, subtotalCents),
  }
}

export async function createOrderTransaction(input: CreateOrderInput): Promise<CreatedOrderResult> {
  const customerName = input.customer_name.trim()
  const customerPhone = input.customer_phone.trim()
  const customerAddress = input.customer_address?.trim() || null
  const idempotencyKey = input.idempotency_key

  if (!customerName || customerName.length > 120) {
    throw new OrderServiceError('الاسم مطلوب ويجب ألا يتجاوز 120 حرفاً.', 400)
  }
  if (!customerPhone || customerPhone.length > 20) {
    throw new OrderServiceError('رقم الهاتف غير صالح.', 400)
  }
  if (customerAddress && customerAddress.length > 1200) {
    throw new OrderServiceError('العنوان طويل أكثر من اللازم.', 400)
  }
  if (typeof idempotencyKey !== 'string' || !UUID_PATTERN.test(idempotencyKey)) {
    throw new OrderServiceError('تعذر التحقق من محاولة الطلب. أعد المحاولة.', 400)
  }

  const quantities = validateAndAggregateItems(input.items)
  const productIds = [...quantities.keys()].sort()
  const client = await getPool().connect()

  try {
    await client.query('BEGIN')
    // Serialize retries with the same key so one customer action cannot create
    // two separate orders if the browser retries after a network timeout.
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [idempotencyKey])
    const existing = await client.query<{ order_number: string; total_price: string | number; status: OrderStatus }>(
      `SELECT order_number, total_price, status
       FROM public.orders
       WHERE idempotency_key = $1::uuid
       LIMIT 1`,
      [idempotencyKey],
    )

    if (existing.rows[0]) {
      if (existing.rows[0].status === 'cancelled') {
        throw new OrderServiceError('انتهت صلاحية حجز هذا الطلب. ابدأ طلباً جديداً لإعادة حجز المنتجات.', 409)
      }
      await client.query('COMMIT')
      return {
        order_number: existing.rows[0].order_number,
        total_price: Number(existing.rows[0].total_price ?? 0),
        reused: true,
      }
    }

    const productResult = await client.query<LockedProduct>(
      `SELECT id, name, model, storage, color, condition, price, price_on_inquiry, price_hidden, is_available, is_visible, in_stock, stock_quantity
       FROM public.products
       WHERE id = ANY($1::uuid[])
       ORDER BY id
       FOR UPDATE`,
      [productIds],
    )
    const products = new Map(productResult.rows.map((product) => [product.id, product]))

    if (products.size !== productIds.length) {
      throw new OrderServiceError('أحد المنتجات لم يعد موجوداً. حدّث السلة.', 409)
    }

    const snapshots: OrderItemSnapshot[] = []
    let subtotalCents = 0
    let totalQuantity = 0

    for (const productId of productIds) {
      const product = products.get(productId)
      const quantity = quantities.get(productId) ?? 0
      if (!product) throw new OrderServiceError('أحد المنتجات لم يعد متاحاً.', 409)

      if (product.is_available === false || product.is_visible === false || product.in_stock === false) {
        throw new OrderServiceError(`المنتج "${product.name}" غير متاح حالياً.`, 409)
      }
      if (product.price_on_inquiry === true || product.price_hidden === true) {
        throw new OrderServiceError(`المنتج "${product.name}" يتطلب تأكيد السعر ولا يمكن طلبه من السلة.`, 409)
      }

      const stock = toAvailableStock(product.stock_quantity, product.in_stock)
      if (stock < 0 || stock < quantity) {
        throw new OrderServiceError(`الكمية المتاحة من "${product.name}" غير كافية.`, 409)
      }

      const unitPriceCents = toCents(product.price)
      if (unitPriceCents === null) {
        throw new OrderServiceError(`سعر المنتج "${product.name}" غير صالح للطلب.`, 409)
      }

      const lineTotalCents = unitPriceCents * quantity
      if (!Number.isSafeInteger(lineTotalCents)) {
        throw new OrderServiceError('قيمة الطلب تتجاوز الحد المسموح.', 400)
      }
      subtotalCents += lineTotalCents
      totalQuantity += quantity

      snapshots.push({
        product_id: product.id,
        product_name: product.name,
        quantity,
        unit_price: unitPriceCents / 100,
        line_total: lineTotalCents / 100,
      })
    }

    if (!Number.isSafeInteger(subtotalCents) || subtotalCents > MAX_ORDER_CENTS) {
      throw new OrderServiceError('قيمة الطلب تتجاوز الحد المسموح.', 400)
    }

    const lockedCoupons = input.coupon_code ? await lockStoreCoupons(client) : []
    const couponResult = validateCoupon(input.coupon_code, subtotalCents, lockedCoupons)
    const totalCents = subtotalCents - couponResult.discountCents
    if (totalCents < 0 || totalCents > MAX_ORDER_CENTS) {
      throw new OrderServiceError('إجمالي الطلب غير صالح.', 400)
    }

    // Reserve inventory in the same transaction as the order insert.
    // A failed order insert rolls the inventory updates back as well.
    for (const productId of productIds) {
      const product = products.get(productId)!
      const quantity = quantities.get(productId)!
      const remaining = toAvailableStock(product.stock_quantity, product.in_stock) - quantity
      await client.query(
        `UPDATE public.products
         SET stock_quantity = $2,
             in_stock = $3,
             updated_at = now()
         WHERE id = $1`,
        [productId, remaining, remaining > 0],
      )
    }

    const metadata: OrderNoteMetadata = {
      version: 1,
      idempotency_key: idempotencyKey,
      items: snapshots,
      subtotal_cents: subtotalCents,
      discount_cents: couponResult.discountCents,
      coupon_code: couponResult.couponCode,
    }
    const deliveryNote = customerAddress === 'استلام من المحل' ? 'طريقة الاستلام: من المتجر' : 'طريقة الاستلام: توصيل'
    const notes = serializeOrderNotes(metadata, deliveryNote)
    const singleProductId = productIds.length === 1 ? productIds[0] : null
    const inserted = await client.query<{ id: string; order_number: string; total_price: string | number }>(
      `INSERT INTO public.orders
         (customer_name, customer_phone, customer_address, product_id, quantity,
          total_price, notes, idempotency_key, subtotal_cents, discount_cents, coupon_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::uuid, $9, $10, $11)
       RETURNING id, order_number, total_price`,
      [
        customerName,
        customerPhone,
        customerAddress,
        singleProductId,
        totalQuantity,
        totalCents / 100,
        notes,
        idempotencyKey,
        subtotalCents,
        couponResult.discountCents,
        couponResult.couponCode,
      ],
    )

    const createdOrder = inserted.rows[0]
    if (!createdOrder) {
      throw new Error('Order insert returned no row')
    }

    // Persist the immutable commercial lines and the matching stock deltas
    // in the same transaction as the order and stock reservation.
    const inventoryEventId = randomUUID()
    for (const [index, snapshot] of snapshots.entries()) {
      const product = products.get(snapshot.product_id)
      if (!product) throw new Error('Locked product disappeared before order line persistence')
      const stockBefore = toAvailableStock(product.stock_quantity, product.in_stock)
      const stockAfter = stockBefore - snapshot.quantity
      const unitPriceCents = toCents(snapshot.unit_price)
      if (unitPriceCents === null) throw new Error('Invalid persisted order item unit price')

      await client.query(
        `INSERT INTO public.order_items
           (order_id, line_number, product_id, product_name, quantity, unit_price_cents, product_snapshot)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          createdOrder.id,
          index + 1,
          snapshot.product_id,
          snapshot.product_name,
          snapshot.quantity,
          unitPriceCents,
          JSON.stringify({
            model: product.model,
            storage: product.storage,
            color: product.color,
            condition: product.condition,
          }),
        ],
      )

      await client.query(
        `INSERT INTO public.inventory_movements
           (event_id, order_id, product_id, product_name, movement_type,
            quantity, stock_before, stock_after, note)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'reservation', $5, $6, $7, $8)`,
        [
          inventoryEventId,
          createdOrder.id,
          snapshot.product_id,
          product.name,
          snapshot.quantity,
          stockBefore,
          stockAfter,
          'Order stock reservation',
        ],
      )
    }

    // Coupon usage is incremented under the same advisory lock and database
    // transaction as stock reservation + order creation. Idempotent retries
    // return above, so one order can only consume one use.
    if (couponResult.couponCode) {
      const coupon = lockedCoupons.find((item) => item.code === couponResult.couponCode)
      if (!coupon) throw new OrderServiceError('كود الخصم لم يعد متاحاً.', 409)
      const nextCoupons = lockedCoupons.map((item) =>
        item.code === coupon.code ? { ...item, used_count: item.used_count + 1 } : item,
      )
      await saveStoreCouponsWithClient(client, nextCoupons)
    }

    await client.query('COMMIT')
    return {
      order_number: inserted.rows[0].order_number,
      total_price: Number(inserted.rows[0].total_price),
      reused: false,
    }
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}

async function orderInventoryLines(
  client: PoolClient,
  order: OrderRow,
): Promise<Array<{ product_id: string | null; product_name: string; quantity: number }>> {
  // Relational order_items is the source of truth for new orders. The notes
  // payload remains a compatibility fallback for orders created before 0009.
  const persisted = await client.query<{ product_id: string | null; product_name: string; quantity: number }>(
    `SELECT product_id, product_name, quantity
       FROM public.order_items
      WHERE order_id = $1
      ORDER BY line_number ASC`,
    [order.id],
  )
  if (persisted.rows.length > 0) return persisted.rows

  const metadata = parseOrderNotes(order.notes).metadata
  return metadata?.items?.map((item) => ({
    product_id: item.product_id,
    product_name: item.product_name,
    quantity: item.quantity,
  })) ?? []
}

async function lockInventoryProducts(
  client: PoolClient,
  productIds: string[],
): Promise<Map<string, InventoryProduct>> {
  if (productIds.length === 0) return new Map()
  const result = await client.query<InventoryProduct>(
    `SELECT id, name, stock_quantity, in_stock, is_available, is_visible
     FROM public.products
     WHERE id = ANY($1::uuid[])
     ORDER BY id
     FOR UPDATE`,
    [productIds],
  )
  return new Map(result.rows.map((product) => [product.id, product]))
}

export interface OrderStatusUpdateResult {
  previous: OrderRow
  updated: OrderRow
}

export async function updateOrderStatusTransaction(
  orderId: string,
  nextStatus: OrderStatus | undefined,
  nextNotes: string | undefined,
): Promise<OrderStatusUpdateResult | null> {
  const client = await getPool().connect()

  try {
    await client.query('BEGIN')
    const previousResult = await client.query<OrderRow>(
      'SELECT * FROM public.orders WHERE id = $1 FOR UPDATE',
      [orderId],
    )
    const previous = previousResult.rows[0]
    if (!previous) {
      await client.query('ROLLBACK')
      return null
    }

    const targetStatus = nextStatus ?? previous.status
    if (['confirmed', 'shipped', 'delivered'].includes(targetStatus) && previous.payment_status !== 'verified') {
      throw new OrderServiceError('لا يمكن تأكيد الطلب أو شحنه قبل اعتماد الدفع من الإدارة.', 409)
    }
    if (targetStatus === 'cancelled' && previous.status !== 'cancelled') {
      if (previous.status === 'shipped' || previous.status === 'delivered') {
        throw new OrderServiceError('لا يمكن إلغاء طلب تم شحنه أو تسليمه من شاشة الطلبات.', 409)
      }
      if (previous.payment_status === 'verified' || previous.payment_status === 'waiting_confirmation') {
        throw new OrderServiceError('لا يمكن إلغاء الطلب قبل حسم حالة إثبات الدفع وتسوية أي تحويل محتمل.', 409)
      }
    }
    const inventoryLines = await orderInventoryLines(client, previous)
    const productIds = [...new Set(inventoryLines
      .map((line) => line.product_id)
      .filter((productId): productId is string => productId !== null))].sort()
    const inventory = await lockInventoryProducts(client, productIds)
    const inventoryEventId = randomUUID()

    if (previous.status !== 'cancelled' && targetStatus === 'cancelled') {
      // A cancellation releases the reservation exactly once.
      for (const line of inventoryLines) {
        if (!line.product_id) continue
        const product = inventory.get(line.product_id)
        if (!product) continue
        const current = toAvailableStock(product.stock_quantity, product.in_stock)
        const before = Math.max(0, current)
        const next = before + line.quantity
        if (!Number.isSafeInteger(next) || next > 2_147_483_647) {
          throw new OrderServiceError('تعذر إعادة المخزون بسبب تجاوز حد الكمية.', 409)
        }
        await client.query(
          `UPDATE public.products
           SET stock_quantity = $2, in_stock = $3, updated_at = now()
           WHERE id = $1`,
          [line.product_id, next, next > 0],
        )
        await client.query(
          `INSERT INTO public.inventory_movements
             (event_id, order_id, product_id, product_name, movement_type,
              quantity, stock_before, stock_after, note)
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'release', $5, $6, $7, $8)`,
          [
            inventoryEventId,
            previous.id,
            line.product_id,
            product.name || line.product_name,
            line.quantity,
            before,
            next,
            'Order cancellation released reserved stock',
          ],
        )
      }
    } else if (previous.status === 'cancelled' && targetStatus !== 'cancelled') {
      if (inventoryLines.length === 0 || inventoryLines.some((line) => line.product_id === null)) {
        throw new OrderServiceError('لا يمكن إعادة تفعيل الطلب لعدم توفر تفاصيل مخزون موثوقة.', 409)
      }
      if (inventory.size !== productIds.length) {
        throw new OrderServiceError('تعذر إعادة تفعيل الطلب لأن أحد المنتجات لم يعد موجوداً.', 409)
      }

      for (const line of inventoryLines) {
        const productId = line.product_id
        if (!productId) {
          throw new OrderServiceError('لا يمكن إعادة تفعيل الطلب لعدم توفر تفاصيل مخزون موثوقة.', 409)
        }
        const product = inventory.get(productId)
        if (!product) throw new OrderServiceError('أحد المنتجات لم يعد موجوداً.', 409)
        const current = toAvailableStock(product.stock_quantity, product.in_stock)
        if (
          product.is_available === false ||
          product.is_visible === false ||
          product.in_stock === false ||
          current < line.quantity
        ) {
          throw new OrderServiceError('المخزون الحالي لا يسمح بإعادة تفعيل هذا الطلب.', 409)
        }
        const remaining = current - line.quantity
        await client.query(
          `UPDATE public.products
           SET stock_quantity = $2, in_stock = $3, updated_at = now()
           WHERE id = $1`,
          [productId, remaining, remaining > 0],
        )
        await client.query(
          `INSERT INTO public.inventory_movements
             (event_id, order_id, product_id, product_name, movement_type,
              quantity, stock_before, stock_after, note)
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'reservation', $5, $6, $7, $8)`,
          [
            inventoryEventId,
            previous.id,
            line.product_id,
            product.name || line.product_name,
            line.quantity,
            current,
            remaining,
            'Order reactivation reserved stock again',
          ],
        )
      }
    }

    const parsedNotes = parseOrderNotes(previous.notes)
    const customerNotes = nextNotes === undefined
      ? parsedNotes.customerNotes
      : nextNotes.trim() || null
    const storedNotes = parsedNotes.metadata
      ? serializeOrderNotes(parsedNotes.metadata, customerNotes)
      : customerNotes

    const updatedResult = await client.query<OrderRow>(
      `UPDATE public.orders
       SET status = $2, notes = $3, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [orderId, targetStatus, storedNotes],
    )
    const updated = updatedResult.rows[0]
    if (!updated) throw new Error('Order status update returned no row')

    await client.query('COMMIT')
    return { previous, updated }
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}


export interface ExpiredReservationsResult {
  expired_orders: number
  restocked_products: number
  skipped_invalid_orders: number
}

async function deferInvalidReservationForReview(
  client: PoolClient,
  order: Pick<OrderRow, 'id' | 'order_number'>,
  reason: 'invalid_metadata' | 'invalid_quantity' | 'unsafe_stock_value',
  retryAfterMinutes: number,
): Promise<void> {
  // Keep the reservation unchanged, but move updated_at forward so one corrupt
  // record cannot monopolize every scheduler pass. The audit entry tells staff
  // that manual stock reconciliation is required.
  await client.query(
    `UPDATE public.orders
        SET updated_at = now()
      WHERE id = $1
        AND status = 'pending'
        AND payment_status IN ('not_submitted', 'rejected')`,
    [order.id],
  )
  await client.query(
    `INSERT INTO public.admin_activity_log
       (action, entity_type, entity_id, new_data)
     VALUES ('review_order_inventory_reservation', 'order', $1, $2)`,
    [order.id, {
      order_number: order.order_number,
      reason,
      inventory_changed: false,
      retry_after_minutes: retryAfterMinutes,
    }],
  )
}

/**
 * Releases inventory reserved by old unpaid orders.
 * Legacy orders and orders with a currently waiting payment proof are never expired.
 * A rejected proof receives a fresh TTL from updated_at for correction/resubmission.
 */
export async function expireUnpaidOrderReservations(options: {
  ttlMinutes?: number
  limit?: number
} = {}): Promise<ExpiredReservationsResult> {
  const ttlMinutes = options.ttlMinutes ?? 60
  const limit = options.limit ?? 100
  if (!Number.isSafeInteger(ttlMinutes) || ttlMinutes < 15 || ttlMinutes > 1440) {
    throw new OrderServiceError('إعداد مدة حجز المخزون غير صالح.', 500)
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 250) {
    throw new OrderServiceError('حد معالجة الحجوزات غير صالح.', 500)
  }

  const client = await getPool().connect()
  const result: ExpiredReservationsResult = {
    expired_orders: 0,
    restocked_products: 0,
    skipped_invalid_orders: 0,
  }

  try {
    // Process one order per transaction. This keeps row-lock ordering stable
    // across concurrent workers and avoids locking different order batches
    // before competing for the same product rows.
    for (let processed = 0; processed < limit; processed += 1) {
      await client.query('BEGIN')
      try {
        const candidateResult = await client.query<OrderRow>(
          `SELECT *
             FROM public.orders
            WHERE status = 'pending'
              AND payment_status IN ('not_submitted', 'rejected')
              AND updated_at <= now() - ($1::int * interval '1 minute')
              AND notes LIKE 'BOOX_ORDER_V1:%'
            ORDER BY created_at ASC, id ASC
            LIMIT 1
            FOR UPDATE SKIP LOCKED`,
          [ttlMinutes],
        )
        const order = candidateResult.rows[0]
        if (!order) {
          await client.query('COMMIT')
          break
        }

        const metadata = parseOrderNotes(order.notes).metadata
        const inventoryLines = await orderInventoryLines(client, order)
        if (
          inventoryLines.length === 0 ||
          (metadata !== null && metadata.version !== 1)
        ) {
          await deferInvalidReservationForReview(client, order, 'invalid_metadata', ttlMinutes)
          result.skipped_invalid_orders += 1
          await client.query('COMMIT')
          continue
        }

        const quantities = new Map<string, number>()
        const productNames = new Map<string, string>()
        let invalid = false
        for (const item of inventoryLines) {
          // A deleted catalogue product is already gone from stock; its order
          // snapshot remains valid, but there is no inventory row to release.
          if (item.product_id === null) continue
          if (
            !item ||
            typeof item.product_id !== 'string' ||
            !UUID_PATTERN.test(item.product_id) ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1 ||
            item.quantity > MAX_LINE_QUANTITY
          ) {
            invalid = true
            break
          }
          const next = (quantities.get(item.product_id) ?? 0) + item.quantity
          if (next > MAX_LINE_QUANTITY) {
            invalid = true
            break
          }
          quantities.set(item.product_id, next)
          productNames.set(item.product_id, item.product_name)
        }

        if (invalid) {
          await deferInvalidReservationForReview(client, order, 'invalid_quantity', ttlMinutes)
          result.skipped_invalid_orders += 1
          await client.query('COMMIT')
          continue
        }

        const productIds = [...quantities.keys()].sort()
        const inventory = await lockInventoryProducts(client, productIds)
        const stockUpdates: Array<{
          product_id: string
          product_name: string
          quantity: number
          stock_before: number
          stock_after: number
          stock_quantity: number
          in_stock: boolean
        }> = []

        for (const productId of productIds) {
          const product = inventory.get(productId)
          if (!product) continue // Deleted products no longer have an inventory row.

          const currentStock = toAvailableStock(product.stock_quantity, product.in_stock)
          const nextStock = currentStock + (quantities.get(productId) ?? 0)
          if (
            currentStock < 0 ||
            !Number.isSafeInteger(nextStock) ||
            nextStock > 2_147_483_647
          ) {
            invalid = true
            break
          }

          stockUpdates.push({
            product_id: productId,
            product_name: product.name || productNames.get(productId) || 'Deleted product',
            quantity: quantities.get(productId) ?? 0,
            stock_before: currentStock,
            stock_after: nextStock,
            stock_quantity: nextStock,
            in_stock: nextStock > 0,
          })
        }

        if (invalid) {
          await deferInvalidReservationForReview(client, order, 'unsafe_stock_value', ttlMinutes)
          result.skipped_invalid_orders += 1
          await client.query('COMMIT')
          continue
        }

        for (const stock of stockUpdates) {
          await client.query(
            `UPDATE public.products
                SET stock_quantity = $2,
                    in_stock = $3,
                    updated_at = now()
              WHERE id = $1`,
            [stock.product_id, stock.stock_quantity, stock.in_stock],
          )
        }

        const cancelled = await client.query<{ id: string; order_number: string }>(
          `UPDATE public.orders
              SET status = 'cancelled',
                  updated_at = now()
            WHERE id = $1
              AND status = 'pending'
              AND payment_status IN ('not_submitted', 'rejected')
            RETURNING id, order_number`,
          [order.id],
        )
        if (cancelled.rows.length === 0) {
          await client.query('ROLLBACK')
          continue
        }

        const inventoryEventId = randomUUID()
        for (const stock of stockUpdates) {
          await client.query(
            `INSERT INTO public.inventory_movements
               (event_id, order_id, product_id, product_name, movement_type,
                quantity, stock_before, stock_after, note)
             VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'release', $5, $6, $7, $8)`,
            [
              inventoryEventId,
              order.id,
              stock.product_id,
              stock.product_name,
              stock.quantity,
              stock.stock_before,
              stock.stock_after,
              'Unpaid order reservation expired',
            ],
          )
        }

        await client.query(
          `INSERT INTO public.admin_activity_log
             (action, entity_type, entity_id, new_data)
           VALUES ($1, 'order', $2, $3)`,
          [
            'expire_unpaid_order_reservation',
            order.id,
            {
              order_number: order.order_number,
              reason: 'unpaid_reservation_timeout',
              ttl_minutes: ttlMinutes,
              restocked_products: stockUpdates.length,
            },
          ],
        )

        await client.query('COMMIT')
        result.expired_orders += 1
        result.restocked_products += stockUpdates.length
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined)
        throw error
      }
    }

    return result
  } finally {
    client.release()
  }
}
