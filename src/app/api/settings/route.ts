import { isStorePreview } from '@/lib/store-preview'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { queryOne } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'
import { isSafeSiteLink, type SiteLinkKey } from '@/lib/site-links'

export const dynamic = 'force-dynamic'

type SiteConfig = Record<string, unknown>

// Keys the public storefront actually renders (Contact + Hero). Everything
// else in site_config (payment_number, shop_address, future admin-only keys)
// stays out of the public response — the AI brain reads those server-side
// from the DB (src/lib/support/queries.ts), never through this route.
const PUBLIC_SETTING_KEYS = [
  'whatsapp_number',
  'maps_url',
  'instagram_url',
  'facebook_url',
  'tiktok_url',
  'hero_title',
  'hero_slogan_line1',
  'hero_slogan_line2',
  'hero_stat_products_label',
  'hero_stat_warranty_label',
  'hero_stat_support_label',
  'hero_stat_support_value',
  'hero_stat_warranty_value',
] as const

function publicSiteConfig(value: SiteConfig): SiteConfig {
  const out: SiteConfig = {}
  for (const key of PUBLIC_SETTING_KEYS) {
    const v = value[key]
    // Only plain strings leave the server: no nested objects, no numbers
    // an admin may have stored for internal use.
    if (typeof v !== 'string') continue
    // Link settings leave the server only when https + exact host;
    // the client falls back to the owner's real link otherwise.
    if (key.endsWith('_url') && !isSafeSiteLink(key as SiteLinkKey, v)) continue
    out[key] = v
  }
  return out
}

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
  if (isStorePreview()) { return NextResponse.json({ whatsapp_number: "201113614021" }) }
  try {
    const data = await getSetting('site_config')
    const value: SiteConfig =
      data?.value !== null && typeof data?.value === 'object' && !Array.isArray(data?.value)
        ? data.value
        : {}
    // Admins get the full config (the dashboard editor needs every key);
    // everyone else gets only the public display subset.
    const access = await requireAdminApiAccess()
    if (!('response' in access)) {
      return NextResponse.json(value)
    }
    return NextResponse.json(publicSiteConfig(value))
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
    const payload: unknown = await request.json()
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonError('بيانات الإعدادات غير صالحة', 400)
    }
    const data = await upsertSetting('site_config', payload as SiteConfig)
    return NextResponse.json(data?.value ?? {})
  } catch (error) {
    return fail(error)
  }
}
