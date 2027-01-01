'use strict'
// Catalog merge + integrity tests: every manifest photo is on disk and in
// the generated catalog, quote-only entries never invent price/stock, and
// a real DB product suppresses its static model entry (no duplicates).
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { existsSync, mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

const root = resolve(__dirname, '..')
const output = mkdtempSync(join(tmpdir(), 'boox-catalog-tests-'))

try {
  execFileSync(process.execPath, [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--target', 'ES2020', '--module', 'commonjs', '--moduleResolution', 'node',
    '--strict', '--skipLibCheck', '--outDir', output,
    'src/lib/model-catalog.ts',
  ], { cwd: root, stdio: 'inherit' })

  const catalog = require(join(output, 'lib', 'model-catalog.js'))
  const manifest = JSON.parse(readFileSync(join(root, 'assets/iphone-extra/manifest.json'), 'utf8'))

  const tests = [
    ['47 models, 164 photos, 3 zero-photo models', () => {
      assert.equal(catalog.MODEL_CATALOG.length, 47)
      const photos = catalog.MODEL_CATALOG.flatMap((m) => m.colors.flatMap((c) => c.images))
      assert.equal(photos.length, 164)
      assert.deepEqual(
        catalog.MODEL_CATALOG.filter((m) => m.colors.length === 0).map((m) => m.slug),
        ['iphone-7-plus', 'iphone-7', 'iphone-6'],
      )
    }],
    ['every catalog photo exists on disk and matches the manifest', () => {
      const manifestFiles = manifest.models.flatMap((m) =>
        Object.entries(m.colors).flatMap(([color, files]) =>
          files.map((f) => `/images/iphone-extra/${m.slug}/${color}/${f.file}`)))
      const catalogFiles = catalog.MODEL_CATALOG.flatMap((m) =>
        m.colors.flatMap((c) => c.images.map((i) => i.src)))
      assert.deepEqual([...catalogFiles].sort(), [...manifestFiles].sort())
      for (const src of catalogFiles) assert.ok(existsSync(join(root, 'public', src)), src)
    }],
    ['static entries are quote-only with no invented price or stock', () => {
      for (const product of catalog.mergeModelCatalog([])) {
        assert.equal(product.price, null)
        assert.equal(product.price_on_inquiry, true)
        assert.equal(product.in_stock, false)
        assert.equal(product.stock_quantity, 0)
        assert.equal(product.storage_size, '')
        // No invented unit facts (critic HIGH 3).
        assert.equal(product.condition, null)
        assert.equal(product.network, null)
        assert.equal(product.is_tax_exempt, null)
        assert.equal(product.is_featured, false)
        assert.equal(product.color, '')
        assert.equal(catalog.isQuoteOnlyModelRow(product), true)
      }
    }],
    ['manifest and source README are not served from public', () => {
      assert.equal(existsSync(join(root, 'public/images/iphone-extra/manifest.json')), false)
      assert.equal(existsSync(join(root, 'public/images/iphone-extra/README.md')), false)
      assert.equal(existsSync(join(root, 'assets/iphone-extra/manifest.json')), true)
      assert.equal(existsSync(join(root, 'assets/iphone-extra/README.md')), true)
    }],
    ['real DB product suppresses its static model (no duplicate)', () => {
      const real = [{ ...catalog.mergeModelCatalog([])[0], id: 'db-1', slug: 'iphone-13-blue', name: 'iPhone 13', model: 'iPhone 13', price: 20000, price_on_inquiry: false, in_stock: true, stock_quantity: 2 }]
      const merged = catalog.mergeModelCatalog(real)
      assert.equal(merged.filter((p) => p.model === 'iPhone 13').length, 1)
      assert.equal(merged.length, 47)
      const proMax = [{ ...real[0], id: 'db-2', slug: 'x', name: 'iPhone 13 Pro Max 256GB', model: 'iPhone 13 Pro Max' }]
      const merged2 = catalog.mergeModelCatalog(proMax)
      assert.equal(merged2.filter((p) => p.slug === 'model-iphone-13-pro-max').length, 0)
      assert.equal(merged2.filter((p) => p.slug === 'model-iphone-13').length, 1)
    }],
    ['unit-only filters exclude model entries', () => {
      assert.equal(catalog.mergeModelCatalog([], { unitOnly: true }).length, 0)
      assert.equal(catalog.mergeModelCatalog([], { category: 'accessories' }).length, 0)
      assert.equal(catalog.mergeModelCatalog([], { search: 'iphone 13' }).length >= 4, true)
      // Arabic search finds the model (ايفون 13).
      const arabic = catalog.mergeModelCatalog([], { search: 'ايفون 13' })
      assert.ok(arabic.some((p) => p.slug === 'model-iphone-13'))
    }],
    ['dedupe covers Apple / Arabic / colour-suffixed listings', () => {
      const base = catalog.mergeModelCatalog([])[0]
      for (const label of ['Apple iPhone 13', 'ايفون 13', 'iPhone 13 - Blue', 'iPhone 13 256GB']) {
        const real = [{ ...base, id: 'db-x', slug: 'listing-x', name: label, model: label }]
        const merged = catalog.mergeModelCatalog(real)
        assert.equal(merged.filter((p) => p.slug === 'model-iphone-13').length, 0, label)
        assert.equal(merged.length, 47, label)
      }
      // ...without swallowing the Pro.
      const pro = [{ ...base, id: 'db-p', slug: 'listing-p', name: 'iPhone 13 Pro', model: 'iPhone 13 Pro' }]
      assert.equal(catalog.mergeModelCatalog(pro).filter((p) => p.slug === 'model-iphone-13').length, 1)
    }],
    ['quote-only seeded placeholder yields to a real listing', () => {
      const base = catalog.mergeModelCatalog([]).find((p) => p.slug === 'model-iphone-15')
      const seeded = { ...base, id: 'db-seed-15' }
      const real = { ...base, id: 'db-real-15', slug: 'apple-iphone-15', name: 'Apple iPhone 15', model: 'Apple iPhone 15', condition: 'new', price: 30000, price_on_inquiry: false }
      const merged = catalog.mergeModelCatalog([seeded, real])
      assert.equal(merged.filter((p) => p.model.includes('iPhone 15') && !p.model.includes('Pro') && !p.model.includes('Plus')).length, 1)
      assert.equal(merged.some((p) => p.id === 'db-seed-15'), false)
    }],
    ['owner-hidden model never resurrects statically', () => {
      const merged = catalog.mergeModelCatalog([], { excludeModelKeys: [catalog.canonicalModelKey('iPhone 13')] })
      assert.equal(merged.some((p) => p.slug === 'model-iphone-13'), false)
      assert.equal(merged.length, 46)
      const rows = [
        { slug: 'iphone-13-blue', name: 'iPhone 13', model: 'iPhone 13', is_visible: false, is_available: true },
        { slug: 'iphone-13-pink', name: 'iPhone 13', model: 'iPhone 13', is_visible: true, is_available: true },
      ]
      // A visible sibling keeps the model; hiding the last one hides it.
      assert.deepEqual(catalog.hiddenModelKeysFromRows(rows), [])
      assert.deepEqual(catalog.hiddenModelKeysFromRows([rows[0]]), ['iphone13'])
    }],
    ['featured initial state is honestly empty, catalog stays full', () => {
      assert.equal(catalog.initialProductsForQuery('featured=1').length, 0)
      assert.equal(catalog.initialProductsForQuery('condition=like_new').length, 0)
      assert.equal(catalog.initialProductsForQuery('').length, 47)
      assert.ok(catalog.initialProductsForQuery('search=' + encodeURIComponent('ايفون 13')).some((p) => p.slug === 'model-iphone-13'))
    }],
  ]

  for (const [name, test] of tests) {
    test()
    process.stdout.write('PASS ' + name + '\n')
  }
  process.stdout.write('\n' + tests.length + ' model-catalog tests passed.\n')
} finally {
  rmSync(output, { recursive: true, force: true })
}
