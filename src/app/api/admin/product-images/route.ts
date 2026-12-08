import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { UploadValidationError, saveUploadedFiles } from '@/lib/uploads'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const formData = await request.formData()
    const files = formData.getAll('files').filter((value): value is File => value instanceof File)

    if (files.length === 0) {
      return jsonError('لازم تختار صورة واحدة على الأقل', 400)
    }

    // Files land under public/images/products/ on disk (see lib/uploads.ts)
    // instead of the Supabase Storage 'product-images' bucket.
    // Validation + compression (real images only, 5 MB, magic bytes;
    // adaptive pipeline: orient + EXIF strip, step-down resize to long
    // edge ≤ 1200, quality search 85 -> 70 with a hard floor of 70, soft
    // ~150 KB target, lossless candidate for flat content) live in
    // saveUploadedFiles; the extension comes from the sniffed output type.
    const uploadedUrls: string[] = []

    for (const file of files) {
      try {
        const { urls } = await saveUploadedFiles([file], 'products')
        uploadedUrls.push(...urls)
      } catch (error) {
        if (error instanceof UploadValidationError) {
          return jsonError(`فشل رفع الصورة: ${error.message}`, 400)
        }
        return fail(error)
      }
    }

    return NextResponse.json({ urls: uploadedUrls })
  } catch (error) {
    return fail(error)
  }
}
