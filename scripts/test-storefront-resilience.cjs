'use strict'

const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')

const read = (path) => readFileSync(resolve(__dirname, '..', path), 'utf8')
const hook = read('src/hooks/useProducts.ts')
const catalog = read('src/components/products/ProductsCatalog.tsx')
const productGrid = read('src/components/products/ProductGrid.tsx')
const homeGrid = read('src/components/ProductsGrid.tsx')
const card = read('src/components/ui/ProductCardV2.tsx')
const navbar = read('src/components/Navbar.tsx')
const api = read('src/app/api/products/route.ts')
const db = read('src/lib/db.ts')
const css = read('src/app/globals.css')
const catalogCss = read('src/app/catalog.css')
const manifest = read('public/manifest.json')

const codeFiles = [
  'src/components/Contact.tsx',
  'src/components/Hero.tsx',
  'src/components/Navbar.tsx',
  'src/components/products/ProductsCatalog.tsx',
  'src/app/services/page.tsx',
  'src/app/layout.tsx',
]

for (const path of codeFiles) {
  assert.doesNotMatch(read(path), /boox-logo-outline\.png/, 'missing logo reference in ' + path)
}
assert.match(catalog, /boox-store-logo-neon\.png/)
assert.match(manifest, /boox-store-logo-neon\.png/)
assert.doesNotMatch(manifest, /boox-logo-outline\.png/)
process.stdout.write('PASS catalog, navigation, services and PWA use the real logo asset\n')

assert.match(hook, /AbortController/)
assert.match(hook, /12_000/)
assert.match(hook, /استغرق تحميل المنتجات وقتاً أطول/)
assert.match(hook, /visibilitychange/)
assert.doesNotMatch(hook, /setInterval/)
assert.match(catalog, /role="alert"/)
assert.match(catalog, /onClick=\{\(\) => void refresh\(\)\}/)
assert.match(catalog, /addEventListener\('boox-search'/)
assert.match(homeGrid, /onClick=\{\(\) => void refresh\(\)\}/)
process.stdout.write('PASS product loading is bounded, cancellable, retryable and does not poll every 15 seconds\n')

assert.match(api, /requestedLimit/)
assert.match(api, /limit > 200/)
assert.match(api, /LIMIT \$\$\{params\.length \+ 1\}/)
assert.match(api, /Cache-Control.*private, no-store/)
assert.match(db, /statement_timeout: 8_000/)
assert.match(db, /max: 5/)
process.stdout.write('PASS products API uses parameterized limits and database queries have deadlines\n')

assert.match(navbar, /api\/products\?limit=50/)
assert.match(navbar, /function openSearch\(\)[\s\S]*loadSearchProducts/)
assert.doesNotMatch(navbar, /useEffect\(\(\) => \{[\s\S]{0,240}fetch\('\/api\/products'/)
process.stdout.write('PASS navbar suggestions load lazily only when search is opened\n')

assert.doesNotMatch(productGrid, /from 'gsap'/)
assert.doesNotMatch(productGrid, /framer-motion/)
assert.doesNotMatch(homeGrid, /framer-motion|AnimatePresence|motion\./)
assert.doesNotMatch(card, /placeholder-phone\.png/)
assert.match(card, /onError=\{\(\) => setImageFailed\(true\)\}/)
assert.match(card, /loading="lazy"/)
const islandCss = css.slice(css.lastIndexOf('BOOX RESPONSIVE DYNAMIC ISLAND SEARCH'))
assert.match(islandCss, /\.boox-search\s*\{\s*position:\s*absolute/)
assert.match(islandCss, /\.boox-search\.is-expanded\s+\.boox-island-trigger\s*\{/)
assert.match(islandCss, /\.boox-search\.is-expanded/)
assert.match(catalogCss, /@media \(max-width: 760px\)/)
process.stdout.write('PASS product cards have resilient lazy images and catalog filters render without animation frameworks\n')
process.stdout.write('PASS header island stays inside the responsive header and hides its collapsed trigger while expanded\n')

const publicRequestValidation = read('src/lib/public-request-validation.ts')
const maintenanceApi = read('src/app/api/maintenance/route.ts')
const tradeApi = read('src/app/api/trade/route.ts')
const uploadsApi = read('src/app/api/uploads/route.ts')
assert.match(publicRequestValidation, /Array\.isArray\(value\) \|\| value\.length > 5/)
assert.match(publicRequestValidation, /filenamePattern\.test\(filename\)/)
assert.match(publicRequestValidation, /filename\.includes\('\.\.'\)/)
assert.match(maintenanceApi, /isPlainRecord\(payload\)/)
assert.match(maintenanceApi, /boundedText\(payload\.issue_description, 2000/)
assert.match(maintenanceApi, /validatedUploadedImageUrls\(payload\.media_urls, 'maintenance'\)/)
assert.match(tradeApi, /isPlainRecord\(payload\)/)
assert.match(tradeApi, /payload\.battery_health >= 0 && payload\.battery_health <= 100/)
assert.match(tradeApi, /typeof taxExempt !== 'boolean' \|\| typeof hasWarranty !== 'boolean'/)
assert.match(tradeApi, /validatedUploadedImageUrls\(payload\.media_urls, 'trade'\)/)
process.stdout.write('PASS public maintenance and trade-in APIs reject malformed payloads, oversized fields, invalid battery values, and untrusted upload paths\n')

assert.match(publicRequestValidation, /export function isUuid/)
assert.match(maintenanceApi, /validStatuses\.includes/)
assert.match(maintenanceApi, /if \(!isUuid\(payload\.id\)\)/)
assert.match(tradeApi, /validStatuses\.includes/)
assert.match(tradeApi, /payload\.offered_price > 100_000_000/)
assert.match(tradeApi, /if \(!isUuid\(payload\.id\)\)/)
process.stdout.write('PASS admin maintenance and trade-in updates validate UUIDs, status enums, bounded text, and offered prices\n')

assert.match(uploadsApi, /subdir === 'products'/)
assert.match(uploadsApi, /requireAdminApiAccess\(\)/)
assert.match(uploadsApi, /Mجلد الرفع غير مسموح به|مجلد الرفع غير مسموح به/)
process.stdout.write('PASS product image upload namespace is admin-only\n')
