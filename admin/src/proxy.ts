import { NextResponse, type NextRequest } from 'next/server'
import { getSession } from '@/lib/auth/server'

// Owner-app gate: same contract as the store proxy's admin section —
// /admin/* (except /admin/login) needs a session, and x-pathname is
// stamped so the admin layout can exempt the login page. The layout
// and API routes remain the real authorization boundary.
export async function proxy(request: NextRequest) {
  const requestPath = request.nextUrl.pathname
  const isPublicAdminLogin = requestPath === '/admin/login'

  if (requestPath.startsWith('/admin') && !isPublicAdminLogin) {
    const session = await getSession()
    if (!session?.user) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/admin/login'
      loginUrl.searchParams.set(
        'next',
        `${request.nextUrl.pathname}${request.nextUrl.search}`,
      )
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
