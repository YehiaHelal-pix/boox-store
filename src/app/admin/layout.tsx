import { headers } from 'next/headers'
import type { ReactNode } from 'react'
import { requireAdminPage } from '@/lib/auth/admin'
import AdminShell from '@/components/admin/AdminShell'

// Server layout for /admin. The shell is gated on the ADMIN ROLE, not on
// session existence alone: requireAdminPage() redirects unauthenticated
// users to /admin/login and signed-in non-admins (or a disabled shop) to
// /auth/forbidden, so the shell never renders for them.
//
// The login page itself is exempt — it must render without a session.
// The current path arrives via the `x-pathname` request header set by
// src/proxy.ts (server components cannot read the URL directly). If the
// header is ever missing we fail closed and gate (the login page would
// then redirect to itself — a proxy regression that is immediately
// visible, since /admin/login would stop loading).
//
// This is a rendering gate only. The API routes (requireAdminApiAccess)
// stay the real authorization boundary — no data is protected by this
// layout alone.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get('x-pathname')

  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  await requireAdminPage(pathname ?? '/admin')

  return <AdminShell>{children}</AdminShell>
}
