import { NextResponse } from 'next/server'
import { isAdminUser, sanitizeAdminNextPath } from '@/lib/auth/admin'

const DEFAULT_ADMIN_USERNAME = 'box2026'

function buildLoginUrl(request: Request, errorCode: 'invalid_credentials' | 'not_admin', nextPath: string) {
  const url = new URL('/admin', request.url)
  url.searchParams.set('error', errorCode)
  url.searchParams.set('next', nextPath)
  return url
}

function getConfiguredAdminIdentity() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? ''
  const adminUsername = process.env.ADMIN_USERNAME?.trim().toLowerCase() || DEFAULT_ADMIN_USERNAME

  return { adminEmail, adminUsername }
}

function resolveAdminEmail(rawUsername: string) {
  const normalizedUsername = rawUsername.trim().toLowerCase()
  const { adminEmail, adminUsername } = getConfiguredAdminIdentity()

  if (!normalizedUsername || !adminEmail) {
    return ''
  }

  if (normalizedUsername === adminUsername) {
    return adminEmail
  }

  return ''
}

function resolveSubmittedEmail(formData: FormData) {
  const email = typeof formData.get('email') === 'string' ? formData.get('email')!.toString().trim().toLowerCase() : ''
  if (email) {
    return email
  }

  const username = typeof formData.get('username') === 'string' ? formData.get('username')!.toString() : ''
  if (username.includes('@')) {
    return username.trim().toLowerCase()
  }

  return resolveAdminEmail(username)
}

export async function POST(request: Request) {
  const formData = await request.formData()
  const password = typeof formData.get('password') === 'string' ? formData.get('password')!.toString() : ''
  const nextValue = typeof formData.get('next') === 'string' ? formData.get('next')!.toString() : undefined
  const nextPath = sanitizeAdminNextPath(nextValue)
  const email = resolveSubmittedEmail(formData)

  if (!email || !password) {
    return NextResponse.redirect(buildLoginUrl(request, 'invalid_credentials', nextPath), { status: 303 })
  }

  // Sign in through the app's own auth proxy (/api/auth/*), which is the
  // SDK handler: it sets the session cookie on its response. The server
  // API (getAuth().signIn.email) only verifies credentials and returns
  // the session data — it never sets a browser cookie, so a redirect
  // built from it alone would land unauthenticated.
  const authResponse = await fetch(new URL('/api/auth/sign-in/email', request.url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  let authData: { user?: { id: string } } | null = null
  try {
    authData = (await authResponse.json()) as { user?: { id: string } }
  } catch {
    authData = null
  }

  if (!authResponse.ok || !authData?.user) {
    return NextResponse.redirect(buildLoginUrl(request, 'invalid_credentials', nextPath), { status: 303 })
  }

  const isAdmin = await isAdminUser(authData.user.id)

  if (!isAdmin) {
    // No cookies are forwarded, so the browser never receives the
    // session created above — it stays orphaned upstream and expires
    // untouched.
    return NextResponse.redirect(buildLoginUrl(request, 'not_admin', nextPath), { status: 303 })
  }

  const success = NextResponse.redirect(new URL(nextPath, request.url), { status: 303 })
  for (const cookie of authResponse.headers.getSetCookie()) {
    success.headers.append('Set-Cookie', cookie)
  }
  return success
}
