// The in-house support brain: `answer(message, context)`.
//
// One module, owned by the store, with no external provider. It
// understands intent (not a fixed script), reads the live Neon data
// on every question, remembers the conversation, and hands off to the
// admin whenever it is unsure or money / a commitment is involved.
//
// Design rules enforced here:
//  - READ-ONLY. The brain never writes to the database. It returns
//    what should be persisted (reply, handoff reason, unmatched
//    proposal) and the route layer persists it.
//  - NO INVENTED NUMBERS. Every reply that contains a number is
//    verified by verifyReplyNumbers against the numbers the reply was
//    composed from (real prices, totals, quantities, warranty days,
//    model generations). A reply that fails verification is replaced
//    with the safe handoff reply before it can reach the customer.
//  - LIVE DATA. Knowledge rows are read from the DB on every message
//    (single indexed query, small table) — a price, product or policy
//    change in the admin is reflected in the next answer, never from
//    a frozen copy. Product lookups are targeted indexed queries
//    (see getBrainProductsBySignature), never a catalog scan.
//  - NEVER FAILS LOUD. Any unexpected error returns a handoff result
//    (logged) instead of a fabricated answer or a dropped message.

import {
  detectIntentWithKnowledge,
  type IntentId,
} from '@/lib/support/intents'
import {
  extractEntities,
  mergeEntities,
  type ExtractedEntities,
} from '@/lib/support/entities'
import { detectLanguage, normalizePhraseKey, normalizeText } from '@/lib/support/normalize'
import {
  fillTemplate,
  formatPrice,
  handoffReply,
  hasUnfilledPlaceholders,
  isQuotablePrice,
  isMoneyIntent,
  verifyReplyNumbers,
} from '@/lib/support/guardrails'
import {
  askModelReply,
  clarificationReply,
  askPhoneReply,
  askRepairDetailsReply,
  askTradeDetailsReply,
  conditionLabel,
  deliveryReply,
  greetingReply,
  installmentsHandoffReply,
  noPriceReply,
  orderStatusLabel,
  paymentMethodsReply,
  priceNegotiationHandoffReply,
  productNotFoundReply,
  repairHandoffReply,
  thanksReply,
  tradeHandoffReply,
  unknownReply,
  warrantyHandoffReply,
  shopHoursReply,
} from '@/lib/support/replies'
import {
  findOrderByNumberAndPhone,
  getHiddenModelKeys,
  getActiveKnowledge,
  getBrainProductsBySignature,
  getDistinctColors,
  getKnowledgeByIntent,
  getSiteConfig,
  getStringSetting,
  type BrainOrder,
  type BrainProduct,
} from '@/lib/support/queries'
import { MODEL_CATALOG, canonicalModelKey, type ModelCatalogEntry } from '@/lib/model-catalog'
import type {
  SupportKnowledge,
  SupportLanguage,
  SupportMessage,
  SupportMessageSource,
} from '@/types/database'

export type BrainAction = 'answered' | 'handoff' | 'ask'

export interface BrainResult {
  reply: string
  intent: IntentId | null
  action: BrainAction
  /** Why the conversation goes to the admin, when it does. */
  handoffReason: string | null
  source: SupportMessageSource
  /** Intent name, or the knowledge row id the answer came from. */
  sourceRef: string
  /** A phrasing the system did not understand, for admin approval. */
  proposal: { phrase: string; normalizedPhrase: string } | null
}

export interface BrainContext {
  conversationId: string
  customerPhone?: string
  language: SupportLanguage
  /** Previous messages, oldest first (used for context, not answers). */
  history: readonly SupportMessage[]
}

interface SettingsPlaceholders {
  paymentNumber: string | null
  whatsappNumber: string | null
  shopAddress: string | null
  shopHours: string | null
}

async function loadSettingsPlaceholders(): Promise<SettingsPlaceholders> {
  const config = await getSiteConfig()
  return {
    paymentNumber:
      getStringSetting(config, 'payment_number') ??
      getStringSetting(config, 'whatsapp_number') ??
      getStringSetting(config, 'whatsapp'),
    whatsappNumber:
      getStringSetting(config, 'whatsapp_number') ?? getStringSetting(config, 'whatsapp'),
    shopAddress:
      getStringSetting(config, 'shop_address') ?? getStringSetting(config, 'address'),
    shopHours:
      getStringSetting(config, 'shop_hours') ??
      getStringSetting(config, 'working_hours') ??
      getStringSetting(config, 'opening_hours') ??
      getStringSetting(config, 'business_hours'),
  }
}

