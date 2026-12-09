import { put } from '@vercel/blob'

export type ObjectUpload = {
  url: string
  pathname: string
}

export interface ObjectStorageProvider {
  upload(file: File, pathname: string): Promise<ObjectUpload>
}

/** Object storage is selected on the server, so credentials never reach the browser. */
class VercelBlobProvider implements ObjectStorageProvider {
  async upload(file: File, pathname: string): Promise<ObjectUpload> {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if (!token) throw new Error('Receipt uploads are unavailable: set BLOB_READ_WRITE_TOKEN in the deployment environment.')
    const result = await put(pathname, file, {
      access: 'private',
      addRandomSuffix: true,
      contentType: file.type,
      token,
    })
    return { url: result.url, pathname: result.pathname }
  }
}

export function getObjectStorageProvider(): ObjectStorageProvider {
  return new VercelBlobProvider()
}

/** Accepts URLs from this deployment's Blob store only. */
export function isOwnBlobUrl(value: string): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN ?? ''
  const match = /^vercel_blob_rw_([a-zA-Z0-9-]+)_/.exec(token)
  if (!match) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === `${match[1]}.public.blob.vercel-storage.com`
  } catch {
    return false
  }
}

