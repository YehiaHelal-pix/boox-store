// Intent definitions for the in-house support brain.
//
// An intent is a set of weighted trigger phrases in Egyptian, Gulf,
// Levantine and Modern Standard Arabic plus English. Weights are
// explicit: a distinctive phrase ("بكام", "فودافون كاش") scores higher
// than a common word ("سعر", "كام") that can appear inside other
// questions. Matching runs on normalized text (see normalize.ts), so
// one trigger covers every dialect spelling and both digit systems.
//
// Scoring: the score of an intent is the sum of the weights of its
// triggers found in the message. The brain takes the highest score;
// below the threshold the message is "unknown" and is recorded as a
// proposal for the admin instead of guessed at.

import { containsPhrase, normalizeText } from './normalize'

export type IntentId =
  | 'greeting'
  | 'thanks'
  | 'price_inquiry'
  | 'price_negotiation'
  | 'availability'
  | 'order_status'
  | 'repair'
  | 'trade_in'
  | 'installments'
  | 'delivery'
  | 'warranty'
  | 'payment_methods'
  | 'shop_hours'
  | 'human'
  | 'activation_lock'
  | 'shop_address'

export interface IntentTrigger {
  /** Phrasing as the customer writes it; normalized before matching. */
  phrase: string
  /** Higher = more distinctive for this intent. */
  weight: number
}

export interface IntentDefinition {
  id: IntentId
  triggers: IntentTrigger[]
}

function t(phrase: string, weight: number): IntentTrigger {
  return { phrase, weight }
}

