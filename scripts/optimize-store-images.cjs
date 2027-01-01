const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')
const root = path.resolve('public')
const folders = ['images/iphone-official', 'images/boox-showcase', 'images/iphone-cutouts']
async function main() {
  const manifest = {}
  for (const folder of folders) {
    const files = await fs.readdir(path.join(root, folder)).catch(() => [])
    for (const file of files) {
      if (!/\.(png|jpe?g|webp)$/i.test(file)) continue
      const source = '/' + folder + '/' + file
      const id = Buffer.from(source).toString('base64url')
      const out = path.join(root, 'images/optimized')
      await fs.mkdir(out, { recursive: true })
      try {
        const meta = await sharp(path.join(root, folder, file)).metadata()
        const widths = [...new Set([360, 720, Math.min(1200, meta.width || 1200)])].filter(w => w <= (meta.width || 1200))
        const variants = []
        for (const width of widths) {
          const name = id + '-' + width + '.webp'
          await sharp(path.join(root, folder, file)).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 3 }).toFile(path.join(out, name))
          variants.push({ width, src: '/images/optimized/' + name })
        }
        manifest[source] = variants
      } catch (error) { console.error(file, error.message) }
    }
  }
  await fs.writeFile('src/lib/optimized-images.json', JSON.stringify(manifest))
  console.log('Optimized', Object.keys(manifest).length, 'images')
}
main().catch(e => { console.error(e); process.exitCode = 1 })
