import { NextRequest, NextResponse } from 'next/server'
import { getPool } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import { SESSION_COOKIE_NAME, verifySessionCookieValue } from '@/lib/session-cookie'

export const dynamic = 'force-dynamic'

type AddressInput = {
  label: string
  recipient_name: string
  recipient_phone: string
  address_line: string
  city: string
  district?: string
  building?: string
  apartment?: string
  landmark?: string
  latitude?: number | null
  longitude?: number | null
  is_default?: boolean
}

function getSessionId(request: NextRequest): string | null {
  return verifySessionCookieValue(request.cookies.get(SESSION_COOKIE_NAME)?.value)
}

function clean(value: unknown, max: number, required = false): string | null {
  if (typeof value !== 'string') return required ? null : ''
  const result = value.trim()
  if (result.length > max || (required && result.length === 0)) return null
  return result
}

function parseAddress(value: unknown): AddressInput | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  const body = value as Record<string, unknown>
  const label = clean(body.label, 40, true)
  const recipient_name = clean(body.recipient_name, 120, true)
  const recipient_phone = clean(body.recipient_phone, 30, true)
  const address_line = clean(body.address_line, 500, true)
  const city = clean(body.city, 120, true)
  const district = clean(body.district, 120)
  const building = clean(body.building, 80)
  const apartment = clean(body.apartment, 80)
  const landmark = clean(body.landmark, 160)
  const latitude = body.latitude === null || body.latitude === undefined ? null : body.latitude
  const longitude = body.longitude === null || body.longitude === undefined ? null : body.longitude
  if (!label || !recipient_name || !recipient_phone || !address_line || !city ||
      district === null || building === null || apartment === null || landmark === null) return null
  if ((latitude === null) !== (longitude === null)) return null
  if (latitude !== null && (typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90)) return null
  if (longitude !== null && (typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)) return null
  if (typeof body.is_default !== 'undefined' && typeof body.is_default !== 'boolean') return null
  return { label, recipient_name, recipient_phone, address_line, city, district, building, apartment, landmark, latitude, longitude, is_default: body.is_default === true }
}

export async function GET(request: NextRequest) {
  const limited = rateLimit(request, 'customer-addresses-read', 60, 60_000)
  if (limited) return limited
  const sessionId = getSessionId(request)
  if (!sessionId) return jsonError('جلسة العميل غير صالحة. حدّث الصفحة وحاول مرة أخرى.', 401)

  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT set_config('app.customer_session_id', $1, true)", [sessionId])
    const result = await client.query(
      `SELECT id, label, recipient_name, recipient_phone, address_line, city,
              district, building, apartment, landmark, latitude, longitude,
              is_default, created_at, updated_at
       FROM public.customer_addresses
       WHERE session_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [sessionId],
    )
    await client.query('COMMIT')
    return NextResponse.json({ addresses: result.rows })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    return fail(error)
  } finally {
    client.release()
  }
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'customer-addresses-write', 20, 60_000)
  if (limited) return limited
  const sessionId = getSessionId(request)
  if (!sessionId) return jsonError('جلسة العميل غير صالحة. حدّث الصفحة وحاول مرة أخرى.', 401)
  try {
    const input = parseAddress(await request.json())
    if (!input) return jsonError('راجع بيانات عنوان التوصيل وحاول مرة أخرى.', 400)
    const client = await getPool().connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT set_config('app.customer_session_id', $1, true)", [sessionId])
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [sessionId])
      const existing = await client.query('SELECT id FROM public.customer_addresses WHERE session_id = $1 LIMIT 1', [sessionId])
      const makeDefault = input.is_default || existing.rowCount === 0
      if (makeDefault) {
        await client.query('UPDATE public.customer_addresses SET is_default = false WHERE session_id = $1', [sessionId])
      }
      const inserted = await client.query(
        `INSERT INTO public.customer_addresses
          (session_id, label, recipient_name, recipient_phone, address_line, city,
           district, building, apartment, landmark, latitude, longitude, is_default)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         RETURNING id, label, recipient_name, recipient_phone, address_line, city,
                   district, building, apartment, landmark, latitude, longitude, is_default, created_at`,
        [sessionId, input.label, input.recipient_name, input.recipient_phone, input.address_line,
         input.city, input.district, input.building, input.apartment, input.landmark,
         input.latitude, input.longitude, makeDefault],
      )
      await client.query('COMMIT')
      return NextResponse.json({ address: inserted.rows[0] }, { status: 201 })
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(request: NextRequest) {
  const limited = rateLimit(request, 'customer-addresses-delete', 20, 60_000)
  if (limited) return limited
  const sessionId = getSessionId(request)
  if (!sessionId) return jsonError('جلسة العميل غير صالحة.', 401)
  const id = request.nextUrl.searchParams.get('id')
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return jsonError('عنوان التوصيل غير صالح.', 400)
  }
  try {
    const client = await getPool().connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT set_config('app.customer_session_id', $1, true)", [sessionId])
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [sessionId])
      const removed = await client.query(
        'DELETE FROM public.customer_addresses WHERE id = $1 AND session_id = $2 RETURNING id, is_default',
        [id, sessionId],
      )
      if (!removed.rowCount) {
        await client.query('ROLLBACK')
        return jsonError('العنوان غير موجود.', 404)
      }
      if (removed.rows[0].is_default) {
        await client.query(
          `UPDATE public.customer_addresses SET is_default = true
           WHERE id = (SELECT id FROM public.customer_addresses WHERE session_id = $1 ORDER BY created_at DESC LIMIT 1)`,
          [sessionId],
        )
      }
      await client.query('COMMIT')
      return NextResponse.json({ ok: true })
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    return fail(error)
  }
}
