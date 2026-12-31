import { put } from '@vercel/blob'

export type ObjectUpload = {
  url: string
  pathname: string
}

// Transitional dual-store Blob access (H2). Vercel's newer Blob
// integration names its variables BLOB_V2_* while the classic store
// uses BLOB_*. During the transition both stores may hold payment
// receipts, so:
//   - WRITES go to exactly one store: V2 when its token exists,
//     otherwise the classic store. Tokens are never mixed in one
//     operation.
//   - READS / URL acceptance honour BOTH stores, each with its own
//     token (matched by the store id embedded in the token/host),
//     until every old receipt has aged out and the legacy token is
//     removed (see NEON-PRODUCTION-LINK-20261231.md).
export interface BlobStore {
  name: 'v2' | 'legacy'
  token: string
  storeId: string | null
}

function storeIdFromToken(token: string): string | null {
  const match = /^vercel_blob_rw_([a-zA-Z0-9-]+)_/.exec(token)
  // Hostnames are case-insensitive and URL parsing lowercases them,
  // while a token's store id may carry mixed case — normalize both
  // sides to lowercase so the same store always matches itself.
  return match ? match[1].toLowerCase() : null
}

export function blobStores(env: NodeJS.ProcessEnv = process.env): BlobStore[] {
  const stores: BlobStore[] = []
  // Tokens pasted into a console often carry surrounding whitespace;
  // trim it so the store id parses and the credential is exact.
  const v2 = env.BLOB_V2_READ_WRITE_TOKEN?.trim()
  const legacy = env.BLOB_READ_WRITE_TOKEN?.trim()
  if (v2) stores.push({ name: 'v2', token: v2, storeId: storeIdFromToken(v2) })
  if (legacy) stores.push({ name: 'legacy', token: legacy, storeId: storeIdFromToken(legacy) })
  return stores
}

/** The single write store: V2 wins when present, else classic. */
export function writeBlobStore(env: NodeJS.ProcessEnv = process.env): BlobStore | null {
  return blobStores(env)[0] ?? null
}

/** Write token (back-compat name). Reads must use blobTokenForUrl. */
export function blobToken(env: NodeJS.ProcessEnv = process.env): string | null {
  return writeBlobStore(env)?.token ?? null
}

function blobHostStoreId(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return null
    const match = /^([a-zA-Z0-9-]+)\.(?:public|private)\.blob\.vercel-storage\.com$/.exec(url.hostname)
    return match ? match[1].toLowerCase() : null
  } catch {
    return null
  }
}

/** Accepts URLs from either configured store (transitional reads). */
export function isOwnBlobUrl(value: string, env: NodeJS.ProcessEnv = process.env): boolean {
  const hostStoreId = blobHostStoreId(value)
  if (!hostStoreId) return false
  return blobStores(env).some((store) => store.storeId !== null && store.storeId === hostStoreId)
}

/**
 * The token that may read this URL: the one belonging to the store in
 * its host. Never another store's token; null when unconfigured.
 */
export function blobTokenForUrl(value: string, env: NodeJS.ProcessEnv = process.env): string | null {
  const hostStoreId = blobHostStoreId(value)
  if (!hostStoreId) return null
  return blobStores(env).find((store) => store.storeId === hostStoreId)?.token ?? null
}

export interface ObjectStorageProvider {
  upload(file: File, pathname: string): Promise<ObjectUpload>
}

/** Object storage is selected on the server, so credentials never reach the browser. */
class VercelBlobProvider implements ObjectStorageProvider {
  async upload(file: File, pathname: string): Promise<ObjectUpload> {
    const store = writeBlobStore()
    if (!store) throw new Error('Receipt uploads are unavailable: set BLOB_V2_READ_WRITE_TOKEN (or BLOB_READ_WRITE_TOKEN) in the deployment environment.')
    const result = await put(pathname, file, {
      access: 'private',
      addRandomSuffix: true,
      contentType: file.type,
      token: store.token,
    })
    return { url: result.url, pathname: result.pathname }
  }
}

export function getObjectStorageProvider(): ObjectStorageProvider {
  return new VercelBlobProvider()
}
