import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { selectRows, updateRowById } from '@/lib/sql-helpers'
import { HOMEPAGE_SECTION_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { errorMessage, jsonError } from '@/lib/api-helpers'
import type { HomepageSection } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    const rows = await selectRows<HomepageSection>('public.homepage_sections', {
      orderBy: 'display_order ASC',
    })
    return NextResponse.json(rows)
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}

export async function PUT(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonError('Internal Server Error', 500)
  }

  try {
    const { id, ...updateData } = body as { id?: string } & Record<string, unknown>

    // The original failed inside .single() when the id did not exist;
    // that surfaced as a 500. Keep the status.
    const data = await updateRowById<HomepageSection>(
      'public.homepage_sections',
      updateData,
      HOMEPAGE_SECTION_WRITE_COLUMNS,
      String(id ?? ''),
    )

    if (!data) {
      return jsonError('القسم غير موجود', 500)
    }

    await logAdminActivity({
      action: 'update_homepage_section',
      entityType: 'homepage_section',
      entityId: String(id ?? ''),
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data)
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}
