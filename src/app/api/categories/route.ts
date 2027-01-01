import { isStorePreview, previewCategories } from '@/lib/store-preview'
import { NextRequest, NextResponse } from 'next/server'
import { getAdminAuthState, requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { slugify } from '@/lib/products'
import { insertRow, selectRows } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import type { Category } from '@/types/database'

export const dynamic = 'force-dynamic'

const IPHONE_CATEGORY: Category = {
  id: 'catalog-iphone', name: 'iPhone', name_ar: 'آيفون', name_en: 'iPhone',
  slug: 'iphone', description: null, icon: null, display_order: 1,
  is_active: true, created_at: '2026-12-31T00:00:00.000Z',
}

export async function GET(request: NextRequest) {
  if (isStorePreview()) { return NextResponse.json(previewCategories) }
  try {
    const { isAdmin } = await getAdminAuthState()

    const rows = await selectRows<Category>('public.categories', {
      where: isAdmin ? undefined : 'is_active = true',
      orderBy: 'name_ar ASC',
    })

    if (rows.length === 0) return NextResponse.json([IPHONE_CATEGORY])
    return NextResponse.json(rows)
  } catch (error) {
    // Keep the catalog filter usable when the database is unreachable;
    // the static model catalog is all iPhone.
    console.error('Categories API fell back to static category:', error instanceof Error ? error.message : error)
    return NextResponse.json([IPHONE_CATEGORY])
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const body = (await request.json()) as {
      name?: string
      name_ar?: string
      slug?: string
      description?: string
      is_active?: boolean
    }

    if (!body.name?.trim() || !body.name_ar?.trim()) {
      return jsonError('بيانات القسم غير مكتملة', 400)
    }

    const insertPayload = {
      name: body.name.trim(),
      name_ar: body.name_ar.trim(),
      slug: body.slug?.trim() || slugify(body.name),
      description: body.description?.trim() || null,
      is_active: body.is_active ?? true,
    }

    const data = await insertRow<Category>(
      'public.categories',
      insertPayload,
      ['name', 'name_ar', 'slug', 'description', 'is_active'],
    )

    if (!data) {
      return jsonError('فشل إنشاء القسم', 500)
    }

    await logAdminActivity({
      action: 'create_category',
      entityType: 'category',
      entityId: data.id,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return fail(error)
  }
}
