import { NextResponse } from 'next/server'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/server'
import { queryOne } from '@/lib/db'

export type AdminSessionUser = {
  id: string
  email: string | null
}

type AdminApiAccess =
  | {
      user: AdminSessionUser
      shopId: string | null
      shopSlug: string | null
      shopName: string | null
    }
  | {
      response: NextResponse
    }

function buildLoginRedirect(nextPath?: string) {
  const target = nextPath && nextPath.startsWith('/admin') ? nextPath : '/admin'
  const search = new URLSearchParams({ next: target })
  return `/admin/login?${search.toString()}`
}

export async function getAuthenticatedUser(): Promise<AdminSessionUser | null> {
  const session = await getSession()

  if (!session?.user) {
    return null
  }

  return {
    id: session.user.id,
    email: session.user.email ?? null,
  }
}

export async function isAdminUser(userId: string) {
  const row = await queryOne<{ id: string }>(
    `SELECT id FROM public.admin_users WHERE user_id = $1 AND is_active = true`,
    [userId],
  )

  return Boolean(row)
}

export async function getAdminShopDetails(userId: string) {
  // Shop resolution: prefer admin_users.shop_id (neon/0003, set by the
  // register flow and backfilled from email for older rows); fall back
  // to the owner-email join only when shop_id is NULL. The email join
  // is case-insensitive (LOWER on both sides) and shops.owner_email is
  // unique case-insensitively since 0003, so the fallback is 1:1.
  const row = await queryOne<{
    shop_id: string | null
    shop_name: string | null
    shop_slug: string | null
    shop_active: boolean | null
  }>(
    `SELECT s.id AS shop_id, s.name AS shop_name, s.slug AS shop_slug, s.is_active AS shop_active
     FROM public.admin_users au
     LEFT JOIN public.shops s
       ON s.id = au.shop_id
       OR (au.shop_id IS NULL AND LOWER(s.owner_email) = LOWER(au.email))
     WHERE au.user_id = $1 AND au.is_active = true`,
    [userId],
  )

  if (!row || !row.shop_id || !row.shop_active) {
    return null
  }

  return {
    shopId: row.shop_id,
    shopName: row.shop_name,
    shopSlug: row.shop_slug,
  }
}

export async function getAdminAuthState() {
  // Separation: on the store deployment after ADMIN_SEPARATED=true an
  // admin session must not unlock internal fields (internal_price,
  // hidden products, inactive categories) through shared routes.
  if (process.env.ADMIN_SEPARATED === 'true' && process.env.APP_ROLE !== 'admin') {
    return { user: null, isAdmin: false, shopId: null, shopSlug: null, shopName: null }
  }

  const user = await getAuthenticatedUser()

  if (!user) {
    return { user: null, isAdmin: false, shopId: null, shopSlug: null, shopName: null }
  }

  const shopDetails = await getAdminShopDetails(user.id)

  return {
    user,
    isAdmin: Boolean(shopDetails),
    shopId: shopDetails?.shopId ?? null,
    shopSlug: shopDetails?.shopSlug ?? null,
    shopName: shopDetails?.shopName ?? null,
  }
}

export async function requireAdminPage(nextPath = '/admin') {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect(buildLoginRedirect(nextPath))
  }

  const shopDetails = await getAdminShopDetails(user.id)

  if (!shopDetails) {
    redirect('/auth/forbidden')
  }

  return user
}

export async function requireAdminApiAccess(): Promise<AdminApiAccess> {
  // Separation (owner decision 2027-01-01): once ADMIN_SEPARATED=true,
  // admin capabilities answer only on the admin deployment
  // (APP_ROLE=admin) — including admin branches of shared routes
  // (orders/products/settings/...) on the public store domain.
  if (process.env.ADMIN_SEPARATED === 'true' && process.env.APP_ROLE !== 'admin') {
    return {
      response: NextResponse.json({ error: 'not_found' }, { status: 404 }),
    }
  }

  const user = await getAuthenticatedUser()

  if (!user) {
    return {
      response: NextResponse.json({ error: 'لازم تسجل دخول الأول' }, { status: 401 }),
    }
  }

  const shopDetails = await getAdminShopDetails(user.id)

  if (!shopDetails) {
    return {
      response: NextResponse.json({ error: 'صلاحيات الإدارة غير صالحة أو المحل معطل' }, { status: 403 }),
    }
  }

  return {
    user,
    shopId: shopDetails.shopId,
    shopSlug: shopDetails.shopSlug,
    shopName: shopDetails.shopName,
  }
}

export function sanitizeAdminNextPath(nextPath?: string) {
  if (!nextPath || !nextPath.startsWith('/admin')) {
    return '/admin'
  }

  return nextPath
}
