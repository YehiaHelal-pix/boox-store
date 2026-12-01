import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { saveUploadedFiles } from '@/lib/uploads'
import { errorMessage, jsonError } from '@/lib/api-helpers'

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
    // NOTE: the shared sanitizer defaults an extensionless file to .jpg;
    // the old route-local one defaulted to .png.
    const uploadedUrls: string[] = []

    for (const file of files) {
      try {
        const { urls } = await saveUploadedFiles([file], 'products')
        uploadedUrls.push(...urls)
      } catch (error) {
        return jsonError(`فشل رفع الصورة ${file.name}: ${errorMessage(error)}`, 500)
      }
    }

    return NextResponse.json({ urls: uploadedUrls })
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}
