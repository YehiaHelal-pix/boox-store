// Built-in bilingual replies for the in-house support brain.
//
// These are the only words the brain can say on its own. Every reply
// here is static copy — no price, no stock level, no date, no promise
// — so it can never contradict the live store data. Anything that
// depends on data (a price, an order status, a stock state) is
// composed in brain.ts from DB rows, never from this file.
//
// Language follows the customer's message (see detectLanguage).

import type { SupportLanguage } from '@/types/database'

type Lang = SupportLanguage

/** Picks the Arabic or English copy for the customer's language. */
export function pick(lang: Lang, ar: string, en: string): string {
  return lang === 'ar' ? ar : en
}

export function greetingReply(lang: Lang): string {
  return pick(
    lang,
    'أهلاً بيك في بوكس ستور، أقدر أساعدك إزاي؟ اسألني عن سعر جهاز، توفره، حالة طلبك، أو أي خدمة من خدماتنا.',
    'Welcome to Boox Store. How can I help? You can ask me about a device price, availability of a color and storage, your order status, or repair, installments and delivery.',
  )
}

export function thanksReply(lang: Lang): string {
  return pick(
    lang,
    'العفو، تحت أمرك. لو حابب تسأل عن حاجة تانية أنا معاك.',
    "You're welcome. If you need anything else, I'm here.",
  )
}

export function askPhoneReply(lang: Lang): string {
  return pick(
    lang,
    'علشان أتابع طلبك، ابعتلي رقم التليفون اللي سجلت بيه الطلب ورقم الطلب اللي بيبدأ بـ BX- لو معاك.',
    'To check your order, please send the phone number you used for the order.',
  )
}

export function askModelReply(lang: Lang): string {
  return pick(
    lang,
    'بتسأل عن أنهي موديل؟ اكتب اسمه، ولو محدد مساحة أو لون قولي عليهم كمان.',
    'Which model are you asking about? Write it like "iPhone 18 Pro Max", with storage and color if you like.',
  )
}

export function askRepairDetailsReply(lang: Lang, missing: 'model' | 'issue'): string {
  if (missing === 'model') {
    return pick(
      lang,
      'قولي موديل الجهاز اللي محتاج صيانة، والمشكلة اللي فيه.',
      'Tell me the device model that needs repair, and what is wrong with it.',
    )
  }
  return pick(
    lang,
    'تمام، والمشكلة اللي في الجهاز إيه بالظبط؟',
    'Got it — and what exactly is wrong with the device?',
  )
}

export function askTradeDetailsReply(lang: Lang, missing: 'model' | 'condition'): string {
  if (missing === 'model') {
    return pick(
      lang,
      'عايز تبدل جهاز إيه؟ قولي موديل جهازك وحالته والبطارية لو تعرفها.',
      'Which device do you want to trade in? Tell me your device model, its condition, and the battery health if you know it.',
    )
  }
  return pick(
    lang,
    'وحالة جهازك إيه؟ جديد، كسر زيرو، ولا مستعمل؟',
    'And what is your device condition? New, like-new, or used?',
  )
}

export function productNotFoundReply(lang: Lang): string {
  return pick(
    lang,
    'مش قادر ألاقي الموديل ده في بيانات المتجر. وصلت سؤالك لفريق المتجر بكل تفاصيله علشان يراجعوه ويردوا عليك.',
    "I couldn't find this model in the store listings. I've passed your question to the store team so they can check it and get back to you.",
  )
}

export function noOrdersReply(lang: Lang): string {
  return pick(
    lang,
    'مش لاقي طلب بالبيانات دي. اتأكد من رقم التليفون أو رقم الطلب اللي بيبدأ بـ BX-، ووصلت سؤالك لفريق المتجر علشان يراجعوه.',
    "I couldn't find an order with those details. Please double-check the phone or BX reference; I've passed your question to the store team to review.",
  )
}

export function noPriceReply(lang: Lang): string {
  return pick(
    lang,
    'السعر مش ظاهر عندي دلوقتي، فحوّلت سؤالك لفريق المتجر علشان يراجعوا السعر المسجل ويردوا عليك.',
    'The price of this device is set by the store team. I have passed your request to them, and they will send you the price shortly.',
  )
}

