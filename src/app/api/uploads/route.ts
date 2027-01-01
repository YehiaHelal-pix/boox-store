import { NextRequest, NextResponse } from 'next/server'
import { MAX_UPLOAD_FILES, UploadValidationError, saveUploadedFiles } from '@/lib/uploads'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import { requireAdminApiAccess } from '@/lib/auth/admin'

export const dynamic = 'force-dynamic'

// Multipart file upload (MaintenanceForm / TradeForm / services page).
// Files land under public/images/<subdir>/; the response carries their
// public URLs. Accepts `subdir` (default 'uploads') in the form data.
// Validation + compression live in saveUploadedFiles: real images only
// (magic bytes), 5 MB per file, subdir allowlist, path containment — and
// the adaptive pipeline (orient + EXIF strip, step-down resize to long
// edge ≤ 1200, quality search 85 -> 70 with a hard floor of 70 against a
// soft ~150 KB target, lossless candidate for flat content). The stored
// file is always a stripped re-encode — never the input bytes — so a
// slightly bigger stripped candidate may be stored instead of smaller
// unstripped bytes. The response contract is unchanged ({ urls }); URLs
// end in .webp except when the original-format re-encode wins.
export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'uploads', 10, 60_000)
  if (limited) return limited
  try {
    const formData = await request.formData()
    const files = formData
      .getAll('files')
      .filter((entry): entry is File => entry instanceof File)

    if (files.length === 0) {
      return jsonError('لا توجد ملفات للرفع', 400)
    }

    if (files.length > MAX_UPLOAD_FILES) {
      return jsonError(`الحد الأقصى ${MAX_UPLOAD_FILES} ملفات في المرة الواحدة`, 400)
    }

    const rawSubdir = formData.get('subdir')
    if (rawSubdir !== null && typeof rawSubdir !== 'string') {
      return jsonError('مجلد الرفع غير صالح', 400)
    }
    const subdir = (rawSubdir ?? 'uploads').trim() || 'uploads'
    // Product assets are administrative content; public forms must never be
    // able to write into the product-image namespace.
    if (subdir === 'products') {
      const access = await requireAdminApiAccess()
      if ('response' in access) return access.response
    }
    if (!['uploads', 'maintenance', 'trade', 'products'].includes(subdir)) {
      return jsonError('مجلد الرفع غير مسموح به', 400)
    }
    const { urls } = await saveUploadedFiles(files, subdir)

    return NextResponse.json({ urls }, { status: 201 })
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return jsonError(error.message, 400)
    }
    return fail(error)
  }
}
