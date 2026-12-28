import { query, queryOne } from '@/lib/db';
import type { ProductRow, SupportConversation, SupportMessage, SupportConversationStatus } from '@/types/database';
import { normalizeEgyptianPhone } from '@/lib/phone';
export { normalizeEgyptianPhone } from '@/lib/phone';

export interface CustomerProfile {
  email: string;
  phone: string;
}

export async function getCustomerProfile(email: string): Promise<CustomerProfile | null> {
  return queryOne<CustomerProfile>(
    'SELECT email, phone FROM public.customer_profiles WHERE email = $1 LIMIT 1',
    [email],
  );
}

export interface ProductListOptions {
  limit?: number;
  cursor?: string;
}

function decodeProductCursor(cursor: string | undefined): [number, string, string] | null {
  if (!cursor) return null;
  try {
    const decoded: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (Array.isArray(decoded) && typeof decoded[0] === 'number' && typeof decoded[1] === 'string' && typeof decoded[2] === 'string') {
      const parsedDate = new Date(decoded[1]);
      if (Number.isInteger(decoded[0]) && !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString() === decoded[1] && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(decoded[2])) return [decoded[0], decoded[1], decoded[2]];
    }
  } catch { /* Invalid input is rejected below. */ }
  throw new TypeError('Invalid product cursor.');
}

export function makeProductCursor(product: Pick<ProductRow, 'display_order' | 'created_at' | 'id'>): string {
  return Buffer.from(JSON.stringify([product.display_order, product.created_at.toISOString(), product.id])).toString('base64url');
}

/** Checks whether this customer may submit or resubmit payment proof. */
export async function canSubmitPaymentProof(orderNumber: string, phone: string): Promise<boolean> {
  const customerPhone = normalizeEgyptianPhone(phone);
  if (!/^BX-\d{4}$/.test(orderNumber) || !customerPhone) return false;
  const rows = await query<{ allowed: number }>(
    `SELECT 1 AS allowed
       FROM public.orders
      WHERE order_number = $1
        AND customer_phone = $2
        AND payment_status IN ('not_submitted', 'rejected')
      LIMIT 1`,
    [orderNumber, customerPhone],
  );
  return rows.length > 0;
}

/** Public catalog query. Cursor pagination keeps responses bounded as stock grows. */
export async function getVisibleProducts({ limit = 24, cursor }: ProductListOptions = {}) {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
  const cursorParts = decodeProductCursor(cursor);
  return query<ProductRow>(
    `SELECT id, name, name_ar, slug, model, condition, image_url, price::text,
            price_on_inquiry, price_hidden, is_available, is_visible, has_tax, show_tax_value, is_tax_exempt, tax_value::text,
            display_order, created_at, updated_at
       FROM public.products
      WHERE is_visible = TRUE
        AND ($1::integer IS NULL OR (display_order, created_at, id) > ($1::integer, $2::timestamptz, $3::uuid))
      ORDER BY display_order ASC, created_at ASC, id ASC
      LIMIT $4`,
    [cursorParts?.[0] ?? null, cursorParts?.[1] ?? null, cursorParts?.[2] ?? null, safeLimit],
  );
}

export interface PaymentSubmission {
  orderNumber: string;
  customerPhone: string;
  transactionReference: string;
  receiptUrl: string;
}

/** Records transfer proof; the order remains awaiting owner confirmation. */
export async function submitPaymentProof(input: PaymentSubmission) {
  const transactionReference = input.transactionReference.trim();
  if (transactionReference.length < 1 || transactionReference.length > 200) {
    throw new Error('Transaction reference must contain 1 to 200 characters.');
  }
  if (!/^BX-\d{4}$/.test(input.orderNumber) || input.receiptUrl.length > 2048) {
    throw new Error('Invalid payment proof details.');
  }
  const customerPhone = normalizeEgyptianPhone(input.customerPhone);
  if (!customerPhone) throw new Error('Invalid customer phone.');
  const rows = await query<{ order_number: string; payment_status: string }>(
    `UPDATE public.orders
        SET payment_status = 'waiting_confirmation',
            payment_transaction_reference = $2,
            payment_receipt_url = $3,
            payment_rejection_reason = NULL,
            payment_verified_by = NULL,
            payment_verified_at = NULL,
            updated_at = now()
      WHERE order_number = $1
        AND payment_status IN ('not_submitted', 'rejected')
        AND customer_phone = $4
      RETURNING order_number, payment_status`,
    [input.orderNumber, transactionReference, input.receiptUrl, customerPhone],
  );
  return rows[0] ?? null;
}

export interface PaymentReceiptReference {
  payment_status: string;
  payment_receipt_url: string | null;
}

/**
 * Read-only re-check of the receipt linked to an order, by order number +
 * customer phone. Used after an ambiguous submitPaymentProof failure: the
 * UPDATE may have committed before the connection/response failed, in which
 * case the row already references the stored blob and the blob must be kept.
 * Invalid identifiers throw rather than returning null, so a caller deciding
 * whether deletion is safe treats "cannot determine" differently from
 * "row does not reference the blob".
 */
