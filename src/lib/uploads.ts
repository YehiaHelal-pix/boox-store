import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'

// File uploads, now stored on the server filesystem under
// public/images/<subdir>/ instead of Supabase Storage (the migration plan
// defers object storage — Vercel Blob / R2 — to later; product photos are
// served from public/images/).
//
// NOTE: on read-only serverless filesystems (Vercel) runtime writes fail —
// uploads work on a Node server with a writable disk. A durable object
// store is still pending per the migration plan.
//
// Paths are returned relative to public/images (e.g. 'products/abc.jpg')
// so callers can delete them with deleteUploadedFiles; URLs are the public
// paths served by Next.js (e.g. '/images/products/abc.jpg').

const PUBLIC_IMAGES_DIR = path.join(process.cwd(), 'public', 'images')

function sanitizeUploadName(fileName: string) {
  const normalized = fileName.normalize('NFKD')
  const extMatch = normalized.match(/\.[a-zA-Z0-9]+$/)
  const extension = extMatch?.[0]?.toLowerCase() ?? '.jpg'
  const baseName = normalized
    .replace(/\.[a-zA-Z0-9]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  return `${baseName || 'upload'}-${Date.now()}-${crypto.randomUUID()}${extension}`
}

export async function saveUploadedFiles(
  files: File[],
  subdir: string,
): Promise<{ paths: string[]; urls: string[] }> {
  const dir = path.join(PUBLIC_IMAGES_DIR, subdir)
  await mkdir(dir, { recursive: true })

  const paths: string[] = []
  const urls: string[] = []

  for (const file of files) {
    const name = sanitizeUploadName(file.name)
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(dir, name), buffer)
    paths.push(`${subdir}/${name}`)
    urls.push(`/images/${subdir}/${name}`)
  }

  return { paths, urls }
}

export async function deleteUploadedFiles(paths: string[]) {
  for (const relativePath of paths) {
    // Only ever delete inside public/images.
    const resolved = path.join(PUBLIC_IMAGES_DIR, relativePath)
    if (!resolved.startsWith(PUBLIC_IMAGES_DIR + path.sep)) continue
    try {
      await unlink(resolved)
    } catch {
      // Missing file: nothing to clean up.
    }
  }
}
