import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import {
  CONTENT_ANALYSIS_MAX_EDGE,
  EDGE_LUMINANCE_DELTA,
  FLAT_MAX_DISTINCT_COLORS,
  FLAT_MIN_EDGE_SHARE,
  MAX_UPLOAD_IMAGE_LONG_EDGE,
  UPLOAD_QUALITY_FLOOR,
  UPLOAD_QUALITY_STEPS,
  UPLOAD_TARGET_BYTES,
} from './image-compression'

// File uploads, stored on the server filesystem under
// public/images/<subdir>/ instead of Supabase Storage (the migration plan
// defers object storage — Vercel Blob / R2 — to later; product photos are
// served from public/images/).
//
// NOTE: on read-only serverless filesystems (Vercel) runtime writes fail —
// uploads work on a Node server with a writable disk. A durable object
// store is still pending per the migration plan.
//
// COMPRESSION (added 2026-12-08, owner-approved): every uploaded image
// goes through a MECHANICAL adaptive pipeline in saveUploadedFiles —
// measure, decide, verify; no fixed-quality guess:
//   1. Read + orient: EXIF orientation is applied exactly (rotate/flip),
//      then ALL EXIF/GPS is stripped (sharp writes no metadata unless
//      .withMetadata() is called).
//   2. Content analysis on a downsampled copy (see lib/image-compression.ts
//      for the calibrated measure): photographic vs flat/graphic.
//   3. Multi-step downscale: halve repeatedly until within 2x of the
//      target long edge, then the final resize (classic step-down, keeps
//      sharpness on large downscales). Long edge capped at
//      MAX_UPLOAD_IMAGE_LONG_EDGE. Small images are never upscaled.
//   4. Adaptive quality search (lossy WebP): start at 85, step down
//      85 -> 80 -> 75 -> 70 while the encode is over the ~150 KB target.
//      The floor 70 is HARD and the target is SOFT: if the target cannot
//      be met at 70, ship the 70 encode as-is. A slightly bigger
//      good-looking photo always beats a small bad-looking one.
//   5. Format choice: flat/graphic content also gets a WebP-lossless
//      candidate; the smaller candidate wins. Photographic content is
//      lossy only. NEVER store unstripped input bytes: if every candidate
//      is bigger than the input, fall back to the resized/oriented/
//      stripped image in its ORIGINAL format if that is smaller, otherwise
//      store the smallest STRIPPED candidate even if it is a few KB bigger
//      than the input — a slightly larger file never justifies leaking
//      the uploader's EXIF/GPS. (This branch can only trigger on small
//      already-compressed inputs, so the growth is a few KB at most.)
// The client also compresses best-effort (lib/client-uploads.ts) to save
// bandwidth, but this server step is AUTHORITATIVE: a client failure or a
// direct API call still lands here, so no uncompressed original is ever
// stored. The response contract is unchanged ({ urls }); URLs end in
// .webp except in the rare original-format fallback, where the original
// extension is kept.
//
// SECURITY (hardened 2026-11-29):
// - Only real images are accepted: the extension is DERIVED from magic
//   bytes sniffed server-side, never trusted from the uploaded filename,
//   so .html/.svg/.js can never be planted and served from our origin.
// - `subdir` is restricted to a fixed allowlist and the resolved path is
//   containment-checked, so `../../` cannot escape public/images/.
// - Per-file size cap (5 MB, checked on the INPUT before processing) and
//   per-request file cap (5, enforced by both the route and
//   saveUploadedFiles) bound disk-fill abuse.
// - Pixel budget (security review 2026-12-08, H1): the 5 MB cap is bytes,
//   not pixels — a ≤5 MB file can still decode to 100+ MP and cost seconds
//   of CPU per file. Every sharp call goes through sharpInput() with
//   limitInputPixels, and compressImageBuffer rejects images over
//   MAX_UPLOAD_INPUT_PIXELS from metadata before any pixel is decoded.
// - The compressed OUTPUT is re-sniffed: the written bytes must match the
//   written extension, or the upload is rejected instead of writing an
//   unexpected byte stream.

const PUBLIC_IMAGES_DIR = path.join(process.cwd(), 'public', 'images')

export const MAX_UPLOAD_FILE_SIZE = 5 * 1024 * 1024 // 5 MB
export const MAX_UPLOAD_FILES = 5

// Pixel budget (security review 2026-12-08, H1): 50 MP covers a 48 MP
// phone photo; anything above is wasted for a 1200 px output, and a ≤5 MB
// file can otherwise decode to 100+ MP and cost ~6 s CPU per file.
// Every sharp call in this file goes through sharpInput() so the limit is
// enforced at decode time even if metadata lies; compressImageBuffer also
// rejects over-budget images from metadata before decoding any pixels.
// (Sharp's limit assumes metadata dimensions can be trusted — the
// metadata pre-check below is the defence in depth for lying headers.)
export const MAX_UPLOAD_INPUT_PIXELS = 50_000_000