export const INTENT_DEFINITIONS: readonly IntentDefinition[] = [
  {
    id: 'greeting',
    triggers: [
      t('السلام عليكم', 3),
      t('مساء الخير', 3),
      t('صباح الخير', 3),
      t('اهلا', 3),
      t('مرحبا', 3),
      t('هاي', 2),
      t('hello', 3),
      t('hi', 2),
      t('good morning', 3),
      t('good evening', 3),
      t('good afternoon', 3),
      t('يا هلا', 3),
      t('اهلا بيك', 3),
      t('ازيك', 3),
      t('ازيكم', 3),
      t('عامل ايه', 3),
      t('عاملين ايه', 3),
      t('صباح الفل', 3),
      t('مساء الفل', 3),
    ],
  },
  {
    id: 'thanks',
    triggers: [
      t('شكرا', 3),
      t('متشكر', 3),
      t('تسلم', 2),
      t('thanks', 3),
      t('thank you', 3),
      t('thx', 2),
      t('تسلم ايدك', 3),
      t('ربنا يكرمك', 3),
      t('كتر خيرك', 3),
      t('ميرسي', 3),
    ],
  },
  {
    id: 'price_inquiry',
    triggers: [
      t('بكام', 4),
      t('كم سعره', 4),
      t('كم سعر', 4),
      t('بكم', 3),
      t('سعره كام', 4),
      t('السعر كام', 4),
      t('عايز اعرف السعر', 4),
      t('اطلب عرض سعر', 4),
      t('عرض سعر', 3),
      t('سعر', 2),
      t('الاسعار', 2),
      t('how much', 4),
      t('what is the price', 4),
      t('price', 3),
      t('how much is', 3),
      t('cost', 2),
      t('عامل كام', 4),
      t('يعمل كام', 4),
      t('سعره ايه', 4),
      t('عاوز اعرف سعره', 4),
      t('بكام ده', 4),
      t('بكام الجهاز', 4),
      t('سعره ايه', 4),
      t('مطلوب كام', 3),
      t('how much for', 4),
      t('price please', 4),
      t('what does it cost', 4),
    ],
  },
  {
    id: 'price_negotiation',
    triggers: [
      t('كام اخره', 4),
      t('اخر سعر', 4),
      t('اخره كام', 4),
      t('فيه خصم', 4),
      t('ممكن خصم', 4),
      t('تنزل شوية', 4),
      t('فصال', 3),
      t('best price', 4),
      t('final price', 4),
      t('any discount', 4),
      t('can you discount', 4),
      t('discount', 3),
    ],
  },
  {
    id: 'availability',
    triggers: [
      t('متاح', 3),
      t('متوفر', 3),
      t('موجود', 3),
      t('هل الجهاز موجود', 4),
      t('في مخزون', 3),
      t('عندكم', 2),
      t('متوفر عندكم', 4),
      t('available', 3),
      t('in stock', 4),
      t('do you have', 3),
      t('is it available', 4),
      t('فيه منه', 3),
      t('عندكم منه', 4),
      t('لسه موجود', 4),
      t('لسه متوفر', 4),
      t('موجود دلوقتي', 4),
      t('في منه', 3),
      t('متاح دلوقتي', 4),
      t('موجود منه لون', 3),
    ],
  },
  {
    id: 'order_status',
    triggers: [
      t('حاله الطلب', 4),
      t('حالة الطلب', 4),
      t('طلبي', 3),
      t('فين طلبي', 4),
      t('الطلب وصل فين', 4),
      t('الشحن وصل فين', 4),
      t('وصل الطلب', 3),
      t('تتبع الطلب', 4),
      t('طلبت', 2),
      t('order status', 4),
      t('my order', 3),
      t('where is my order', 4),
      t('track my order', 4),
      t('track order', 3),
    ],
  },
  {
    id: 'repair',
    triggers: [
      t('صيانه', 4),
      t('صيانة', 4),
      t('تصليح', 4),
      t('الشاشه مكسوره', 4),
      t('الشاشة مكسورة', 4),
      t('الجهاز بايظ', 3),
      t('عايز اصلح', 4),
      t('اصلاح', 3),
      t('repair', 4),
      t('fix', 3),
      t('broken screen', 4),
      t('maintenance', 3),
      t('مش شغال', 4),
      t('مش بيفتح', 4),
      t('الشاشه اتكسرت', 4),
      t('البطاريه بتخلص', 4),
      t('اللمس مش شغال', 4),
      t('عايز صيانه', 4),
      t('التليفون بايظ', 3),
    ],
  },
  {
    id: 'trade_in',
    triggers: [
      t('استبدال', 4),
      t('ابدل', 3),
      t('بدل', 3),
      t('عايز ابدل جهازي', 4),
      t('trade in', 4),
      t('trade-in', 4),
      t('exchange', 3),
      t('swap', 3),
    ],
  },
  {
    id: 'installments',
    triggers: [
      t('تقسيط', 4),
      t('قسط', 3),
      t('اقساط', 4),
      t('عايز اقسط', 4),
      t('installment', 4),
      t('installments', 4),
      t('pay in installments', 4),
      t('on installment', 3),
    ],
  },
  {
    id: 'delivery',
    triggers: [
      t('التوصيل', 4),
      t('توصيل', 3),
      t('الشحن', 3),
      t('بتوصلوا', 3),
      t('توصل', 3),
      t('delivery', 4),
      t('shipping', 3),
      t('do you deliver', 4),
    ],
  },
  {
    id: 'warranty',
    triggers: [
      t('الضمان', 4),
      t('ضمان', 3),
      t('warranty', 4),
      t('guarantee', 3),
    ],
  },
  {
    id: 'payment_methods',
    triggers: [
      t('طرق الدفع', 4),
      t('ادفع ازاي', 4),
      t('فودافون كاش', 4),
      t('انستا باي', 4),
      t('انستاباي', 4),
      t('الدفع', 3),
      t('payment', 3),
      t('how to pay', 4),
      t('vodafone cash', 4),
      t('instapay', 4),
      t('cash', 2),
    ],
  },
  {
    id: 'shop_hours',
    triggers: [
      t('مواعيد العمل', 4), t('مواعيد المحل', 4), t('المحل فاتح', 3),
      t('بتفتحوا امتى', 4), t('بتقفلوا امتى', 4), t('ساعات العمل', 4),
      t('opening hours', 4), t('business hours', 4), t('store hours', 4),
      t('when are you open', 4), t('what time do you close', 4),
    ],
  },
  {
    id: 'activation_lock',
    triggers: [
      t('قفل التنشيط', 5), t('قفل ايكلاود', 5), t('قفل الايكلاود', 5),
      t('activation lock', 5), t('icloud lock', 5), t('locked to owner', 5),
      t('ازالة قفل', 4), t('إزالة قفل', 4),
    ],
  },
  {
    id: 'shop_address',
    triggers: [
      t('عنوان المحل', 5), t('العنوان فين', 4), t('فين المحل', 4),
      t('مكان المحل', 4), t('عنوانكم', 4), t('اللوكيشن', 3),
      t('shop address', 5), t('store address', 5), t('where are you located', 4),
      t('your location', 4),
    ],
  },
  {
    id: 'human',
    triggers: [
      t('عايز اكلم حد', 4),
      t('عايز حد', 3),
      t('موظف', 3),
      t('حد يرد', 3),
      t('كلم الاداره', 4),
      t('عايز انسان', 4),
      t('human', 4),
      t('agent', 3),
      t('talk to someone', 4),
      t('talk to a human', 4),
      t('عايز اكلم موظف', 4),
      t('عاوز اكلم حد', 4),
      t('وصلني بموظف', 4),
      t('عايز حد من المحل', 4),
      t('حد من المبيعات', 3),
      t('ممكن حد يكلمني', 4),
      t('كلموني', 3),
      t('اكلم خدمه العملاء', 4),
      t('موظف حقيقي', 4),
      t('customer service', 3),
      t('support', 2),
    ],
  },
]