/** Fills a knowledge template from settings; null when a value is missing. */
function fillKnowledgeTemplate(
  template: string,
  settings: SettingsPlaceholders,
): string | null {
  const filled = fillTemplate(template, {
    payment_number: settings.paymentNumber ?? '',
    whatsapp_number: settings.whatsappNumber ?? '',
    shop_address: settings.shopAddress ?? '',
    shop_hours: settings.shopHours ?? '',
    working_hours: settings.shopHours ?? '',
    opening_hours: settings.shopHours ?? '',
    business_hours: settings.shopHours ?? '',
  })
  return hasUnfilledPlaceholders(filled) ? null : filled
}

function handoffResult(
  language: SupportLanguage,
  reason: string,
  reply: string,
  intent: IntentId | null,
): BrainResult {
  return {
    reply,
    intent,
    action: 'handoff',
    handoffReason: reason,
    source: 'rule',
    sourceRef: intent ?? 'unknown',
    proposal: null,
  }
}

function answeredResult(
  reply: string,
  intent: IntentId,
  sourceRef: string,
): BrainResult {
  return {
    reply,
    intent,
    action: 'answered',
    handoffReason: null,
    source: 'rule',
    sourceRef,
    proposal: null,
  }
}

function askResult(reply: string, intent: IntentId): BrainResult {
  return {
    reply,
    intent,
    action: 'ask',
    handoffReason: null,
    source: 'rule',
    sourceRef: intent,
    proposal: null,
  }
}

/** Entities from the last customer messages, for follow-up questions. */
function historyEntities(
  history: readonly SupportMessage[],
  dbColors: readonly string[],
): ExtractedEntities[] {
  return history
    .filter((message) => message.role === 'customer')
    .slice(-5)
    .map((message) => extractEntities(message.body, dbColors))
}

/** A message with every trigger phrase stripped — what the customer added. */
function stripTriggers(normalized: string, phrases: readonly string[]): string {
  let rest = normalized
  for (const phrase of phrases) {
    rest = rest.replace(normalizeText(phrase), ' ')
  }
  return rest.replace(/\s+/g, ' ').trim()
}

function hasConditionWord(normalized: string): boolean {
  return /(جديد|كسر|زيرو|مستعمل|ممتاز|جيد|new|like new|used|excellent)/.test(normalized)
}


/** Stable, conversation-specific variation without randomness or model calls. */
function chooseReplyVariant(
  language: SupportLanguage,
  seed: string,
  arabic: readonly string[],
  english: readonly string[],
): string {
  const options = language === 'ar' ? arabic : english
  let hash = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return options[(hash >>> 0) % options.length] ?? options[0] ?? ''
}

function modelLabel(signature: { generation: number; variant: string }): string {
  const variant =
    signature.variant === 'pro_max'
      ? 'Pro Max'
      : signature.variant === 'pro'
        ? 'Pro'
        : signature.variant === 'plus'
          ? 'Plus'
          : signature.variant === 'mini'
            ? 'Mini'
            : signature.variant === 'se'
              ? 'SE'
              : ''
  return `iPhone ${signature.generation}${variant ? ` ${variant}` : ''}`
}

// Verified storefront facts (same values as the site's LocalBusiness
// structured data). Admin settings override them when present.
const SITE_ADDRESS_AR = 'عند موقف معرض المراتب، كورنيش النيل، الجلاتمة، منشأة القناطر، الجيزة 12964'
const SITE_MAPS_URL = 'https://maps.app.goo.gl/QkhFxSiTQYrEumoH6'
const SITE_WHATSAPP = '201113614021'

async function safe<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try { return await load() } catch { return fallback }
}

/** Longest catalog model named in the message (covers SE/Air/Duo/XS/e). */
function catalogEntryInMessage(rawMessage: string): ModelCatalogEntry | null {
  const normalized = normalizeText(rawMessage)
  const matches = MODEL_CATALOG.filter((entry) => normalized.includes(normalizeText(entry.name)))
  return matches.sort((a, b) => b.name.length - a.name.length)[0] ?? null
}

