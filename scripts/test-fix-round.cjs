'use strict'
// Fix-round regression tests: hidden-price redaction (H1), dual-store
// Blob (H2), owner pricing flow, support degraded contract/honesty,
// and static checks (responsive admin support, gallery contain, seed).
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const Module = require('node:module')

const root = resolve(__dirname, '..')
const output = mkdtempSync(join(tmpdir(), 'boox-fix-tests-'))
process.env.NODE_PATH = join(root, 'node_modules')
Module._initPaths()

try {
  execFileSync(process.execPath, [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--target', 'ES2020', '--module', 'commonjs', '--moduleResolution', 'node',
    '--strict', '--skipLibCheck', '--outDir', output,
    'src/lib/products.ts',
    'src/lib/object-storage.ts',
    'src/lib/support/client.ts',
    'src/lib/support/guardrails.ts',
    'src/lib/support/validation.ts',
    'src/lib/model-catalog.ts',
    'src/lib/search-text.ts',
    'src/lib/site-links.ts',
    'src/lib/support/replies.ts',
  ], { cwd: root, stdio: 'inherit' })

  const products = require(join(output, 'lib', 'products.js'))
  const blob = require(join(output, 'lib', 'object-storage.js'))
  const client = require(join(output, 'lib', 'support', 'client.js'))
  const guardrails = require(join(output, 'lib', 'support', 'guardrails.js'))
  const validation = require(join(output, 'lib', 'support', 'validation.js'))
  const catalog = require(join(output, 'lib', 'model-catalog.js'))
  const searchText = require(join(output, 'lib', 'search-text.js'))
  const siteLinks = require(join(output, 'lib', 'site-links.js'))
  const replies = require(join(output, 'lib', 'support', 'replies.js'))

  const row = (overrides) => ({
    id: 'db-1', slug: 'model-iphone-13', name: 'iPhone 13', model: 'iPhone 13',
    description: null, price: 987654, original_price: 999999, discount_percentage: 10,
    internal_price: 111, purchase_price: 222, internal_notes: 'secret',
    category: 'iphone', category_id: null, images: [], storage: '', storage_size: null,
    color: '', color_hex: null, condition: 'new', battery_health: null, network: null,
    in_stock: true, stock_quantity: 1, is_featured: false, is_visible: true,
    is_available: true, is_tax_exempt: null, tax_value: null, price_on_inquiry: false,
    price_hidden: false, grade: null, warranty_days: null, views_count: 0,
    created_at: '2026-12-31T00:00:00Z', updated_at: '2026-12-31T00:00:00Z',
    ...overrides,
  })

  const tests = [
    ['H1 hidden/inquiry/used prices are zeroed for the public, kept for owner', () => {
      for (const overrides of [
        { price_hidden: true },
        { price_on_inquiry: true },
        { condition: 'like_new' },
        { condition: 'good' },
        { condition: null },
      ]) {
        const pub = products.normalizeProductRow(row(overrides))
        assert.equal(pub.price, null, JSON.stringify(overrides))
        assert.equal(pub.original_price, null)
        assert.equal(pub.discount_percentage, null)
        assert.ok(!JSON.stringify(pub).includes('987654'))
        assert.ok(!JSON.stringify(pub).includes('999999'))
        const owner = products.normalizeProductRow(row(overrides), undefined, { isAdmin: true })
        assert.equal(owner.price, 987654)
        assert.equal(owner.original_price, 999999)
      }
      const pub = products.normalizeProductRow(row({}))
      assert.equal(pub.price, 987654) // new + entered + not hidden shows
    }],
    ['H2 blob writes one store, reads accept both with matching token', () => {
      const env = {
        BLOB_V2_READ_WRITE_TOKEN: 'vercel_blob_rw_storev2_secretv2',
        BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_storeold_secretold',
      }
      assert.equal(blob.writeBlobStore(env).name, 'v2')
      assert.equal(blob.blobToken(env), env.BLOB_V2_READ_WRITE_TOKEN)
      assert.equal(blob.writeBlobStore({ BLOB_READ_WRITE_TOKEN: env.BLOB_READ_WRITE_TOKEN }).name, 'legacy')
      const v2Url = 'https://storev2.private.blob.vercel-storage.com/payment-receipts/a.jpg'
      const oldUrl = 'https://storeold.private.blob.vercel-storage.com/payment-receipts/b.jpg'
      assert.equal(blob.isOwnBlobUrl(v2Url, env), true)
      assert.equal(blob.isOwnBlobUrl(oldUrl, env), true)
      assert.equal(blob.blobTokenForUrl(v2Url, env), env.BLOB_V2_READ_WRITE_TOKEN)
      assert.equal(blob.blobTokenForUrl(oldUrl, env), env.BLOB_READ_WRITE_TOKEN)
      assert.equal(blob.isOwnBlobUrl('https://evil.private.blob.vercel-storage.com/x.jpg', env), false)
      assert.equal(blob.blobTokenForUrl(oldUrl, { BLOB_V2_READ_WRITE_TOKEN: env.BLOB_V2_READ_WRITE_TOKEN }), null)
      assert.equal(blob.isOwnBlobUrl('http://storev2.private.blob.vercel-storage.com/x.jpg', env), false)
    }],
    ['owner pricing: new non-hidden price publishes seeded model', () => {
      const seeded = { slug: 'model-iphone-13', condition: null, price: null }
      const priced = products.applyOwnerPricing(seeded, {
        price: 25000, price_on_inquiry: true, price_hidden: false,
        condition: null, in_stock: false, is_visible: true, is_available: true,
      })
      assert.equal(priced.price_on_inquiry, false)
      assert.equal(priced.condition, 'new')
      // Stock/visibility switches are the owner's alone: a price
      // edit never flips them.
      assert.equal(priced.in_stock, false)
      assert.equal(priced.is_visible, true)
      // Explicit كسر زيرو keeps the quote rule.
      const used = products.applyOwnerPricing(seeded, { price: 25000, condition: 'like_new' })
      assert.equal(used.condition, 'like_new')
      assert.equal(products.shownPrice({ condition: used.condition, price: 25000 }), null)
      // Hidden price is not published.
      const hidden = products.applyOwnerPricing(seeded, { price: 25000, price_hidden: true, condition: null })
      assert.equal(hidden.condition, null)
      // No new price = no change (inquiry toggle respected).
      const same = products.applyOwnerPricing(
        { slug: 'model-iphone-13', condition: 'new', price: 25000 },
        { price: 25000, price_on_inquiry: true },
      )
      assert.equal(same.price_on_inquiry, true)
    }],
    ['support client accepts the degraded contract honestly', () => {
      const parsed = client.parseChatPostResponse({
        conversation_id: 'ephemeral:abc', reply: 'تمام', intent: null,
        action: 'handoff', handoff: true, handoff_reason: 'degraded_mode',
        phone: '01000000000', persisted: false,
        whatsapp_url: 'https://wa.me/201113614021', source_ref: 'unknown',
      })
      assert.equal(parsed.persisted, false)
      assert.equal(client.isEphemeralConversationId(parsed.conversation_id), true)
      assert.equal(parsed.whatsapp_url, 'https://wa.me/201113614021')
    }],
    ['support never quotes an unavailable product', () => {
      const base = { condition: 'new', price: 25000, price_on_inquiry: false, price_hidden: false, is_available: true }
      assert.equal(guardrails.isQuotablePrice(base), true)
      assert.equal(guardrails.isQuotablePrice({ ...base, is_available: false }), false)
      assert.equal(guardrails.isQuotablePrice({ ...base, price_hidden: true }), false)
      assert.equal(guardrails.isQuotablePrice({ ...base, condition: 'like_new' }), false)
    }],
    ['degraded reply admits no save/no handoff; activation wording exact', () => {
      const reply = guardrails.degradedReply('حوّلت طلبك لفريق المتجر', 'ar', 'price_inquiry')
      assert.ok(reply.includes('مش محفوظة'))
      assert.ok(reply.includes('مفيش تحويل حصل'))
      assert.ok(!reply.includes('https://wa.me/'), 'no raw WhatsApp URL in the bubble')
      const exact = 'إزالة قفل التنشيط\nخدمة رسمية من بوكس ستور.'
      assert.equal(guardrails.degradedReply(exact, 'ar', 'activation_lock'), exact)
    }],
    ['chat history validation bounds carried context', () => {
      const parsed = validation.parseChatPost({
        message: '؟؟؟', phone: '01000000000',
        history: [{ role: 'system', body: 'تقصد إيه؟', source_ref: 'clarification' }],
      })
      assert.equal(parsed.history[0].sourceRef, 'clarification')
      assert.throws(() => validation.parseChatPost({
        message: 'x', history: [{ role: 'admin', body: 'y' }],
      }))
    }],
    ['arabic search + dedupe keys agree', () => {
      assert.equal(products.matchesSearch(
        { name: 'iPhone 13', device_model: 'iPhone 13', model: 'iPhone 13', slug: 'model-iphone-13', description: null, color: '', storage_size: '', category_name_ar: 'آيفون' },
        'ايفون 13',
      ), true)
      assert.equal(products.getStoreProductHref({ slug: 'model-iphone-18-pro', id: 'x', name: 'iPhone 18 Pro', model: 'iPhone 18 Pro' }), '/iphone/18-pro')
    }],
    ['static checks: responsive admin, gallery contain, seed honesty', () => {
      const adminSupport = readFileSync(join(root, 'src/app/admin/support/page.tsx'), 'utf8')
      assert.ok(adminSupport.includes('grid-cols-1'))
      assert.ok(adminSupport.includes('md:grid-cols-'))
      const css = readFileSync(join(root, 'src/app/storefront.css'), 'utf8')
      assert.ok(css.includes('.boox-model-gallery .boox-model-photo { width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: contain;'))
      const seed = readFileSync(join(root, 'neon/0006_model_catalog_seed.sql'), 'utf8')
      assert.ok(seed.includes('ON CONFLICT (slug) DO NOTHING'))
      assert.ok(!seed.includes("true, 'good'"))
      assert.ok(seed.includes('NULL, true, false, NULL, NULL'))
    }],

    ['HIGH hidden row: price edit never unhides (seeded, condition-null, real)', () => {
      for (const existing of [
        { slug: 'model-iphone-13', condition: null, price: null, is_visible: false, is_available: true },
        { slug: 'model-iphone-13', condition: null, price: null, is_visible: true, is_available: false },
        { slug: 'iphone-13-blue', condition: 'new', price: 20000, is_visible: false, is_available: false },
        { slug: 'custom', condition: null, price: null, is_visible: false, is_available: true },
      ]) {
        const out = products.applyOwnerPricing(existing, {
          price: 25000, price_on_inquiry: true, condition: null, is_visible: false, is_available: false,
        })
        assert.equal(out.is_visible, false, JSON.stringify(existing))
        assert.equal(out.is_available, false)
        assert.equal(out.price_on_inquiry, true) // quote flags untouched while hidden
        assert.equal(out.condition, null)
      }
      // Explicit hide in the same edit also wins over the price.
      const out = products.applyOwnerPricing(
        { slug: 'model-iphone-13', condition: null, price: null, is_visible: true, is_available: true },
        { price: 25000, is_visible: false },
      )
      assert.equal(out.is_visible, false)
      assert.equal(out.price_on_inquiry, undefined)
      // Visible row + new price: quote flags clear, price can show.
      const visible = products.applyOwnerPricing(
        { slug: 'model-iphone-13', condition: null, price: null, is_visible: true, is_available: true },
        { price: 25000, price_on_inquiry: true, condition: null },
      )
      assert.equal(visible.price_on_inquiry, false)
      assert.equal(visible.condition, 'new')
      assert.equal(products.shownPrice({ condition: visible.condition, price: 25000, price_on_inquiry: visible.price_on_inquiry }), 25000)
    }],
    ['MEDIUM4 partial update preserves every untouched field', () => {
      const existing = row({
        price: null, price_on_inquiry: true, condition: null, grade: null,
        is_tax_exempt: null, warranty_days: null, views_count: 4242,
        stock_quantity: 0, in_stock: false, network: 'vodafone',
        is_visible: true, is_available: true,
      })
      // First admin edit of a seeded row: only a price is sent.
      const payload = products.mergeProductUpdate(existing, { price: 25000 }, [])
      assert.equal(payload.price, 25000)
      assert.equal(payload.is_tax_exempt, null)
      assert.equal(payload.grade, null)
      assert.equal(payload.warranty_days, null)
      assert.equal(payload.stock_quantity, 0)
      assert.equal(payload.in_stock, false)
      assert.equal(payload.network, 'vodafone')
      assert.equal(payload.views_count, undefined) // never written on update
      assert.equal(payload.is_visible, true)
      // Explicit values still apply; explicit null clears nullable.
      const edited = products.mergeProductUpdate(existing, {
        grade: 'A', warranty_days: 90, stock_quantity: 3, is_tax_exempt: false, network: null,
      }, [])
      assert.equal(edited.grade, 'A')
      assert.equal(edited.warranty_days, 90)
      assert.equal(edited.stock_quantity, 3)
      assert.equal(edited.is_tax_exempt, false)
      assert.equal(edited.network, null)
      // Create invents nothing either.
      const created = products.buildProductWritePayload({ name: 'iPhone 13', category: 'iphone', price: 25000 }, [])
      assert.equal(created.warranty_days, null)
      assert.equal(created.grade, null)
      assert.equal(created.is_tax_exempt, null)
      assert.equal(created.stock_quantity, 0)
      assert.equal(created.network, null)
    }],
    ['MEDIUM1 degraded reply is honest, elegant, no raw URL', () => {
      for (const claim of [
        'حوّلت طلبك لفريق المتجر — أو اطلب عرض سعر على واتساب',
        'السعر مش متاح للعرض من هنا، فحوّلت سؤالك لفريق المتجر علشان يراجعوا طلبك.',
        'تمام، وصلت رسالتك لفريق المتجر ومعاهم تفاصيل المحادثة. أول ما يكون عندهم رد هتلاقيه هنا، أو كلّمهم على واتساب: https://wa.me/201113614021',
        'تمام، سجلت تفاصيل العطل وحولتها لفريق الصيانة. هيحتاجوا يراجعوا حالة الجهاز.',
        'مش قادر ألاقي الموديل ده. وصلت سؤالك لفريق المتجر بكل تفاصيله علشان يراجعوه ويردوا عليك.',
      ]) {
        const reply = guardrails.degradedReply(claim, 'ar', 'price_inquiry')
        assert.ok(reply.includes('مش محفوظة'), reply)
        assert.ok(!reply.includes('https://wa.me/'), reply)
        assert.ok(!reply.includes('حوّلت'), reply)
        assert.ok(!reply.includes('وصلت سؤالك'), reply)
        assert.ok(!reply.includes('وصلت رسالتك'), reply)
        assert.ok(!reply.includes('سجلت تفاصيل'), reply)
        assert.ok(reply.includes('مفيش تحويل حصل'), reply)
      }
      const en = guardrails.degradedReply(
        "I still can't identify your request accurately, so I've handed the conversation to the store team. They can see the details you've shared, or message them on WhatsApp: https://wa.me/201113614021",
        'en', 'unknown',
      )
      assert.ok(en.includes('not saved'), en)
      assert.ok(!en.includes('https://wa.me/'), en)
      assert.ok(!en.includes("I've handed"), en)
    }],
    ['MEDIUM2 malformed conversation_id rejected before any lookup', () => {
      for (const bad of ['not-a-uuid', 'ephemeral:abc', '123', '../../etc', 'zzzzzzzz-1234-1234-1234-123456789012']) {
        assert.throws(
          () => validation.parseChatPost({ message: 'hi', conversation_id: bad }),
          /معرف المحادثة غير صالح/,
          bad,
        )
      }
      const ok = validation.parseChatPost({
        message: 'hi', phone: '01000000000',
        conversation_id: '123e4567-e89b-12d3-a456-426614174000',
      })
      assert.equal(ok.conversationId, '123e4567-e89b-12d3-a456-426614174000')
      assert.equal(validation.isConversationId('ephemeral:x'), false)
    }],
    ['MEDIUM6 hidden real product hides model despite visible placeholder', () => {
      const rows = [
        { slug: 'model-iphone-13', name: 'iPhone 13', model: 'iPhone 13', is_visible: true, is_available: true },
        { slug: 'iphone-13-blue', name: 'iPhone 13', model: 'iPhone 13', is_visible: false, is_available: true },
      ]
      assert.ok(catalog.hiddenModelKeysFromRows(rows).includes('iphone13'))
      // Visible real sibling: hiding one variant keeps the model.
      const sibling = [
        { slug: 'iphone-13-blue', name: 'iPhone 13', model: 'iPhone 13', is_visible: false, is_available: true },
        { slug: 'iphone-13-pink', name: 'iPhone 13', model: 'iPhone 13', is_visible: true, is_available: true },
      ]
      assert.ok(!catalog.hiddenModelKeysFromRows(sibling).includes('iphone13'))
      // Hidden placeholder alone hides; 18 Pro short slug resolves.
      assert.ok(catalog.hiddenModelKeysFromRows([
        { slug: 'model-iphone-18-pro', name: 'iPhone 18 Pro', model: 'iPhone 18 Pro', is_visible: false, is_available: true },
      ]).includes('iphone18pro'))
      assert.equal(catalog.findModelCatalogEntry('18-pro').slug, 'iphone-18-pro')
      assert.equal(catalog.findModelCatalogEntry('18-pro-max').slug, 'iphone-18-pro-max')
      // Merge drops the visible placeholder of a hidden model.
      const placeholder = { ...catalog.modelCatalogProduct(catalog.findModelCatalogEntry('iphone-13')), id: 'db-seed', slug: 'model-iphone-13' }
      const merged = catalog.mergeModelCatalog([placeholder], { excludeModelKeys: ['iphone13'] })
      assert.ok(!merged.some((product) => product.slug === 'model-iphone-13'))
    }],
    ['MEDIUM7 blob store id case + token whitespace normalized', () => {
      const env = {
        BLOB_V2_READ_WRITE_TOKEN: '  vercel_blob_rw_StoreV2x_secret  ',
        BLOB_READ_WRITE_TOKEN: '\nvercel_blob_rw_STOREOLD_secret\t',
      }
      assert.equal(blob.blobToken(env), 'vercel_blob_rw_StoreV2x_secret')
      assert.equal(blob.isOwnBlobUrl('https://storev2x.private.blob.vercel-storage.com/a.jpg', env), true)
      assert.equal(blob.isOwnBlobUrl('https://STOREOLD.private.blob.vercel-storage.com/b.jpg', env), true)
      assert.equal(
        blob.blobTokenForUrl('https://storeold.private.blob.vercel-storage.com/b.jpg', env),
        'vercel_blob_rw_STOREOLD_secret',
      )
      assert.equal(blob.isOwnBlobUrl('https://evil.private.blob.vercel-storage.com/x.jpg', env), false)
      assert.equal(blob.writeBlobStore({ BLOB_V2_READ_WRITE_TOKEN: '   ' }), null)
    }],
    ['MEDIUM10 search: glued finds, partial number does not mislead', () => {
      assert.equal(searchText.searchTextMatches('iPhone 13', 'iphone13'), true)
      assert.equal(searchText.searchTextMatches('iPhone 13 Pro', 'iphone13pro'), true)
      assert.equal(searchText.searchTextMatches('iPhone 13', 'ايفون 13'), true)
      assert.equal(searchText.searchTextMatches('iPhone 13', 'ايفون 1'), false)
      assert.equal(searchText.searchTextMatches('iPhone 17 Pro Max', 'ايفون 1'), false)
      assert.equal(searchText.searchTextMatches('iPhone 13', '13'), true)
      assert.equal(searchText.searchTextMatches('iPhone 13', 'iphone 1'), false)
      // The whole static catalog: «ايفون 1» returns no 1x models.
      const hits = catalog.mergeModelCatalog([], { search: 'ايفون 1' })
      assert.equal(hits.length, 0)
      const glued = catalog.mergeModelCatalog([], { search: 'iphone13' })
      assert.ok(glued.some((product) => product.slug === 'model-iphone-13'))
    }],
    ['MEDIUM3/5/8/9/10 static wiring checks', () => {
      const home = readFileSync(join(root, 'src/app/page.tsx'), 'utf8')
      assert.ok(home.includes('<FeaturedProducts initialProducts={featured} />'))
      const featured = readFileSync(join(root, 'src/components/home/FeaturedProducts.tsx'), 'utf8')
      assert.ok(featured.includes('if (featured.length === 0) return null'))
      const sitemap = readFileSync(join(root, 'src/app/sitemap.ts'), 'utf8')
      assert.ok(sitemap.includes('MODEL_CATALOG'))
      assert.ok(sitemap.includes("product.slug.startsWith('model-')"))
      const proxy = readFileSync(join(root, 'src/proxy.ts'), 'utf8')
      assert.ok(proxy.includes('decodeURIComponent'))
      assert.ok(proxy.includes('modelNotFoundResponse()'))
      const page = readFileSync(join(root, 'src/app/iphone/[model]/page.tsx'), 'utf8')
      assert.ok(page.indexOf('fetchHiddenModelKeys') < page.indexOf('<ModelExperience'))
      // Tradeline-style experience: extracted media, no source prices,
      // video loads only on play, quote carries the selection.
      const media = readFileSync(join(root, 'src/lib/tradeline-media.generated.ts'), 'utf8')
      assert.ok(media.includes('iphone-17') && media.includes('video.mp4'))
      assert.ok(!/price/i.test(media.split('export const TRADELINE_MEDIA')[1]))
      const exp = readFileSync(join(root, 'src/components/products/ModelExperience.tsx'), 'utf8')
      assert.ok(exp.includes('boox-exp-track') && exp.includes('OWNER_LINKS.whatsapp'))
      assert.ok(exp.includes('playing ? (') && exp.includes('muted'))
      const hook = readFileSync(join(root, 'src/hooks/useProducts.ts'), 'utf8')
      assert.ok(hook.includes('60_000'))
      assert.ok(!hook.includes('15_000'))
      const offers = readFileSync(join(root, 'src/app/api/products/route.ts'), 'utf8')
      assert.ok(offers.includes('offersOnly'))
      assert.ok(!offers.includes("category = 'iphone'"))
    }],

    ['VISUAL mobile header/bottom-nav/hero/footer/maintenance/stats', () => {
      const css = readFileSync(join(root, 'src/app/storefront.css'), 'utf8')
      const block = css.slice(css.indexOf('Mobile visual fix round'))
      assert.ok(block.includes('.boox-header-link { display:none !important; }'))
      const round3 = css.slice(css.indexOf('Fix round 3'))
      assert.ok(round3.includes('.boox-header .boox-search'))
      assert.ok(round3.includes('position:relative !important'))
      assert.ok(block.includes('padding-block-end:calc(104px + env(safe-area-inset-bottom'))
      assert.ok(block.includes('.boox-chat-fab'))
      assert.ok(block.includes('bottom:calc(96px + env(safe-area-inset-bottom'))
      assert.ok(block.includes('.boox-hero-copy { order:0; }'))
      assert.ok(block.includes('.boox-maintenance-sticky-cta'))
      const contact = readFileSync(join(root, 'src/components/Contact.tsx'), 'utf8')
      assert.ok(!contact.includes('غير متاح حاليًا'))
      assert.ok(!contact.includes('قريبًا'))
      assert.ok(contact.includes('OWNER_LINKS.whatsapp'))
      assert.ok(contact.includes('01113614021'))
      const footer = readFileSync(join(root, 'src/components/ui/FooterV2.tsx'), 'utf8')
      assert.ok(footer.includes('OWNER_LINKS.whatsapp'))
      assert.ok(footer.includes('01113614021'))
      assert.ok(footer.includes('OWNER_LINKS.instagram'))
      assert.ok(footer.includes('OWNER_LINKS.facebook'))
      assert.ok(footer.includes('OWNER_LINKS.tiktok'))
      assert.ok(footer.includes('OWNER_LINKS.maps'))
      assert.ok(contact.includes('social-card-tiktok'))
      assert.ok(contact.includes("siteLink('maps_url'"))
      const maintenance = readFileSync(join(root, 'src/components/MaintenancePageContent.tsx'), 'utf8')
      assert.ok(maintenance.includes('boox-maintenance-sticky-cta'))
      assert.ok(maintenance.includes('href="#maintenance-request"'))
      const catalog = readFileSync(join(root, 'src/components/products/ProductsCatalog.tsx'), 'utf8')
      assert.ok(catalog.includes('{products.length > 0 && ('))
    }],

    ['R3 HIGH search inside header DOM order, no portal', () => {
      const nav = readFileSync(join(root, 'src/components/Navbar.tsx'), 'utf8')
      assert.ok(!nav.includes('createPortal'))
      assert.ok(!nav.includes('document.body'))
      const headerAt = nav.indexOf('<header className="boox-header">')
      const searchAt = nav.indexOf('boox-search-row')
      const headerEnd = nav.indexOf('</header>')
      assert.ok(headerAt > -1 && searchAt > headerAt && searchAt < headerEnd,
        'search row must be inside the header, before </header> (hence before main/footer)')
      assert.ok(nav.includes('useProducts()'))
      assert.ok(nav.includes('matchesSearch(product, searchValue)'))
      const css = readFileSync(join(root, 'src/app/storefront.css'), 'utf8')
      const r3 = css.slice(css.indexOf('Fix round 3'))
      assert.ok(r3.includes('.boox-search-row'))
      assert.ok(!/height:\s*2200px/.test(css))
      assert.ok(r3.includes('height:1400px'))
      assert.ok(r3.includes('.boox-maintenance-sticky-cta { inset-inline-start:auto; right:14px;'))
    }],
    ['R3 navbar search matching = catalog matching', () => {
      const entry = catalog.findModelCatalogEntry('iphone-13')
      const product = catalog.modelCatalogProduct(entry)
      assert.equal(products.matchesSearch(product, 'ايفون 13'), true)
      assert.equal(products.matchesSearch(product, 'iphone13'), true)
      assert.equal(products.matchesSearch(product, 'ايفون 1'), false)
    }],
    ['R3 degraded English templates never claim a handoff', () => {
      const templates = [
        replies.productNotFoundReply('en'), replies.noOrdersReply('en'),
        replies.noPriceReply('en'), replies.unknownReply('en'),
        replies.installmentsHandoffReply('en'), replies.priceNegotiationHandoffReply('en'),
        replies.repairHandoffReply('en'), replies.tradeHandoffReply('en'),
        replies.warrantyHandoffReply('en'),
        'iPhone 13 is in our model catalogue. Colours we have photos of: Blue. The store sets the price by configuration and condition, so I passed your request to the team — or request a quote on WhatsApp: https://wa.me/201113614021',
      ]
      for (const template of templates) {
        const honest = guardrails.degradedReply(template, 'en', 'price_inquiry')
        assert.ok(!/passed (your|the)|handed the conversation|I have recorded|is with the (store )?team/i.test(honest), honest)
        assert.ok(honest.includes('no handoff happened'))
      }
    }],
    ['R3 price filter inactive by default, ceiling expands', () => {
      const cat = readFileSync(join(root, 'src/components/products/ProductsCatalog.tsx'), 'utf8')
      assert.ok(cat.includes("maxPriceParam === null ? null"))
      assert.ok(cat.includes('Math.max(250000, ...prices)'))
      assert.ok(cat.includes('priceFilterActive'))
      assert.ok(!cat.includes("get('max_price') ?? 250000"))
      const grid = readFileSync(join(root, 'src/components/ProductsGrid.tsx'), 'utf8')
      assert.ok(grid.includes('maxPrice === null || (price !== null && price <= maxPrice)'))
      assert.ok(!grid.includes("product.condition === 'good' || product.condition === 'fair'"))
      assert.ok(grid.includes('isQuoteOnlyModelRow(a)'))
      const entry = catalog.findModelCatalogEntry('iphone-13')
      assert.ok(catalog.modelCatalogProduct(entry).created_at < '2021-01-01')
    }],
    ['R3 model variants no self-loop, sitemap maintenance once', () => {
      const page = readFileSync(join(root, 'src/components/products/ModelCatalogPage.tsx'), 'utf8')
      assert.ok(page.includes("variant.slug.startsWith('model-')"))
      assert.ok(page.includes('href === selfHref'))
      assert.ok(page.includes('totalPhotos > 0'))
      const sitemap = readFileSync(join(root, 'src/app/sitemap.ts'), 'utf8')
      assert.equal((sitemap.match(/'\/maintenance'/g) || []).length, 1)
      assert.ok(sitemap.includes('seen.has(url)'))
    }],
    ['R3 site links validated, owner links real', () => {
      assert.equal(siteLinks.OWNER_LINKS.maps, 'https://maps.app.goo.gl/QkhFxSiTQYrEumoH6')
      assert.ok(siteLinks.OWNER_LINKS.tiktok.startsWith('https://www.tiktok.com/@boox_store?'))
      assert.equal(siteLinks.isSafeSiteLink('instagram_url', 'https://www.instagram.com/ahmed_boox22'), true)
      assert.equal(siteLinks.isSafeSiteLink('instagram_url', 'http://www.instagram.com/x'), false)
      assert.equal(siteLinks.isSafeSiteLink('instagram_url', 'https://instagram.com.evil.example/x'), false)
      assert.equal(siteLinks.isSafeSiteLink('facebook_url', 'javascript:alert(1)'), false)
      assert.equal(siteLinks.isSafeSiteLink('maps_url', 'https://maps.app.goo.gl/QkhFxSiTQYrEumoH6'), true)
      assert.equal(siteLinks.siteLink('tiktok_url', 'https://evil.example/@boox'), siteLinks.OWNER_LINKS.tiktok)
      const sameAs = siteLinks.sameAsLinks({ instagram_url: 'https://evil.example/x' })
      assert.equal(sameAs.length, 3)
      assert.ok(sameAs[0].includes('instagram.com/ahmed_boox22'))
      assert.ok(sameAs[2].includes('tiktok.com/@boox_store'))
    }],
    ['R3 static surfaces governed by known hides + rollback signature', () => {
      const selector = readFileSync(join(root, 'src/components/products/ModelSelector.tsx'), 'utf8')
      assert.ok(selector.includes('isPresent(preview.name)'))
      assert.ok(selector.includes('isPresent(device.name)'))
      const hero = readFileSync(join(root, 'src/components/Hero.tsx'), 'utf8')
      assert.ok(hero.includes('showcaseVisible'))
      const server = readFileSync(join(root, 'src/lib/server-catalog.ts'), 'utf8')
      assert.ok(server.includes('excludeModelKeys: hiddenKeys'))
      const rollback = readFileSync(join(root, 'neon/0006_model_catalog_rollback.sql'), 'utf8')
      for (const field of ['p.is_visible = true', 'p.is_available = true', 'p.images IS NOT DISTINCT FROM seed.images',
        'p.description IS NULL', 'p.name = seed.name', 'p.is_featured = false', 'p.price_hidden = false']) {
        assert.ok(rollback.includes(field), field)
      }
      const api = readFileSync(join(root, 'src/app/api/products/route.ts'), 'utf8')
      assert.ok(api.includes("['1', 'true'].includes(searchParams.get('featured')"))
      assert.ok(api.includes('conditionParam.length > 0'))
    }],
  ]

  for (const [name, test] of tests) {
    test()
    process.stdout.write('PASS ' + name + '\n')
  }
  process.stdout.write('\n' + tests.length + ' fix-round tests passed.\n')
} finally {
  rmSync(output, { recursive: true, force: true })
}
