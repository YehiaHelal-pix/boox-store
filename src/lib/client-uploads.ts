// Client-side file upload: posts files to /api/uploads (multipart) and
// returns their public URLs. One place for the upload call so forms don't
// each re-implement it.
//
// Compression (added 2026-12-08, owner-approved; adapted from the Moza
// Flutter reel): images are compressed in the browser BEFORE upload.
// The pipeline is MECHANICAL, not a fixed-quality guess:
//   1. Decode with EXIF orientation applied (createImageBitmap
//      'from-image', <img> fallback); a canvas re-encode carries no
//      EXIF/GPS, so location data is stripped.
//   2. Multi-step downscale: halve repeatedly until within 2x of the
//      target long edge, then the final resize (classic step-down, keeps
//      sharpness on large downscales). Long edge capped at
//      MAX_UPLOAD_IMAGE_LONG_EDGE.
//   3. Adaptive quality search (lossy WebP only — canvas toBlob cannot do
//      true lossless WebP): start at 85, step down 85 -> 80 -> 75 -> 70
//      while the encode is over the ~150 KB target. The floor 70 is HARD
//      and the target is SOFT: if the target cannot be met at 70, ship the
//      70 encode as-is. A slightly bigger good-looking photo always beats
//      a small bad-looking one. If the first encode (85) is already under
//      target, keep 85.
//   4. NEVER bigger than the input: if every candidate is bigger than the
//      original file, keep the original file.
//
// This is a BEST-EFFORT bandwidth saving only. The server
// (saveUploadedFiles in lib/uploads.ts) runs the FULL pipeline
// authoritatively — including the lossless candidate for flat/graphic
// content, which canvas cannot produce — so if client compression fails
// for any reason we fall back to the original file and nothing is lost:
// the upload is still compressed server-side, never stored uncompressed.
import {
  MAX_UPLOAD_IMAGE_LONG_EDGE,
  UPLOAD_QUALITY_FLOOR,
  UPLOAD_QUALITY_STEPS,
  UPLOAD_TARGET_BYTES,
} from './image-compression'

// Raster formats worth re-encoding in the browser. Anything else (SVG,
// GIF, ...) is returned untouched and left to the server's decision, so
// the server's accept/reject behaviour for those types does not change.
const CLIENT_COMPRESSIBLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])

async function decodeImageBitmap(file: File): Promise<ImageBitmap> {
  // createImageBitmap with imageOrientation 'from-image' applies the EXIF
  // orientation tag, so phone photos don't come out rotated.
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // Fallback: <img> decoding also applies EXIF orientation in modern
    // browsers. The object URL is always revoked.
    const url = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('image decode failed'))
        el.src = url
      })
      return await createImageBitmap(img)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

function drawToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(source, 0, 0, width, height)
  return canvas
}

/**
 * Step-down resize on canvas: halve repeatedly until within 2x of the
 * target size, then the final draw at target size. Returns the final
 * canvas, or null if no 2d context is available.
 */
function stepDownCanvas(bitmap: ImageBitmap): HTMLCanvasElement | null {
  const scale = Math.min(
    1,
    MAX_UPLOAD_IMAGE_LONG_EDGE / Math.max(bitmap.width, bitmap.height),
  )
  const targetWidth = Math.max(1, Math.round(bitmap.width * scale))
  const targetHeight = Math.max(1, Math.round(bitmap.height * scale))

  let current: CanvasImageSource = bitmap
  let width = bitmap.width
  let height = bitmap.height
  while (Math.max(width, height) > 2 * Math.max(targetWidth, targetHeight)) {
    const halfWidth = Math.max(1, Math.floor(width / 2))
    const halfHeight = Math.max(1, Math.floor(height / 2))
    const half = drawToCanvas(current, halfWidth, halfHeight)
    if (!half) return null
    current = half
    width = halfWidth
    height = halfHeight
  }
  return drawToCanvas(current, targetWidth, targetHeight)
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality / 100))
}

/**
 * Compress one image file in the browser (steps 1-4 above). Returns the
 * original file unchanged when: the file is not a compressible raster
 * image, decoding/compression throws, no canvas context is available, or
 * every candidate is LARGER than the original (a small already-compressed
 * file can grow on re-encode). The server compresses authoritatively in
 * all cases.
 */
export async function compressFile(file: File): Promise<File> {
  if (!CLIENT_COMPRESSIBLE_TYPES.has(file.type)) {
    return file
  }
  try {
    const bitmap = await decodeImageBitmap(file)
    const canvas = stepDownCanvas(bitmap)
    bitmap.close()
    if (!canvas) return file
    // Adaptive quality search: HARD floor 70, SOFT ~150 KB target.
    let best: Blob | null = null
    for (const quality of UPLOAD_QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, quality)
      if (!blob) return file
      best = blob
      if (blob.size <= UPLOAD_TARGET_BYTES || quality === UPLOAD_QUALITY_FLOOR) break
    }
    if (!best || best.size >= file.size) return file
    const name = `${file.name.replace(/\.[a-zA-Z0-9]+$/, '')}.webp`
    return new File([best], name, { type: 'image/webp' })
  } catch {
    return file
  }
}

export async function uploadFiles(files: File[], subdir: string): Promise<string[]> {
  const compressedFiles = await Promise.all(files.map((file) => compressFile(file)))
  const formData = new FormData()
  compressedFiles.forEach((file) => formData.append('files', file))
  formData.append('subdir', subdir)

  const response = await fetch('/api/uploads', { method: 'POST', body: formData })
  if (!response.ok) {
    throw new Error('فشل رفع الصور')
  }

  const data = (await response.json()) as { urls: string[] }
  return data.urls
}
