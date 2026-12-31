import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

try { process.loadEnvFile('.env.local') } catch {}
const key = process.env.MACOSICONS_API_KEY
if (!key) throw new Error('Set MACOSICONS_API_KEY in .env.local or the environment.')
const query = process.argv.slice(2).join(' ').trim()
if (!query || query.length > 100) throw new Error('Usage: node scripts/search-macosicons.mjs <icon name>')
const response = await fetch('https://api.macosicons.com/api/v1/search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': key },
  body: JSON.stringify({ query }),
  signal: AbortSignal.timeout(30000),
})
if (!response.ok) throw new Error('macOSicons search failed: HTTP ' + response.status)
const data = await response.json()
const hits = Array.isArray(data.hits) ? data.hits.map(({ appName, lowResPngUrl, iOSUrl, category, credit, creditUrl }) => ({
  appName, lowResPngUrl, iOSUrl, category, credit, creditUrl, source: 'https://macosicons.com'
})) : []
const folder = resolve('local-icon-search')
await mkdir(folder, { recursive: true })
const file = resolve(folder, query.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'search')
await writeFile(file + '.json', JSON.stringify({ query, fetchedAt: new Date().toISOString(), hits }, null, 2))
console.log('Found ' + (data.totalHits ?? hits.length) + ' icons. Results saved to ' + file + '.json')
