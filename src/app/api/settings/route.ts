import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { queryOne } from '@/lib/db'
import { fail } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

type SiteConfig = Record<string, unknown>

async function getSetting(key: string) {
  return queryOne<{ value: SiteConfig | null }>(
    `SELECT value FROM public.site_settings WHERE "key" = $1`,
    [key],
  )
}

async function upsertSetting(key: string, value: SiteConfig) {
  return queryOne<{ value: SiteConfig | null }>(
    `INSERT INTO public.site_settings ("key", value) VALUES ($1, $2)
     ON CONFLICT ("key") DO UPDATE SET value = EXCLUDED.value
     RETURNING value`,
    [key, value],
  )
}

export async function GET() {
  try {
    const data = await getSetting('site_config')
    return NextResponse.json(data?.value ?? {})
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
    const payload = (await request.json()) as SiteConfig
    const data = await upsertSetting('site_config', payload)
    return NextResponse.json(data?.value ?? {})
  } catch (error) {
    return fail(error)
  }
}