function sharpInput(buffer: Buffer) {
  return sharp(buffer, { limitInputPixels: MAX_UPLOAD_INPUT_PIXELS })
}

const ALLOWED_SUBDIRS = ['uploads', 'maintenance', 'trade', 'products'] as const

type ImageSignature = {
  ext: 'jpg' | 'png' | 'webp' | 'avif'
  match: (buffer: Buffer) => boolean
}

const IMAGE_SIGNATURES: readonly ImageSignature[] = [
  {
    ext: 'jpg',
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    ext: 'webp',
    match: (b) =>
      b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
  {
    ext: 'avif',
    match: (b) =>
      b.length >= 12 && b.toString('ascii', 4, 8) === 'ftyp' && b.toString('ascii', 8, 12) === 'avif',
  },
]

/** Thrown for client-caused upload rejections; the route maps it to 400. */
export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UploadValidationError'
  }
}

function detectImageExtension(buffer: Buffer): ImageSignature['ext'] | null {
  for (const signature of IMAGE_SIGNATURES) {
    if (signature.match(buffer)) {
      return signature.ext
    }
  }
  return null
}

function sanitizeUploadBaseName(fileName: string) {
  const baseName = fileName
    .normalize('NFKD')
    .replace(/\.[a-zA-Z0-9]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  return baseName || 'upload'
}

function resolveUploadDir(subdir: string): string {
  if (!(ALLOWED_SUBDIRS as readonly string[]).includes(subdir)) {
    throw new UploadValidationError('مجلد الرفع غير مسموح به')
  }

  const dir = path.resolve(PUBLIC_IMAGES_DIR, subdir)
  if (!dir.startsWith(PUBLIC_IMAGES_DIR + path.sep)) {
    throw new UploadValidationError('مجلد الرفع غير مسموح به')
  }

  return dir
}

type ContentKind = 'photo' | 'flat'

type CompressedImage = {
  buffer: Buffer
  extension: ImageSignature['ext']
  /** Lossy WebP quality used, or null when lossless won / nothing was re-encoded. */
  quality: number | null
  /** Content kind the pipeline measured (photo vs flat/graphic). */
  kind: ContentKind
  /** True when the WebP-lossless candidate won (flat content only). */
  lossless: boolean
}

/**
 * Step 2 — content analysis on a downsampled copy of the already-resized
 * base (long edge at most CONTENT_ANALYSIS_MAX_EDGE), raw RGB pixels.
 * It runs on the base, not the original, so a huge input is decoded at
 * full resolution only once (in step 3) instead of twice (security review
 * 2026-12-08, H1). The base is already oriented and stripped, so the
 * .rotate() here is a no-op kept for safety.
 *   D = distinct colors after quantizing each channel to 4 bits.
 *   E = edge share: fraction of horizontal neighbour pairs whose luminance
 *       differs by more than EDGE_LUMINANCE_DELTA.
 * Flat/graphic when D is small (few colors) or E is high (sharp edges:
 * text, screenshots, line art). See lib/image-compression.ts for the
 * calibration table. A misclassification is benign by design (see there).
 */
async function analyzeContent(buffer: Buffer): Promise<{
  kind: ContentKind
  distinctColors: number
  edgeShare: number
}> {
  const { data, info } = await sharpInput(buffer)
    .rotate()
    .resize({
      width: CONTENT_ANALYSIS_MAX_EDGE,
      height: CONTENT_ANALYSIS_MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  const pixel = (x: number, y: number): [number, number, number] => {
    const i = (y * width + x) * channels
    // 1 channel (grey) and 2 channels (grey+alpha) both use the grey value
    // for all three; for 2 channels the alpha byte is never read as a
    // colour, and the last pixel never reads past the buffer.
    if (channels <= 2) return [data[i], data[i], data[i]]
    return [data[i], data[i + 1], data[i + 2]]
  }
  const luminance = ([r, g, b]: [number, number, number]) =>
    0.2126 * r + 0.7152 * g + 0.0722 * b
  const colors = new Set<number>()
  let edges = 0
  let pairs = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y)
      colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4))
      if (x + 1 < width) {
        pairs++
        if (Math.abs(luminance(pixel(x, y)) - luminance(pixel(x + 1, y))) > EDGE_LUMINANCE_DELTA) {
          edges++
        }
      }
    }
  }
  const distinctColors = colors.size
  const edgeShare = pairs === 0 ? 0 : edges / pairs
  const kind: ContentKind =
    distinctColors <= FLAT_MAX_DISTINCT_COLORS || edgeShare >= FLAT_MIN_EDGE_SHARE
      ? 'flat'
      : 'photo'
  return { kind, distinctColors, edgeShare }
}

