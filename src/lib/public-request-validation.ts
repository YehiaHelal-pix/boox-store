/**
 * Strict validation for anonymous maintenance and trade-in submissions.
 * Keep this boundary independent of database types: request JSON is untrusted.
 */
export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function boundedText(
  value: unknown,
  maxLength: number,
  options: { required?: boolean } = {},
): string | null {
  if (typeof value !== 'string') return null
  const normalized = value.trim()
  if (options.required && normalized.length === 0) return null
  if (normalized.length > maxLength) return null
  return normalized
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export function validatedUploadedImageUrls(value: unknown, subdir: 'maintenance' | 'trade'): string[] | null {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 5) return null

  const prefix = `/images/${subdir}/`
  const filenamePattern = /^[a-z0-9_-]{1,220}-\d{10,}-[0-9a-f-]{36}\.(?:jpg|png|webp|avif)$/
  const urls: string[] = []
  for (const entry of value) {
    if (typeof entry !== 'string' || !entry.startsWith(prefix)) return null
    const filename = entry.slice(prefix.length)
    if (!filenamePattern.test(filename) || filename.includes('..') || filename.includes('/')) return null
    urls.push(entry)
  }
  return urls
}
