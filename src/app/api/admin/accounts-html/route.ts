import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { requireAdminApiAccess } from '@/lib/auth/admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  // Security: this page is a legacy admin tool served as static HTML —
  // it must never be served to an unauthenticated visitor.
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const filePath = path.join(process.cwd(), 'src/app/api/admin/accounts-html/invoice-dashboard.html')
    const htmlContent = fs.readFileSync(filePath, 'utf8')
    return new Response(htmlContent, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
        'Content-Security-Policy': "frame-ancestors 'self'",
      },
    })
  } catch (error) {
    console.error('Failed to load accounts page:', error)
    return new Response('عذراً، فشل تحميل صفحة الحسابات.', { status: 500 })
  }
}
