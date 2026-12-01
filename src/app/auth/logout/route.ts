import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  // Sign out through the app's own auth proxy (/api/auth/*), which is the
  // SDK handler: it revokes the session and clears the session cookie on
  // its response. The server API (getAuth().signOut()) only revokes
  // upstream — it never clears the browser cookie.
  const authResponse = await fetch(new URL('/api/auth/sign-out', request.url), {
    method: 'POST',
    headers: { Cookie: request.headers.get('cookie') ?? '' },
  }).catch(() => null)

  const redirectUrl = new URL('/auth/login?message=logged_out', request.url)
  const response = NextResponse.redirect(redirectUrl, { status: 303 })

  for (const cookie of authResponse?.headers.getSetCookie() ?? []) {
    response.headers.append('Set-Cookie', cookie)
  }

  return response
}
