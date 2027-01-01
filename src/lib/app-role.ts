// App-role separation (owner decision 2027-01-01: «لا انا اريده منفصل»).
//
// One codebase, two Vercel projects:
//   - boox-store       (storefront, booxstore.dev)  APP_ROLE unset/'store'
//   - boox-store-admin (owner site, root `admin/`)  APP_ROLE=admin
//
// The admin project is a separate Next app in admin/ whose routes
// re-export the single implementation in ../src. This module governs
// the STORE deployment's admin surface and the registration gate.
//
// Store deployment: serves everything as today until the owner flips
// ADMIN_SEPARATED=true (only after the admin site is live and owner
// login is proven there). Then /admin pages redirect to ADMIN_ORIGIN
// and /api/admin/* answers 404, so no admin surface remains on the
// store domain.
// Admin deployment: serves only /admin/*, /auth/* and /api/* (the
// admin pages call shared APIs; each route keeps its own auth check).
// Storefront pages answer 404 and / redirects to /admin.

export type AppRole = 'store' | 'admin'

export type RoleDecision =
  | { action: 'pass' }
  | { action: 'not-found' }
  | { action: 'redirect-admin-home' }
  | { action: 'redirect-admin-origin' }

export function appRole(env: NodeJS.ProcessEnv = process.env): AppRole {
  return env.APP_ROLE === 'admin' ? 'admin' : 'store'
}

export function adminSeparated(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.ADMIN_SEPARATED === 'true'
}

export function decideRoleAccess(
  pathname: string,
  env: NodeJS.ProcessEnv = process.env,
): RoleDecision {
  if (appRole(env) === 'admin') {
    if (pathname === '/') return { action: 'redirect-admin-home' }
    if (
      pathname.startsWith('/admin') ||
      pathname.startsWith('/auth/') ||
      pathname.startsWith('/api/')
    ) {
      return { action: 'pass' }
    }
    return { action: 'not-found' }
  }

  // Store deployment.
  if (!adminSeparated(env)) return { action: 'pass' }
  if (pathname.startsWith('/api/admin')) return { action: 'not-found' }
  if (pathname.startsWith('/admin')) {
    return env.ADMIN_ORIGIN
      ? { action: 'redirect-admin-origin' }
      : { action: 'not-found' }
  }
  return { action: 'pass' }
}

// Owner-account creation (POST /api/auth/register) is doubly gated:
// the one-time ALLOW_ADMIN_REGISTRATION flag AND, once separation is
// on, the admin deployment only — never the public store domain.
export function registrationAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.ALLOW_ADMIN_REGISTRATION !== 'true') return false
  if (adminSeparated(env) && appRole(env) !== 'admin') return false
  return true
}
