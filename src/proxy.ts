import { NextResponse, type NextRequest } from 'next/server'
import { getSession } from '@/lib/auth/server'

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
export async function proxy(request: NextRequest) {
  const requestPath = request.nextUrl.pathname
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
