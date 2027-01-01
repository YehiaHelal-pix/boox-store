// Built-in bilingual replies for the in-house support brain.
//
// These are the only words the brain can say on its own. Every reply
// here is static copy — no price, no stock level, no date, no promise
// — so it can never contradict the live store data. Anything that
// depends on data (a price, an order status, a stock state) is
// composed in brain.ts from DB rows, never from this file.
//
// Language follows the customer's message (see detectLanguage).

import type { SupportLanguage } from '../../types/database'

type Lang = SupportLanguage

function variantIndex(seed: string, count: number): number {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % count
}

function naturalChoice(lang: Lang, seed: string, ar: readonly string[], en: readonly string[]): string {
  const options = lang === 'ar' ? ar : en
  return options[variantIndex(seed, options.length)] ?? options[0] ?? ''
}

/** Picks the Arabic or English copy for the customer's language. */
export function pick(lang: Lang, ar: string, en: string): string {
  return lang === 'ar' ? ar : en
}

export function greetingReply(lang: Lang, seed = ''): string {
  return naturalChoice(
    lang,
    seed,
    [
      'أهلاً بيك في بوكس ستور. قولّي محتاج تعرف إيه؟',
      'يا أهلاً وسهلاً بيك. بتدور على جهاز معين ولا عندك استفسار عن طلب؟',
      'أهلاً بيك، تحت أمرك. اسألني عن الأجهزة أو أي خدمة في المتجر.',
    ],
    [
      'Welcome to Boox Store. What can I help you with?',
      'Hello, good to have you here. Are you looking for a device or asking about an order?',
      'Welcome. Ask me about our devices, availability or store services.',
    ],
  )
}

export function thanksReply(lang: Lang, seed = ''): string {
  return naturalChoice(
    lang,
    seed,
    [
      'العفو، تحت أمرك. في حاجة تانية أساعدك فيها؟',
      'ولا يهمك، أنا معاك لو محتاج أي تفاصيل تانية.',
      'تسلم، وأي استفسار تاني ابعتهولي.',
    ],
    [
      "You're welcome. Is there anything else I can help with?",
      "No problem. Send me another question whenever you need.",
      "Glad to help. Let me know if you need any other details.",
    ],
  )
}

export function askPhoneReply(lang: Lang): string {
  return pick(
    lang,
    'علشان أراجع الطلب الصح، ابعتلي رقم الموبايل اللي سجلت بيه ورقم الطلب اللي بيبدأ بـ BX-.',
    'To find the right order, send the phone number used at checkout and the order reference starting with BX-.',
  )
}

export function askModelReply(lang: Lang): string {
  return pick(
    lang,
    'تمام، تقصد أنهي جهاز أو موديل؟ اكتبلي اسمه، ولو محدد السعة أو اللون قولّي عليهم كمان.',
    'Which device or model do you mean? Send its name, and include the storage or colour if you have one in mind.',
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
    'السعر مش متاح للعرض من هنا، فحوّلت سؤالك لفريق المتجر علشان يراجعوا طلبك.',
    'The store controls whether this price can be shown. I have passed your request to the store team for review.',
  )
}

export function clarificationReply(lang: Lang): string {
  return pick(
    lang,
    'معلش، عايز أتأكد إني فاهمك صح. تقصد تسأل عن سعر جهاز، ولا توفره، ولا طلب أو صيانة؟',
    "I want to make sure I understood you correctly. Are you asking about a device price, availability, an order, or a repair?",
  )
}

export function unknownReply(lang: Lang): string {
  return pick(
    lang,
    'لسه مش قادر أحدد قصدك بدقة، فحوّلت المحادثة لفريق المتجر علشان يتابع معاك. كل التفاصيل اللي كتبتها ظاهرة لهم، أو كلّمهم على واتساب: https://wa.me/201113614021',
    "I still can't identify your request accurately, so I've handed the conversation to the store team. They can see the details you've shared, or message them on WhatsApp: https://wa.me/201113614021",
  )
}

export function shopHoursReply(hours: string, lang: Lang): string {
  return pick(lang, `مواعيد بوكس ستور: ${hours}`, `Boox Store hours: ${hours}`)
}

export function installmentsHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'التقسيط محتاج تأكيد من المتجر حسب الجهاز والجهة الممولة. وصلت سؤالك للإدارة بكل تفاصيله، وهيكملوا معاك هنا.',
    'Installment terms need confirmation from the store for the device and finance provider. Your request is with the store team, and they can continue here.',
  )
}

export function priceNegotiationHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'السعر النهائي أو أي خصم محتاج موافقة المتجر. وصلت طلبك للإدارة علشان تراجع إمكانية الخصم على النسخة اللي بتسأل عنها.',
    'The final price or any discount needs the store team’s approval. I have passed your request to them to review the configuration you asked about.',
  )
}

export function repairHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'تمام، سجلت تفاصيل العطل وحولتها لفريق الصيانة. هيحتاجوا يراجعوا حالة الجهاز قبل تحديد التكلفة أو الميعاد.',
    'I have recorded the issue and passed it to the repair team. They need to review the device condition before confirming cost or timing.',
  )
}

export function tradeHandoffReply(lang: Lang): string {
  return pick(
    lang,
    'تمام، وصلت تفاصيل جهازك لفريق الاستبدال. التقييم النهائي بيتحدد بعد معاينة الجهاز.',
    'I have passed your device details to the trade-in team. The final valuation is determined after the device is inspected.',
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