export function unknownReply(lang: Lang): string {
  return pick(
    lang,
    'معلش، مش قادر أحدد الإجابة من المعلومات المتاحة. وصلت المحادثة لفريق المتجر بكل اللي اتقال علشان يراجعوها ويردوا عليك.',
    "Sorry, I didn't quite understand your question. I have handed your conversation to the store team, and someone will reply shortly.",
  )
}

export function shopHoursReply(hours: string, lang: Lang): string {
  return pick(lang, `مواعيد بوكس ستور: ${hours}`, `Boox Store hours: ${hours}`)
}

export function installmentsHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'تفاصيل التقسيط بتختلف حسب الجهاز، وفريق المتجر هو اللي بيأكدها. وصلت طلبك ليهم مع تفاصيل المحادثة علشان يراجعوه ويردوا عليك.',
    'Installments are arranged by the store team — they set the bank, down payment, duration and monthly amount per device. I have passed your request to them, and they will send you the details shortly.',
  )
}

export function repairHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'تمام، وصلت طلب الصيانة لفريق المتجر مع تفاصيل المشكلة. هيحددوا التكلفة والميعاد بعد ما يراجعوا الطلب.',
    'Done — I have recorded your repair request and passed it to the store team. They will reply with the cost and timing after inspection.',
  )
}

export function tradeHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'تمام، وصلت طلب الاستبدال لفريق المتجر. هيحتاجوا يعاينوا الجهاز قبل ما يقدروا يحددوا تقييمه.',
    'Done — I have recorded your trade-in request. The final valuation happens after a physical inspection of the device, and the store team will reply with the offer.',
  )
}

export function paymentMethodsReply(lang: Lang, paymentNumber: string): string {
  return pick(
    lang,
    `الدفع تحويل مباشر: فودافون كاش أو إنستا باي على الرقم ${paymentNumber}. بعد التحويل ابعت رقم العملية وصورة الإثبات، وطلبك بيتأكد بعد مراجعة الإدارة — ومش بيتسجل مدفوع قبل تأكيدها.`,
    `Payment is a direct transfer: Vodafone Cash or InstaPay to ${paymentNumber}. After the transfer, send the transaction reference and a screenshot of the proof — your order is confirmed only after the store team reviews it.`,
  )
}

export function deliveryReply(lang: Lang, shopAddress: string): string {
  return pick(
    lang,
    `عنوان المحل المسجل عندنا هو ${shopAddress}. وفريق المتجر يقدر يأكدلك تفاصيل التوصيل حسب منطقتك.`,
    `The store address on file is ${shopAddress}. The store team can confirm delivery details for your area.`,
  )
}

export function warrantyHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'تفاصيل الضمان للجهاز ده بتتأكد من الإدارة. حولت طلبك ليهم، وهيردوا عليك بالمدة والشروط.',
    'The warranty details for this device are confirmed by the store team. I have passed your request to them, and they will reply with the duration and terms.',
  )
}

/** Plain-language order statuses — the only status words the brain uses. */
export const ORDER_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  pending: { ar: 'طلبك لسه بيتراجع عند المتجر', en: 'Your order is still being reviewed by the store' },
  confirmed: { ar: 'المتجر أكد طلبك', en: 'Your order is confirmed' },
  shipped: { ar: 'طلبك اتشحن', en: 'Your order has been shipped' },
  delivered: { ar: 'طلبك وصل', en: 'Your order has been delivered' },
  cancelled: { ar: 'طلبك اتلغى', en: 'Your order was cancelled' },
}

export function orderStatusLabel(status: string, lang: Lang): string {
  const label = ORDER_STATUS_LABELS[status]
  if (!label) return lang === 'ar' ? 'قيد المراجعة' : 'Under review'
  return lang === 'ar' ? label.ar : label.en
}

/** Plain-language condition labels, matching the shop's two-grade rule. */
export const CONDITION_LABELS_BILINGUAL: Record<string, { ar: string; en: string }> = {
  new: { ar: 'جديد', en: 'New' },
  like_new: { ar: 'كسر زيرو', en: 'Like new' },
  good: { ar: 'مستعمل', en: 'Used' },
  fair: { ar: 'مستعمل', en: 'Used' },
}

export function conditionLabel(condition: string, lang: Lang): string {
  const label = CONDITION_LABELS_BILINGUAL[condition]
  if (!label) return lang === 'ar' ? 'مستعمل' : 'Used'
  return lang === 'ar' ? label.ar : label.en
}