export async function getPaymentReceiptReference(
  orderNumber: string,
  phone: string,
): Promise<PaymentReceiptReference | null> {
  const customerPhone = normalizeEgyptianPhone(phone);
  if (!/^BX-\d{4}$/.test(orderNumber) || !customerPhone) {
    throw new Error('Invalid payment proof details.');
  }
  return queryOne<PaymentReceiptReference>(
    `SELECT payment_status, payment_receipt_url
       FROM public.orders
      WHERE order_number = $1 AND customer_phone = $2
      LIMIT 1`,
    [orderNumber, customerPhone],
  );
}

/** Lean customer tracking response; never exposes internal order notes. */
export async function getPaymentTracking(orderNumber: string, customerPhone: string) {
  const normalizedPhone = normalizeEgyptianPhone(customerPhone);
  if (!/^BX-\d{4}$/.test(orderNumber) || !normalizedPhone) return null;
  const rows = await query<{
    order_number: string;
    payment_status: 'not_submitted' | 'waiting_confirmation' | 'verified' | 'rejected';
    payment_rejection_reason: string | null;
    updated_at: Date;
  }>(
    `SELECT order_number, payment_status, payment_rejection_reason, updated_at
       FROM public.orders WHERE order_number = $1 AND customer_phone = $2 LIMIT 1`,
    [orderNumber, normalizedPhone],
  );
  return rows[0] ?? null;
}

export async function startSupportConversation(phone: string, name?: string): Promise<SupportConversation> {
  const normalizedPhone = normalizeEgyptianPhone(phone);
  if (!normalizedPhone) throw new TypeError('Invalid customer phone.');
  const customerName = name?.trim().slice(0, 120) || null;
  const existing = await queryOne<SupportConversation>(
    `SELECT * FROM public.support_conversations WHERE customer_phone = $1 AND status IN ('active','handed_off') ORDER BY updated_at DESC LIMIT 1`,
    [normalizedPhone],
  );
  if (existing) return existing;
  return (await queryOne<SupportConversation>(
    `INSERT INTO public.support_conversations (customer_phone, customer_name) VALUES ($1,$2) RETURNING *`,
    [normalizedPhone, customerName],
  ))!;
}

export async function getOwnedSupportConversation(id: string, phone: string): Promise<SupportConversation | null> {
  const normalizedPhone = normalizeEgyptianPhone(phone);
  if (!normalizedPhone) return null;
  return queryOne<SupportConversation>(
    'SELECT * FROM public.support_conversations WHERE id=$1 AND customer_phone=$2 LIMIT 1',
    [id, normalizedPhone],
  );
}

interface KnowledgeRow { trigger_phrases: string[]; answer_template: string }
interface SettingValue { value: unknown }
interface AvailabilityRow { name: string; name_ar: string | null; is_available: boolean }

function includesAny(text: string, phrases: readonly string[]): boolean {
  const normalized = text.toLocaleLowerCase('ar-EG');
  return phrases.some((phrase) => phrase.trim() && normalized.includes(phrase.toLocaleLowerCase('ar-EG')));
}