/**
 * Step 3 — multi-step downscale (classic step-down): halve repeatedly
 * until within 2x of the target long edge, then the final resize. Each
 * intermediate is PNG (lossless) so no generation is ever lossy, and the
 * returned base is the lossless PNG every candidate encode is made from —
 * the quality loop never re-encodes a lossy output. Step 1 (orient) is
 * applied here via .rotate(); sharp writes no metadata unless
 * .withMetadata() is called, so EXIF/GPS is stripped at the same time.
 * Small images are never upscaled.
 */
async function stepDownResize(buffer: Buffer): Promise<{ base: Buffer; width: number; height: number }> {
  const meta = await sharpInput(buffer).metadata()
  if (!meta.width || !meta.height) {
    throw new Error('unreadable image dimensions')
  }
  // metadata() reports stored dimensions; EXIF orientations 5, 6, 7 and 8
  // all swap width/height (rotate 90/270, with or without flip), so the
  // oriented dimensions swap for any of them.
  let width = meta.width
  let height = meta.height
  if (meta.orientation === 5 || meta.orientation === 6 || meta.orientation === 7 || meta.orientation === 8) {
    ;[width, height] = [height, width]
  }

  let current = buffer
  while (Math.max(width, height) > 2 * MAX_UPLOAD_IMAGE_LONG_EDGE) {
    width = Math.max(1, Math.floor(width / 2))
    height = Math.max(1, Math.floor(height / 2))
    current = await sharpInput(current).rotate().resize({ width, height, fit: 'inside' }).png().toBuffer()
  }
  const { data, info } = await sharpInput(current)
    .rotate()
    .resize({
      width: MAX_UPLOAD_IMAGE_LONG_EDGE,
      height: MAX_UPLOAD_IMAGE_LONG_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .png()
    .toBuffer({ resolveWithObject: true })
  return { base: data, width: info.width, height: info.height }
}

/**
 * Step 4 — adaptive quality search (lossy WebP) from the lossless base.
 * HARD floor / SOFT target: start at 85, step down only while the encode
 * is over UPLOAD_TARGET_BYTES, and NEVER go below UPLOAD_QUALITY_FLOOR
 * (70). If the encode at 70 is still over target, ship the 70 encode
 * as-is — a slightly bigger good-looking photo always beats a small
 * bad-looking one. If the first encode (85) is already under target,
 * keep 85; do not step up further.
 */
async function encodeLossyWebp(base: Buffer): Promise<{ buffer: Buffer; quality: number }> {
  let last: Buffer | null = null
  for (const quality of UPLOAD_QUALITY_STEPS) {
    const out = await sharpInput(base).webp({ quality }).toBuffer()
    last = out
    if (out.length <= UPLOAD_TARGET_BYTES || quality === UPLOAD_QUALITY_FLOOR) {
      return { buffer: out, quality }
    }
  }
  // UPLOAD_QUALITY_STEPS always ends at the floor, so the loop always
  // returns above; this only keeps the return type total.
  return { buffer: last as Buffer, quality: UPLOAD_QUALITY_FLOOR }
}

/**
 * Step 5 fallback — the resized/oriented/stripped image in its ORIGINAL
 * format, used only when every WebP candidate is bigger than the input
 * (typical for an already-small file). A single quality-80 JPEG is used
 * here as a fallback-only value, not as the quality decision; PNG is
 * lossless. WebP input has no separate fallback: its lossy candidate
 * already is the original-format encode. AVIF has none either: its AVIF
 * encode is slow CPU (aom encoder) and the lossy WebP candidate already
 * exists, so an AVIF input that reaches here falls through to the
 * smallest stripped WebP candidate instead.
 */
async function encodeOriginalFormat(
  base: Buffer,
  extension: ImageSignature['ext'],
): Promise<Buffer | null> {
  switch (extension) {
    case 'jpg':
      return sharpInput(base).jpeg({ quality: 80 }).toBuffer()
    case 'png':
      return sharpInput(base).png().toBuffer()
    case 'avif':
    case 'webp':
      return null
  }
}

/**
 * Steps 1-5 — the authoritative server-side pipeline. Returns the bytes to
 * write, the extension they belong to ('webp', except in the rare
 * original-format fallback where the original extension is kept), and
 * diagnostics (measured content kind, lossy quality used or null, whether
 * the lossless candidate won) so verification can report exactly what the
 * pipeline decided. Exported for verification; the route uses only
 * buffer/extension.
 *
 * Order matters for the pixel budget (security review 2026-12-08, H1):
 * metadata is read first and over-budget images are rejected before any
 * pixel is decoded; the resize runs next; content analysis runs on the
 * small base, not the original, so a huge input is decoded at full
 * resolution only once.
 *
 * A file that passes the magic-byte sniff but fails to decode here (e.g. a
 * truncated JPEG) is rejected with 400, not stored and not a 500.
 */
export async function compressImageBuffer(
  buffer: Buffer,
  inputExtension: ImageSignature['ext'],
): Promise<CompressedImage> {
  try {
    // Pixel budget, cheap pre-check: metadata() reads headers only and
    // does not decode pixels, so this rejects a 100+ MP file before it
    // can cost seconds of CPU. sharpInput()'s limitInputPixels is the
    // backstop for metadata that lies about the dimensions.
    const meta = await sharpInput(buffer).metadata()
    if (!meta.width || !meta.height || meta.width * meta.height > MAX_UPLOAD_INPUT_PIXELS) {
      throw new UploadValidationError('أبعاد الصورة تتجاوز الحد المسموح (50 ميجابكسل)')
    }
    const { base } = await stepDownResize(buffer)
    const { kind } = await analyzeContent(base)
    const lossy = await encodeLossyWebp(base)
    const candidates: CompressedImage[] = [
      { buffer: lossy.buffer, extension: 'webp', quality: lossy.quality, kind, lossless: false },
    ]
    if (kind === 'flat') {
      // Lossless means zero quality loss by definition, so it never
      // violates the quality guard; keep it only if it is smaller.
      const lossless = await sharpInput(base).webp({ lossless: true }).toBuffer()
      candidates.push({ buffer: lossless, extension: 'webp', quality: null, kind, lossless: true })
    }
    let best = candidates[0]
    for (const candidate of candidates) {
      if (candidate.buffer.length < best.buffer.length) best = candidate
    }
    if (best.buffer.length < buffer.length) return best
    const fallback = await encodeOriginalFormat(base, inputExtension)
    if (fallback && fallback.length < buffer.length) {
      return { buffer: fallback, extension: inputExtension, quality: null, kind, lossless: false }
    }
    // Otherwise store the smallest STRIPPED candidate even if it is a few
    // KB bigger than the input (security review 2026-12-08, M3): the old
    // keep-the-input-bytes branch stored the uploader's EXIF/GPS verbatim
    // under a public URL, contradicting the pipeline's own guarantee that
    // ALL EXIF/GPS is stripped. This branch can only trigger on small
    // already-compressed inputs, so the growth is a few KB at most.
    if (fallback && fallback.length < best.buffer.length) {
      return { buffer: fallback, extension: inputExtension, quality: null, kind, lossless: false }
    }
    return best
  } catch (error) {
    if (error instanceof UploadValidationError) throw error
    throw new UploadValidationError('تعذّرت معالجة الصورة — الملف تالف أو غير مدعوم')
  }
}

export async function saveUploadedFiles(
  files: File[],
  subdir: string,
): Promise<{ paths: string[]; urls: string[] }> {
  if (files.length === 0) {
    throw new UploadValidationError('لا توجد ملفات للرفع')
  }

  if (files.length > MAX_UPLOAD_FILES) {
    throw new UploadValidationError(`الحد الأقصى ${MAX_UPLOAD_FILES} ملفات في المرة الواحدة`)
  }

  const dir = resolveUploadDir(subdir)
  await mkdir(dir, { recursive: true })

  // Two phases (security review 2026-12-08, L3): validate + compress ALL
  // files into memory first, then write them all. If any file fails
  // validation/compression, nothing has been written yet, so no orphan
  // file is left behind with a name no caller can clean up. (A disk
  // failure mid-write can still leave a partial batch; that is a disk
  // error, not a validation failure, and the written names are returned
  // only on full success.)
  const compressedFiles: { name: string; buffer: Buffer }[] = []

  for (const file of files) {
    if (file.size > MAX_UPLOAD_FILE_SIZE) {
      throw new UploadValidationError('حجم الملف يتجاوز الحد المسموح (5 ميجابايت)')
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const extension = detectImageExtension(buffer)

    if (!extension) {
      throw new UploadValidationError('نوع الملف غير مسموح به — الصور فقط (JPG أو PNG أو WebP أو AVIF)')
    }

    // Compress authoritatively (steps 1-5 above), then re-sniff the
    // OUTPUT: the written bytes must match the written extension, so an
    // unexpected byte stream is never stored under a trusted name.
    const compressed = await compressImageBuffer(buffer, extension)
    if (detectImageExtension(compressed.buffer) !== compressed.extension) {
      throw new UploadValidationError('تعذّرت معالجة الصورة — الملف تالف أو غير مدعوم')
    }

    const name = `${sanitizeUploadBaseName(file.name)}-${Date.now()}-${crypto.randomUUID()}.${compressed.extension}`
    compressedFiles.push({ name, buffer: compressed.buffer })
  }

  const paths: string[] = []
  const urls: string[] = []
  for (const { name, buffer } of compressedFiles) {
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