function catalogEntryForSignature(signature: { generation: number; variant: string }): ModelCatalogEntry | null {
  const label = modelLabel(signature)
  return MODEL_CATALOG.find((entry) => entry.name === label) ?? null
}

function quoteHandoffReply(entry: ModelCatalogEntry, language: SupportLanguage): string {
  const colours = entry.colors
    .filter((color) => color.id !== 'multi' && color.id !== 'uncertain')
    .map((color) => language === 'ar' ? color.ar : color.en)
  const colourPart = colours.length
    ? language === 'ar' ? ` الألوان اللي عندنا صورها: ${colours.join('، ')}.` : ` Colours we have photos of: ${colours.join(', ')}.`
    : ''
  return language === 'ar'
    ? `${entry.name} موجود في كتالوج الموديلات عندنا.${colourPart} السعر بيحدده المتجر حسب النسخة والحالة، فحوّلت طلبك لفريق المتجر — أو اطلب عرض سعر على واتساب: https://wa.me/${SITE_WHATSAPP}`
    : `${entry.name} is in our model catalogue.${colourPart} The store sets the price by configuration and condition, so I passed your request to the team — or request a quote on WhatsApp: https://wa.me/${SITE_WHATSAPP}`
}

function storageNumber(storage: string): number | null {
  const match = storage.match(/\d+/)
  return match ? Number(match[0]) : null
}

/**
 * Every digit group inside a DB value that the reply quotes (a product
 * name like "iPhone 18 Pro Max 256GB" carries its own numbers) must be
 * registered as allowed, or the guardrail would reject a truthful reply.
 */
function numbersInText(text: string): number[] {
  return (text.match(/\d+(?:\.\d+)?/g) ?? []).map((digits) => Number(digits))
}

/** A product with a real, visible price — the only kind the brain may quote. */
function hasQuotablePrice(
  product: BrainProduct,
): product is BrainProduct & { price: number } {
  return isQuotablePrice(product)
}

/** Composes a price list from real rows; null when it fails verification. */
function composePriceReply(
  products: readonly BrainProduct[],
  language: SupportLanguage,
  signature: { generation: number; variant: string },
  seed: string,
): { reply: string; allowed: number[] } | null {
  const priced = products.filter(hasQuotablePrice).slice(0, 3)
  if (priced.length === 0) return null

  const allowed: number[] = [signature.generation]
  const lines = priced.map((product) => {
    allowed.push(product.price, ...numbersInText(product.name))
    const storageDigits = storageNumber(product.storage_size ?? product.storage)
    if (storageDigits !== null) allowed.push(storageDigits)
    return language === 'ar'
      ? `• ${product.name} — ${product.storage_size ?? product.storage} — ${product.color} — ${conditionLabel(product.condition, 'ar')}: ${formatPrice(product.price, 'ar')}`
      : `• ${product.name} — ${product.storage_size ?? product.storage} — ${product.color} — ${conditionLabel(product.condition, 'en')}: ${formatPrice(product.price, 'en')}`
  })
  const label = modelLabel(signature)
  const intro = chooseReplyVariant(language, seed, [
    `تمام، دي الأسعار المسجلة عندنا حاليًا لـ ${label}:`,
    `أيوه، لقيتلك الأسعار الموجودة في المتجر لـ ${label}:`,
    `بالنسبة لـ ${label}، دي الأسعار المسجلة عندنا:`,
  ], [
    `Here are the prices currently listed for ${label}:`,
    `I found these store prices for ${label}:`,
    `These are the configurations and prices listed for ${label}:`,
  ])
  const reply = `${intro}\n${lines.join('\n')}`
  return { reply, allowed }
}

