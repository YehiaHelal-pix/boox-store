import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { queryOne } from '@/lib/db'
import { fail } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

const defaultAnnouncement = {
  is_visible: false,
  text: 'مرحبًا بيك في Boox Store',
  bg_color: '#0f172a',
  text_color: '#ffffff',
}

type Announcement = typeof defaultAnnouncement

export async function GET() {
  try {
    const data = await queryOne<{ value: Announcement | null }>(
      `SELECT value FROM public.site_settings WHERE "key" = $1`,
      ['announcement'],
    )

    return NextResponse.json(data?.value ?? defaultAnnouncement)
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const body = (await request.json()) as Announcement
    const data = await queryOne<{ value: Announcement | null }>(
      `INSERT INTO public.site_settings ("key", value) VALUES ($1, $2)
       ON CONFLICT ("key") DO UPDATE SET value = EXCLUDED.value
       RETURNING value`,
      ['announcement', body],
    )

    return NextResponse.json(data?.value ?? defaultAnnouncement)
  } catch (error) {
    return fail(error)
  }
}
