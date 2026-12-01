import { NextRequest, NextResponse } from 'next/server'
import { saveUploadedFiles } from '@/lib/uploads'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

// Multipart file upload (MaintenanceForm / TradeForm / services page).
// Files land under public/images/<subdir>/; the response carries their
// public URLs. Accepts `subdir` (default 'uploads') in the form data.
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData
      .getAll('files')
      .filter((entry): entry is File => entry instanceof File)

    if (files.length === 0) {
      return jsonError('لا توجد ملفات للرفع', 400)
    }

    const subdir = (formData.get('subdir') as string | null)?.trim() || 'uploads'
    const { urls } = await saveUploadedFiles(files, subdir)

    return NextResponse.json({ urls }, { status: 201 })
  } catch (error) {
    return fail(error)
  }
}