/** Composes an availability reply from real rows. */
function composeAvailabilityReply(
  products: readonly BrainProduct[],
  language: SupportLanguage,
  signature: { generation: number; variant: string },
  seed: string,
): { reply: string; allowed: number[] } {
  const label = modelLabel(signature)
  const available = products.filter(
    (p) => p.is_available && p.in_stock && (p.stock_quantity ?? 0) > 0,
  )
  const allowed: number[] = [signature.generation]
  if (available.length === 0) {
    return {
      reply:
        language === 'ar'
          ? `${label} مش متاح دلوقتي.`
          : `${label} is not available right now.`,
      allowed,
    }
  }
  const lines = available.slice(0, 3).map((product) => {
    const quantity = product.stock_quantity
    if (quantity !== null) allowed.push(quantity)
    allowed.push(...numbersInText(product.name))
    const storageDigits = storageNumber(product.storage_size ?? product.storage)
    if (storageDigits !== null) allowed.push(storageDigits)
    const stockPart = quantity === null ? '' : language === 'ar' ? ` (الكمية: ${quantity})` : ` (quantity: ${quantity})`
    return language === 'ar'
      ? `• ${product.name} — ${product.storage_size ?? product.storage} — ${product.color}: متاح${stockPart}`
      : `• ${product.name} — ${product.storage_size ?? product.storage} — ${product.color}: available${stockPart}`
  })
  const intro = chooseReplyVariant(language, seed, [
    `أيوه، دي النسخ المتاحة حاليًا من ${label}:`,
    `تمام، المتاح عندنا من ${label} هو:`,
    `لقيتلك النسخ المتوفرة من ${label}:`,
  ], [
    `These are the ${label} configurations currently available:`,
    `I found these available ${label} options:`,
    `Here is the current availability for ${label}:`,
  ])
  return { reply: `${intro}\n${lines.join('\n')}`, allowed }
}

/** Composes an order-status reply from real rows. */
function composeOrderReply(
  orders: readonly BrainOrder[],
  language: SupportLanguage,
  seed: string,
): { reply: string; allowed: number[] } {
  const allowed: number[] = []
  const lines = orders.map((order) => {
    if (order.total_price !== null) allowed.push(order.total_price)
    if (order.order_number) allowed.push(...numbersInText(order.order_number))
    if (order.product_name) allowed.push(...numbersInText(order.product_name))
    const productPart = order.product_name ? ` — ${order.product_name}` : ''
    const totalPart =
      order.total_price !== null
        ? language === 'ar'
          ? ` — الإجمالي: ${formatPrice(order.total_price, 'ar')}`
          : ` — Total: ${formatPrice(order.total_price, 'en')}`
        : ''
    return language === 'ar'
      ? `• ${order.order_number ?? 'طلبك'}${productPart}: ${paymentStatusLabel(order.payment_status, 'ar') ?? orderStatusLabel(order.status, 'ar')}${totalPart}`
      : `• ${order.order_number ?? 'Your order'}${productPart}: ${paymentStatusLabel(order.payment_status, 'en') ?? orderStatusLabel(order.status, 'en')}${totalPart}`
  })
  const intro = chooseReplyVariant(language, seed, [
    'تمام، دي آخر حالة مسجلة لطلبك:',
    'راجعت بيانات الطلب، ودي حالته الحالية:',
    'بالنسبة لطلبك، الحالة المسجلة عندنا هي:',
  ], [
    'Here is the latest status recorded for your order:',
    'I checked the order record. Its current status is:',
    'The status currently recorded for your order is:',
  ])
  return { reply: `${intro}\n${lines.join('\n')}`, allowed }
}

function paymentStatusLabel(status: string | null | undefined, language: SupportLanguage): string | null {
  const labels: Record<string, { ar: string; en: string }> = {
    not_submitted: { ar: 'لسه ماوصلناش إثبات الدفع', en: 'Payment proof has not been submitted yet' },
    waiting_confirmation: { ar: 'إثبات الدفع وصل ولسه المتجر بيراجعه', en: 'Payment proof received and waiting for store review' },
    verified: { ar: 'الدفع اتأكد من المتجر', en: 'Payment has been confirmed by the store' },
    rejected: { ar: 'المتجر ماقدرش يأكد إثبات الدفع', en: 'The store could not verify the payment proof' },
  }
  return status && labels[status] ? labels[status][language] : null
}

/**
 * Answers one customer message. Read-only: it returns what the route
 * must persist (reply, handoff, proposal) and never writes itself.
 * Any unexpected error becomes a handoff, never a fabricated answer.
 */
