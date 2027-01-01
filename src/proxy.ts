import { NextResponse, type NextRequest } from 'next/server'
import { getSession } from '@/lib/auth/server'
import {
  canonicalModelKey,
  findModelCatalogEntry,
  MODEL_CATALOG,
} from '@/lib/model-catalog'
import { fetchHiddenModelKeys } from '@/lib/hidden-models'
import { decideRoleAccess } from '@/lib/app-role'

// Auth gate for the admin area. The public storefront stays open: only
// /admin/* (except /admin/login itself) requires a signed-in session.
//
// The Neon middleware helper (getAuth().middleware()) does not fit here —
// it protects every route by default, which would send unauthenticated
// storefront visitors to a login page. A getSession() gate keeps the
// original Supabase updateSession behavior: gate /admin only, pass
// everything else through untouched. getSession() is fail-soft when auth
// is not configured, so the build (no env vars) never throws here.
//
// The gate also stamps the current path onto the request as `x-pathname`
// (admin paths only) so the server layout (src/app/admin/layout.tsx) can
// tell /admin/login apart from the gated pages and exempt it.
const MODEL_PAGE_SLUGS = new Set(MODEL_CATALOG.map((entry) => entry.slug))

// Owner-hidden models get a real 404 too, decided before streaming.
// Short cache; DB unreachable = pass through to the page fallback.
let hiddenKeysCache: { at: number; keys: string[] } | null = null
async function hiddenModelKeys(): Promise<string[]> {
  if (!process.env.DATABASE_URL) return []
  if (hiddenKeysCache && Date.now() - hiddenKeysCache.at < 10_000) return hiddenKeysCache.keys
  const keys = await fetchHiddenModelKeys()
  hiddenKeysCache = { at: Date.now(), keys }
  return keys
}

function modelNotFoundResponse(): NextResponse {
  return new NextResponse(
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>404 | بوكس ستور</title><meta name="robots" content="noindex"></head><body><h1>404</h1><p>عذراً، الصفحة غير موجودة</p><p><a href="/">العودة للرئيسية</a></p></body></html>',
    { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } },
  )
}

export async function proxy(request: NextRequest) {
  const requestPath = request.nextUrl.pathname

  // App-role separation (src/lib/app-role.ts): the admin deployment
  // (APP_ROLE=admin) serves only the owner surface; the store
  // deployment closes its admin surface once ADMIN_SEPARATED=true.
  const roleDecision = decideRoleAccess(requestPath)
  if (roleDecision.action === 'not-found') {
    return requestPath.startsWith('/api/')
      ? NextResponse.json({ error: 'not_found' }, { status: 404 })
      : modelNotFoundResponse()
  }
  if (roleDecision.action === 'redirect-admin-home') {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    return NextResponse.redirect(url)
  }
  if (roleDecision.action === 'redirect-admin-origin') {
    try {
      const target = new URL(requestPath, process.env.ADMIN_ORIGIN)
      target.search = request.nextUrl.search
      return NextResponse.redirect(target)
    } catch {
      return modelNotFoundResponse()
    }
  }

  // Model pages: unknown slugs are a real HTTP 404 and the 18 Pro
  // duplicate path redirects — decided here, before page streaming
  // commits to a 200 status (Next streaming HTTP contract).
  const modelMatch = /^\/iphone\/([^/]+)$/.exec(requestPath)
  if (modelMatch) {
    let model: string
    try {
      model = decodeURIComponent(modelMatch[1])
    } catch {
      // Malformed percent-encoding (e.g. /iphone/%E0%A4%A) is a
      // not-found URL, never a 500.
      return modelNotFoundResponse()
    }
    if (model === 'iphone-18-pro' || model === 'iphone-18-pro-max') {
      const url = request.nextUrl.clone()
      url.pathname = model === 'iphone-18-pro' ? '/iphone/18-pro' : '/iphone/18-pro-max'
      return NextResponse.redirect(url)
    }
    if (model !== '18-pro' && model !== '18-pro-max' && !MODEL_PAGE_SLUGS.has(model)) {
      const entry = findModelCatalogEntry(model)
      if (entry) {
        const url = request.nextUrl.clone()
        url.pathname = entry.slug === 'iphone-18-pro'
          ? '/iphone/18-pro'
          : entry.slug === 'iphone-18-pro-max'
            ? '/iphone/18-pro-max'
            : `/iphone/${entry.slug}`
        return NextResponse.redirect(url)
      }
      return modelNotFoundResponse()
    }
    const entry = findModelCatalogEntry(model)
    if (entry) {
      try {
        if ((await hiddenModelKeys()).includes(canonicalModelKey(entry.name))) {
          return modelNotFoundResponse()
        }
      } catch {
        // DB unreachable: the page serves the quote-only catalog
        // (documented cold-instance limit for unseen hides).
      }
    }
  }
  const isPublicAdminLogin = requestPath === '/admin/login'

  if (requestPath.startsWith('/admin') && !isPublicAdminLogin) {
    const session = await getSession()

    if (!session?.user) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/admin/login'
      loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`)
      return NextResponse.redirect(loginUrl)
    }
  }

  if (requestPath.startsWith('/admin')) {
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-pathname', requestPath)
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