async function supportRuleReply(body: string, phone: string): Promise<{ body: string; handoff: boolean }> {
  const orderNumber = body.match(/\bBX-\d{4}\b/i)?.[0]?.toUpperCase();
  if (orderNumber) {
    const tracking = await getPaymentTracking(orderNumber, phone);
    if (!tracking) return { body: 'لم يتم العثور على هذا الطلب المرتبط برقم هاتفك.', handoff: false };
    const states: Record<typeof tracking.payment_status, string> = {
      not_submitted: 'لم يتم إرسال إثبات الدفع بعد.',
      waiting_confirmation: 'بانتظار تأكيد الدفع من المتجر.',
      verified: 'تم تأكيد الدفع من المتجر.',
      rejected: `تعذّر تأكيد التحويل.${tracking.payment_rejection_reason ? ` السبب: ${tracking.payment_rejection_reason}` : ''}`,
    };
    return { body: `حالة الطلب ${orderNumber}: ${states[tracking.payment_status]}`, handoff: false };
  }

  const knowledge = await query<KnowledgeRow>(
    'SELECT trigger_phrases, answer_template FROM public.support_knowledge WHERE is_active=TRUE ORDER BY created_at,id',
  );
  const match = knowledge.find((row) => includesAny(body, row.trigger_phrases));
  if (match) return { body: match.answer_template, handoff: false };

  if (includesAny(body, ['السلام عليكم', 'أهلا', 'أهلًا', 'مرحبا', 'هاي', 'hello', 'hi'])) {
    return { body: 'أهلاً بيك في بوكس ستور. اكتب استفسارك وسأساعدك.', handoff: false };
  }
  if (includesAny(body, ['مواعيد', 'ساعات العمل', 'مفتوح', 'الاستلام', 'pickup', 'hours'])) {
    const setting = await queryOne<SettingValue>("SELECT value FROM public.site_settings WHERE key ILIKE '%hour%' ORDER BY key LIMIT 1");
    const value = setting?.value;
    const hours = typeof value === 'string' ? value : value && typeof value === 'object' && 'display' in value && typeof value.display === 'string' ? value.display : null;
    return { body: hours ? `مواعيد المتجر: ${hours}` : 'الاستلام متاح على مدار 24 ساعة مثل المتجر.', handoff: false };
  }
  if (includesAny(body, ['دفع', 'فودافون', 'انستا باي', 'instapay', 'vodafone', 'payment'])) {
    return { body: 'الدفع عن طريق فودافون كاش أو InstaPay على 01113614021. أرسل مرجع العملية وصورة الإيصال، وسيظل الطلب بانتظار تأكيد الدفع من المتجر.', handoff: false };
  }
  if (includesAny(body, ['متاح', 'موجود', 'availability', 'available', 'مخزون'])) {
    const product = await queryOne<AvailabilityRow>(
      'SELECT name,name_ar,is_available FROM public.products WHERE is_visible=TRUE AND (position(lower(name) in lower($1)) > 0 OR (name_ar IS NOT NULL AND position(lower(name_ar) in lower($1)) > 0)) ORDER BY display_order,created_at LIMIT 1',
      [body],
    );
    if (product?.is_available) return { body: `بحسب بيانات المتجر، ${product.name_ar ?? product.name} متاح حالياً.`, handoff: false };
    if (product) return { body: 'بحسب بيانات المتجر، المنتج غير متاح حالياً. يمكنك طلب تنبيه عند توفره من صفحة المنتج.', handoff: false };
    return { body: 'اكتب اسم المنتج أو موديله لأتحقق من بيانات المتجر.', handoff: false };
  }
  if (includesAny(body, ['سعر', 'بكام', 'price', 'تكلفة'])) {
    return { body: 'السعر الذي يظهر في صفحة المنتج هو السعر الذي حدده المتجر. إذا لم يظهر سعر، سيرد فريق المتجر بعرض السعر.', handoff: false };
  }
  return { body: 'لا أملك معلومة مؤكدة عن هذا الاستفسار. سيتابع معك أحد أفراد فريق المتجر عبر هذه المحادثة.', handoff: true };
}

export interface SupportSendResult { customerMessage: SupportMessage; reply: SupportMessage | null; status: SupportConversationStatus }

export async function sendSupportMessage(id: string, phone: string, body: string): Promise<SupportSendResult | null> {
  const conversation = await getOwnedSupportConversation(id, phone);
  if (!conversation) return null;
  if (conversation.status === 'closed') throw new Error('SUPPORT_CLOSED');
  const messageBody = body.trim();
  const customerMessage = await queryOne<SupportMessage>(
    "INSERT INTO public.support_messages (conversation_id,role,source,body) VALUES ($1,'customer','customer',$2) RETURNING *",
    [id, messageBody],
  );
  let reply: SupportMessage | null = null;
  let status: SupportConversationStatus = conversation.status;
  if (conversation.status === 'active') {
    const outcome = await supportRuleReply(messageBody, conversation.customer_phone);
    reply = await queryOne<SupportMessage>(
      "INSERT INTO public.support_messages (conversation_id,role,source,body) VALUES ($1,'system','rule',$2) RETURNING *",
      [id, outcome.body],
    );
    if (outcome.handoff) {
      await queryOne("INSERT INTO public.support_handoffs (conversation_id,reason) VALUES ($1,'no_answer') RETURNING id", [id]);
      const changed = await queryOne<SupportConversation>("UPDATE public.support_conversations SET status='handed_off' WHERE id=$1 RETURNING *", [id]);
      status = changed?.status ?? 'handed_off';
    }
  }
  return { customerMessage: customerMessage!, reply, status };
}

export async function pollSupportMessages(id: string, phone: string, after?: string): Promise<{ messages: SupportMessage[]; status: SupportConversationStatus } | null> {
  const conversation = await getOwnedSupportConversation(id, phone);
  if (!conversation) return null;
  const messages = after
    ? await query<SupportMessage>('SELECT * FROM public.support_messages WHERE conversation_id=$1 AND (created_at,id) > ($2::timestamptz,$3::uuid) ORDER BY created_at,id LIMIT 100', [id, ...decodeMessageCursor(after)])
    : await query<SupportMessage>('SELECT * FROM public.support_messages WHERE conversation_id=$1 ORDER BY created_at DESC,id DESC LIMIT 50', [id]).then((rows) => rows.reverse());
  return { messages, status: conversation.status };
}

function decodeMessageCursor(cursor: string): [string, string] {
  const decoded: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  if (!Array.isArray(decoded) || typeof decoded[0] !== 'string' || typeof decoded[1] !== 'string' || Number.isNaN(Date.parse(decoded[0])) || !/^[0-9a-f-]{36}$/i.test(decoded[1])) throw new TypeError('Invalid message cursor.');
  return [decoded[0], decoded[1]];
}

export function makeSupportMessageCursor(message: Pick<SupportMessage, 'created_at' | 'id'>): string {
  return Buffer.from(JSON.stringify([message.created_at.toISOString(), message.id])).toString('base64url');
}
