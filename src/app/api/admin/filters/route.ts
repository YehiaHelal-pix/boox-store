import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { query } from '@/lib/db'
import { normalizeFilterWritePayload, FilterInputError } from '@/lib/admin-filters'
import { insertRow } from '@/lib/sql-helpers'
import { FILTER_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import type { FilterDefinition } from '@/types/database'

export const dynamic = 'force-dynamic'

type FilterDefinitionWithCategory = FilterDefinition & {
  category: { name_ar: string | null } | null
}

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    const rows = await query<FilterDefinitionWithCategory>(`
      SELECT fd.*,
        CASE WHEN c.id IS NULL THEN NULL
             ELSE jsonb_build_object('name_ar', c.name_ar)
        END AS category
      FROM public.filter_definitions fd
      LEFT JOIN public.categories c ON c.id = fd.category_id
      ORDER BY fd.display_order ASC
    `)
    return NextResponse.json(rows, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError('بيانات الطلب غير صالحة.', 400)
  }

  try {
    const payload = normalizeFilterWritePayload(body)
    const data = await insertRow<FilterDefinition>(
      'public.filter_definitions',
      payload,
      FILTER_WRITE_COLUMNS,
    )

    if (!data) {
      return jsonError('فشل إنشاء الفلتر.', 500)
    }

    await logAdminActivity({
      action: 'create_filter',
      entityType: 'filter',
      entityId: data.id,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    if (error instanceof FilterInputError) {
      return jsonError(error.message, 400)
    }
    return fail(error)
  }
}
