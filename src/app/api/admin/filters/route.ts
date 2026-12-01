import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { query } from '@/lib/db'
import { insertRow } from '@/lib/sql-helpers'
import { FILTER_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { errorMessage, jsonError } from '@/lib/api-helpers'
import type { FilterDefinition } from '@/types/database'

export const dynamic = 'force-dynamic'

// A filter definition with its category's Arabic name, the shape the old
// select('*, category:categories(name_ar)') returned.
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
    return NextResponse.json(rows)
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonError('Internal Server Error', 500)
  }

  try {
    const data = await insertRow<FilterDefinition>(
      'public.filter_definitions',
      body,
      FILTER_WRITE_COLUMNS,
    )

    if (!data) {
      return jsonError('فشل إنشاء الفلتر', 500)
    }

    await logAdminActivity({
      action: 'create_filter',
      entityType: 'filter',
      entityId: data.id,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}
