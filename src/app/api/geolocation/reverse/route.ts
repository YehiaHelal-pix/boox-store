import { NextRequest, NextResponse } from 'next/server'
import { jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, 'reverse-geocode', 8, 60_000)
  if (limited) return limited
  const lat = Number(request.nextUrl.searchParams.get('lat'))
  const lon = Number(request.nextUrl.searchParams.get('lon'))
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return jsonError('إحداثيات الموقع غير صالحة.', 400)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 7_000)
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse')
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('lat', String(lat))
    url.searchParams.set('lon', String(lon))
    url.searchParams.set('zoom', '18')
    url.searchParams.set('addressdetails', '1')
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BooxStore/1.0 (customer address lookup; support@booxstore.dev)',
      },
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!response.ok) {
      return NextResponse.json({ error: 'تعذر تحويل الموقع إلى عنوان الآن. يمكنك كتابة العنوان يدوياً.' }, { status: 502 })
    }
    const payload: unknown = await response.json()
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return NextResponse.json({ error: 'لم يتم العثور على عنوان واضح لهذا الموقع.' }, { status: 404 })
    }
    const data = payload as { display_name?: unknown; address?: Record<string, unknown> }
    const address = data.address ?? {}
    const pick = (...keys: string[]) => {
      for (const key of keys) {
        const value = address[key]
        if (typeof value === 'string' && value.trim()) return value.trim()
      }
      return ''
    }
    return NextResponse.json({
      display_name: typeof data.display_name === 'string' ? data.display_name : '',
      address: {
        road: pick('road', 'pedestrian', 'residential', 'footway'),
        neighbourhood: pick('neighbourhood', 'quarter', 'suburb'),
        district: pick('city_district', 'county', 'state_district'),
        city: pick('city', 'town', 'village', 'municipality'),
        postcode: pick('postcode'),
        country: pick('country'),
      },
      coordinates: { latitude: lat, longitude: lon },
      attribution: '© OpenStreetMap contributors',
    })
  } catch {
    return NextResponse.json({ error: 'انتهت مهلة تحديد العنوان. يمكنك إدخال بياناته يدوياً.' }, { status: 504 })
  } finally {
    clearTimeout(timeout)
  }
}
