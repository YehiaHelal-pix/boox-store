import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { appRole } from '@/lib/app-role'

export const dynamic = 'force-dynamic'

// Admin-deployment DB probe: proves which database/role the admin
// DATABASE_URL actually reaches and whether that role holds the
// privileges the register flow needs. Gated by the bootstrap code
// header so it is never a public oracle; returns no secrets.
export async function GET(request: NextRequest) {
  const expected = process.env.ADMIN_BOOTSTRAP_CODE?.trim()
  const provided = request.headers.get('x-bootstrap-code') ?? ''
  const codeOk =
    !!expected &&
    provided.length === expected.length &&
    timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
  if (appRole() !== 'admin' || !codeOk) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }
  try {
    const row = await queryOne<Record<string, unknown>>(
      `SELECT current_database() AS db, current_user AS role,
              to_regclass('public.shops') IS NOT NULL AS shops_exists,
              has_table_privilege(current_user, 'public.shops', 'SELECT') AS shops_select,
              has_table_privilege(current_user, 'public.shops', 'INSERT') AS shops_insert,
              has_table_privilege(current_user, 'public.smart_invoice_data', 'INSERT') AS seed_insert,
              has_table_privilege(current_user, 'public.admin_users', 'SELECT') AS admin_select,
              has_table_privilege(current_user, 'public.admin_users', 'INSERT') AS admin_insert,
              EXISTS (SELECT 1 FROM information_schema.columns
                      WHERE table_schema = 'public' AND table_name = 'admin_users'
                        AND column_name = 'shop_id') AS admin_shop_id`,
    )
    return NextResponse.json({ ok: true, ...row })
  } catch (error) {
    console.error(
      '[health/db] probe failed:',
      error instanceof Error ? `${(error as { code?: string }).code ?? ''} ${error.message}` : 'unknown',
    )
    return NextResponse.json({ ok: false, error: 'probe_failed' }, { status: 500 })
  }
}