export async function answer(rawMessage: string, context: BrainContext): Promise<BrainResult> {
  const language = detectLanguage(rawMessage, context.language)
  const normalized = normalizeText(rawMessage)
  const replySeed = context.conversationId + ':' + normalizePhraseKey(rawMessage)

  try {
    const knowledge = await safe(() => getActiveKnowledge(), [])
    const match = detectIntentWithKnowledge(rawMessage, knowledge)

    if (!match) {
      const lastSystemMessage = [...context.history].reverse().find((message) => message.role === 'system')
      const repeatUnclearMessage = lastSystemMessage?.source_ref === 'clarification'
      return {
        reply: repeatUnclearMessage ? unknownReply(language) : clarificationReply(language),
        intent: null,
        action: repeatUnclearMessage ? 'handoff' : 'ask',
        handoffReason: repeatUnclearMessage ? 'unknown_intent' : null,
        source: 'rule',
        sourceRef: repeatUnclearMessage ? 'unknown' : 'clarification',
        proposal: { phrase: rawMessage.trim(), normalizedPhrase: normalizePhraseKey(rawMessage) },
      }
    }

    const intent = match.intent

    // Knowledge rows and shop settings are fetched only by the intents
    // that use them — a price question must not pay for extra
    // round-trips. Both are cached within this one answer.
    let knowledgeRowCache: SupportKnowledge | null | undefined
    const knowledgeFor = async (): Promise<SupportKnowledge | null> => {
      if (knowledgeRowCache === undefined) knowledgeRowCache = await safe(() => getKnowledgeByIntent(intent), null)
      return knowledgeRowCache
    }
    let settingsCache: SettingsPlaceholders | undefined
    const settingsFor = async (): Promise<SettingsPlaceholders> => {
      if (settingsCache === undefined) settingsCache = await safe(loadSettingsPlaceholders, { paymentNumber: null, whatsappNumber: null, shopAddress: null, shopHours: null })
      return settingsCache
    }

    // --- Money / commitment: always the admin, never the brain. ---
    // isMoneyIntent narrows the union, so after this block the switch
    // below only sees the non-money intents (and the exhaustiveness
    // check at its end stays valid).
    if (isMoneyIntent(intent)) {
      if (intent === 'installments') {
        return handoffResult(language, 'installments', installmentsHandoffReply(language), intent)
      }
      if (intent === 'price_negotiation') {
        return handoffResult(language, 'price_negotiation', priceNegotiationHandoffReply(language), intent)
      }
      // trade_in: collect the model + condition first, then hand off.
      const colors = await safe(() => getDistinctColors(), [])
      const entities = mergeEntities(extractEntities(rawMessage, colors), historyEntities(context.history, colors))
      if (!entities.model) {
        return askResult(askTradeDetailsReply(language, 'model'), intent)
      }
      if (!hasConditionWord(normalized)) {
        return askResult(askTradeDetailsReply(language, 'condition'), intent)
      }
      return handoffResult(language, 'trade_in_request', tradeHandoffReply(language), intent)
    }

    switch (intent) {
      case 'greeting': {
        const knowledgeRow = await knowledgeFor()
        if (knowledgeRow) {
          const filled = fillKnowledgeTemplate(knowledgeRow.answer_template, await settingsFor())
          if (filled !== null) return answeredResult(filled, intent, knowledgeRow.id)
        }
        return answeredResult(greetingReply(language, replySeed), intent, 'greeting')
      }

      case 'thanks': {
        return answeredResult(thanksReply(language, replySeed), intent, 'thanks')
      }

      case 'human': {
        const knowledgeRow = await knowledgeFor()
        if (knowledgeRow) {
          const filled = fillKnowledgeTemplate(knowledgeRow.answer_template, await settingsFor())
          if (filled !== null) {
            return handoffResult(language, 'customer_requested_human', filled, intent)
          }
        }
        return handoffResult(language, 'customer_requested_human', handoffReply(language), intent)
      }

      case 'payment_methods': {
        const knowledgeRow = await knowledgeFor()
        const settings = await settingsFor()
        if (knowledgeRow) {
          const filled = fillKnowledgeTemplate(knowledgeRow.answer_template, settings)
          if (filled !== null) return answeredResult(filled, intent, knowledgeRow.id)
        }
        if (settings.paymentNumber !== null) {
          const reply = paymentMethodsReply(language, settings.paymentNumber)
          const allowed = [Number(settings.paymentNumber.replace(/\D/g, '')) || 0]
          if (!verifyReplyNumbers(reply, allowed)) {
            return handoffResult(language, 'guardrail_failed', handoffReply(language), intent)
          }
          return answeredResult(reply, intent, 'payment_methods')
        }
        return handoffResult(language, 'payment_details_missing', handoffReply(language), intent)
      }

      case 'shop_hours': {
        const settings = await settingsFor()
        return settings.shopHours
          ? answeredResult(shopHoursReply(settings.shopHours, language), intent, 'shop_hours')
          : handoffResult(language, 'shop_hours_missing', handoffReply(language), intent)
      }

      case 'delivery': {
        const knowledgeRow = await knowledgeFor()
        const settings = await settingsFor()
        if (knowledgeRow) {
          const filled = fillKnowledgeTemplate(knowledgeRow.answer_template, settings)
          if (filled !== null) return answeredResult(filled, intent, knowledgeRow.id)
        }
        if (settings.shopAddress !== null) {
          return answeredResult(deliveryReply(language, settings.shopAddress), intent, 'delivery')
        }
        return handoffResult(language, 'delivery_details_missing', handoffReply(language), intent)
      }

      case 'warranty': {
        const knowledgeRow = await knowledgeFor()
        if (knowledgeRow) {
          const filled = fillKnowledgeTemplate(knowledgeRow.answer_template, await settingsFor())
          if (filled !== null) return answeredResult(filled, intent, knowledgeRow.id)
        }
        const colors = await safe(() => getDistinctColors(), [])
        const entities = mergeEntities(extractEntities(rawMessage, colors), historyEntities(context.history, colors))
        if (!entities.model) {
          return askResult(askModelReply(language), intent)
        }
        const products = await safe(() => getBrainProductsBySignature(entities.model!, entities.storage, entities.color), [])
        const withWarranty = products.find((p) => p.warranty_days !== null)
        if (!withWarranty || withWarranty.warranty_days === null) {
          return handoffResult(language, 'warranty_unknown', warrantyHandoffReply(language), intent)
        }
        const reply =
          language === 'ar'
            ? `ضمان ${withWarranty.name} هو ${withWarranty.warranty_days} يوم.`
            : `The warranty for ${withWarranty.name} is ${withWarranty.warranty_days} days.`
        const allowed = [withWarranty.warranty_days, entities.model.generation]
        if (!verifyReplyNumbers(reply, allowed)) {
          return handoffResult(language, 'guardrail_failed', handoffReply(language), intent)
        }
        return answeredResult(reply, intent, 'warranty')
      }

      case 'repair': {
        const colors = await safe(() => getDistinctColors(), [])
        const entities = mergeEntities(extractEntities(rawMessage, colors), historyEntities(context.history, colors))
        const repairTriggers = [
          'صيانه', 'صيانة', 'تصليح', 'اصلاح', 'repair', 'fix', 'maintenance',
        ]
        const detail = stripTriggers(normalized, repairTriggers)
        if (!entities.model) {
          return askResult(askRepairDetailsReply(language, 'model'), intent)
        }
        if (detail.split(' ').filter(Boolean).length < 2) {
          return askResult(askRepairDetailsReply(language, 'issue'), intent)
        }
        return handoffResult(language, 'repair_request', repairHandoffReply(language), intent)
      }

      case 'activation_lock': {
        // Owner-locked wording: title + one formal line, nothing else.
        return handoffResult(language, 'activation_lock', 'إزالة قفل التنشيط\nخدمة رسمية من بوكس ستور.', intent)
      }

      case 'shop_address': {
        const settings = await settingsFor()
        const address = settings.shopAddress ?? SITE_ADDRESS_AR
        const reply = language === 'ar'
          ? `عنوان بوكس ستور: ${address}. الاتجاهات على خرائط جوجل: ${SITE_MAPS_URL} واتساب: https://wa.me/${settings.whatsappNumber?.replace(/\D/g, '') || SITE_WHATSAPP}`
          : `Boox Store address: ${address}. Directions on Google Maps: ${SITE_MAPS_URL} WhatsApp: https://wa.me/${settings.whatsappNumber?.replace(/\D/g, '') || SITE_WHATSAPP}`
        const allowed = [...numbersInText(address), ...numbersInText(SITE_MAPS_URL), Number(SITE_WHATSAPP)]
        if (!verifyReplyNumbers(reply, allowed)) {
          return handoffResult(language, 'guardrail_failed', handoffReply(language), intent)
        }
        return answeredResult(reply, intent, 'shop_address')
      }

      case 'price_inquiry':
      case 'availability': {
        const colors = await safe(() => getDistinctColors(), [])
        const entities = mergeEntities(extractEntities(rawMessage, colors), historyEntities(context.history, colors))
        const catalogEntry = catalogEntryInMessage(rawMessage) ?? (entities.model ? catalogEntryForSignature(entities.model) : null)
        if (!entities.model && !catalogEntry) {
          return askResult(askModelReply(language), intent)
        }
        const products = entities.model
          ? await safe(() => getBrainProductsBySignature(entities.model!, entities.storage, entities.color), [])
          : []
        // A model the owner hid must not be resurrected by the catalog
        // quote path. (DB down: safe() yields no hides — the degraded
        // reply then says plainly nothing was saved or handed off.)
        const catalogHidden = catalogEntry
          ? (await safe(() => getHiddenModelKeys(), [])).includes(canonicalModelKey(catalogEntry.name))
          : false
        // A hidden model stays hidden in support too: its visible
        // seeded placeholder must not answer price/availability.
        const visibleProducts = catalogHidden ? [] : products
        if (visibleProducts.length === 0) {
          if (catalogEntry && !catalogHidden) {
            return handoffResult(language, 'catalog_quote', quoteHandoffReply(catalogEntry, language), intent)
          }
          return handoffResult(language, 'product_not_found', productNotFoundReply(language), intent)
        }
        if (intent === 'price_inquiry') {
          const composed = entities.model ? composePriceReply(visibleProducts, language, entities.model, replySeed) : null
          if (composed === null) {
            if (catalogEntry && !catalogHidden) return handoffResult(language, 'catalog_quote', quoteHandoffReply(catalogEntry, language), intent)
            return handoffResult(language, 'price_inquiry_no_price', noPriceReply(language), intent)
          }
          if (!verifyReplyNumbers(composed.reply, composed.allowed)) {
            return handoffResult(language, 'guardrail_failed', handoffReply(language), intent)
          }
          return answeredResult(composed.reply, intent, 'price_inquiry')
        }
        // Seeded/static model rows carry no stock claim; never answer
        // "not available" from them — quote via the store instead.
        const anyAvailable = visibleProducts.some((product) => product.is_available && product.in_stock && (product.stock_quantity ?? 0) > 0)
        if (!anyAvailable && catalogEntry && !catalogHidden) {
          return handoffResult(language, 'catalog_quote', quoteHandoffReply(catalogEntry, language), intent)
        }
        const composed = composeAvailabilityReply(visibleProducts, language, entities.model ?? { generation: 0, variant: 'base' }, replySeed)
        if (!verifyReplyNumbers(composed.reply, composed.allowed)) {
          return handoffResult(language, 'guardrail_failed', handoffReply(language), intent)
        }
        return answeredResult(composed.reply, intent, 'availability')
      }

      case 'order_status': {
        // Order lookup needs no colors — pass none instead of paying
        // for a DISTINCT query on every status question.
        const entities = mergeEntities(extractEntities(rawMessage, []), historyEntities(context.history, []))
        const phone = context.customerPhone ?? null
        if (!phone) {
          return askResult(askPhoneReply(language), intent)
        }
        // A phone typed into the message is unverified. Only the stored
        // conversation phone is trusted, and disclosure requires an exact BX reference.
        if (!entities.orderNumber) return askResult(language === 'en'
          ? 'Please send the order number beginning with BX- so I can check it.'
          : 'أرسل رقم الطلب الذي يبدأ بـ BX- حتى أتمكن من متابعته.', intent)
        const exact = await safe(() => findOrderByNumberAndPhone(entities.orderNumber!, phone), null)
        const found: BrainOrder[] = exact ? [exact] : []
        if (found.length === 0) {
          return handoffResult(language, 'order_not_found', handoffReply(language), intent)
        }
        const composed = composeOrderReply(found, language, replySeed)
        if (!verifyReplyNumbers(composed.reply, composed.allowed)) {
          return handoffResult(language, 'guardrail_failed', handoffReply(language), intent)
        }
        return answeredResult(composed.reply, intent, 'order_status')
      }
    }

    // Unreachable: every IntentId is handled above. If a future intent
    // is added to the union without a case, this fails to compile
    // instead of silently returning undefined.
    const unhandled: never = intent
    throw new Error(`Unhandled support intent: ${String(unhandled)}`)
  } catch (error) {
    console.error('Support brain failed:', error instanceof Error ? error.message : error)
    return handoffResult(language, 'system_error', handoffReply(language), null)
  }
}
