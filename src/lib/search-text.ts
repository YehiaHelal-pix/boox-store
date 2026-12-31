// Shared search/model-name normalization (Arabic + English).
//
// Customers search «ايفون 13» and owners list the same device as
// "Apple iPhone 13", "ايفون 13" or "iPhone 13 - Blue". One canonical
// form here keeps search, catalog dedupe and hidden-model suppression
// agreeing with each other instead of each inventing its own rules.

const ARABIC_DIGITS: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
}

/** Lowercase, Arabic letter/digit folding, Arabic model words → Latin. */
export function normalizeSearchText(value: string): string {
  let text = (value ?? '')
    .replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] ?? digit)
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ً-ٰٟـ]/g, '')
  text = text
    .replace(/اي\s*فون|ايفون|آيفون|ايفون/g, 'iphone')
    .replace(/برو\s*ماكس/g, 'pro max')
    .replace(/برو/g, 'pro')
    .replace(/ماكس/g, 'max')
    .replace(/بلس|بلاس/g, 'plus')
    .replace(/ميني/g, 'mini')
    .replace(/اير/g, 'air')
    .replace(/ابل/g, 'apple')
  return text.replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * Search tokens with letter/digit boundaries split, so a glued query
 * ("iphone13", "13pro") tokenizes exactly like the spaced form
 * ("iphone 13", "13 pro").
 */
export function searchTokens(value: string): string[] {
  return normalizeSearchText(value ?? '')
    .split(' ')
    .filter(Boolean)
    .flatMap((token) => token.match(/[a-z\u0600-\u06ff]+|\d+/g) ?? [token])
}

/**
 * Every search token matches the haystack (order-free). Numeric
 * tokens must match a whole numeric token exactly — "ايفون 1" must
 * not return every iPhone 1x model by substring, while "iphone13"
 * (glued) still finds iPhone 13. Alphabetic tokens of 3+ letters may
 * match inside a word (partial-name search); shorter ones are exact.
 */
export function searchTextMatches(haystack: string, search: string): boolean {
  const needle = searchTokens(search)
  if (needle.length === 0) return true
  const hay = searchTokens(haystack)
  return needle.every((token) => {
    if (/^\d+$/.test(token) || token.length < 3) return hay.includes(token)
    return hay.some((word) => word.includes(token))
  })
}

const COLOR_WORDS = new Set([
  'blue', 'black', 'white', 'pink', 'green', 'yellow', 'purple', 'red',
  'gold', 'silver', 'grey', 'gray', 'graphite', 'teal', 'lavender', 'sage',
  'burgundy', 'orange', 'midnight', 'starlight', 'sierra', 'pacific',
  'desert', 'natural', 'titanium', 'cosmic', 'ultramarine', 'glacier',
  'sky', 'deep', 'rose', 'coral', 'alpine', 'space', 'product',
  'ازرق', 'اسود', 'ابيض', 'وردي', 'اخضر', 'اصفر', 'بنفسجي', 'احمر',
  'ذهبي', 'فضي', 'رمادي', 'برغندي', 'برتقالي', 'ليلي', 'نجمي',
])

const STORAGE_NUMBERS = new Set(['64', '128', '256', '512', '1024'])

/**
 * Canonical model key for dedupe: brand, colour, storage and separators
 * are not part of a model's identity.
 *   "Apple iPhone 13"   -> "iphone13"
 *   "ايفون 13"          -> "iphone13"
 *   "iPhone 13 - Blue"  -> "iphone13"
 *   "iPhone 13 Pro Max 256GB" -> "iphone13promax" (≠ iphone13)
 */
export function canonicalModelKey(value: string): string {
  const tokens = normalizeSearchText(value ?? '')
    .split(' ')
    .filter(Boolean)
    .filter((token) => token !== 'apple' && token !== 'model')
    .filter((token) => !COLOR_WORDS.has(token))
    .filter((token) => !/^\d+(gb|tb)$/.test(token) && token !== 'gb' && token !== 'tb')
    // A standalone storage figure ("iPhone 13 256") is not a model number;
    // real iPhone generations are far below these values.
    .filter((token, index, all) => !(STORAGE_NUMBERS.has(token) && index > 0 && all[index - 1] !== 'se'))
  return tokens.join('')
}

/** True when a product label names exactly this catalog model. */
export function modelLabelMatches(productLabel: string, modelName: string): boolean {
  const key = canonicalModelKey(productLabel)
  const modelKey = canonicalModelKey(modelName)
  if (!key || !modelKey) return false
  if (key === modelKey) return true
  // "iphone13" + a trailing figure the storage filter kept (e.g. 2tb
  // written as "2048") still names the model; the digit boundary keeps
  // "iphone13" from swallowing "iphone13pro".
  return key.startsWith(modelKey) && /^[0-9]/.test(key.slice(modelKey.length))
}