/** Runtime guard: a knowledge row's intent is a DB string — only the
 *  known v1 intents are usable. Unknown values are skipped, never cast. */
export function isIntentId(value: string): value is IntentId {
  return INTENT_DEFINITIONS.some((definition) => definition.id === value)
}
export const INTENT_SCORE_THRESHOLD = 2

export interface IntentMatch {
  intent: IntentId
  score: number
}

/**
 * Scores every intent against the normalized message and returns the
 * best one, or null when nothing reaches the threshold. Ties resolve
 * in definition order, which lists the more specific intents first.
 */
export function detectIntent(rawMessage: string): IntentMatch | null {
  const normalized = normalizeText(rawMessage)
  if (!normalized) return null

  // Negotiation is a money decision, so an explicit bargaining phrase
  // outranks generic "price" words that may also occur in the same turn.
  const negotiation = INTENT_DEFINITIONS.find((definition) => definition.id === 'price_negotiation')
  const negotiationTrigger = negotiation?.triggers.find((trigger) => containsPhrase(rawMessage, trigger.phrase))
  if (negotiation && negotiationTrigger) {
    return { intent: 'price_negotiation', score: negotiationTrigger.weight + 10 }
  }

  let best: IntentMatch | null = null

  for (const definition of INTENT_DEFINITIONS) {
    let score = 0
    for (const trigger of definition.triggers) {
      if (containsPhrase(rawMessage, trigger.phrase)) {
        score += trigger.weight
      }
    }
    if (score > 0 && (best === null || score > best.score)) {
      best = { intent: definition.id, score }
    }
  }

  if (!best || best.score < INTENT_SCORE_THRESHOLD) return null
  return best
}

/**
 * Admin knowledge rows add their own trigger phrases to the same
 * scoring. A knowledge row's intent wins over the built-in triggers
 * when its phrases match, because the admin's wording is the source
 * of truth for the shop.
 */
export function detectIntentWithKnowledge(
  rawMessage: string,
  knowledgeTriggers: ReadonlyArray<{ intent: string; trigger_phrases: string[] }>,
): IntentMatch | null {
  const builtIn = detectIntent(rawMessage)
  const normalized = normalizeText(rawMessage)
  if (!normalized) return null

  let bestKnowledge: IntentMatch | null = null
  for (const row of knowledgeTriggers) {
    if (!isIntentId(row.intent)) continue
    let score = 0
    for (const phrase of row.trigger_phrases) {
      if (phrase.trim() && containsPhrase(rawMessage, phrase)) {
        score += 3
      }
    }
    if (score > 0 && (bestKnowledge === null || score > bestKnowledge.score)) {
      bestKnowledge = { intent: row.intent, score }
    }
  }

  if (bestKnowledge && (!builtIn || bestKnowledge.score >= builtIn.score)) {
    return bestKnowledge
  }
  return builtIn
}
