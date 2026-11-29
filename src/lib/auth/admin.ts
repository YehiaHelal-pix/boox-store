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
  // The Neon admin_users table has no shop_id column, so the shop is found
  // through the owner email — the register flow creates exactly one shop
  // per owner email (shops.owner_email = admin_users.email), which is the
  // same 1:1 mapping the old admin_users.shop_id foreign key expressed.
  const row = await queryOne<{
    shop_id: string | null
    shop_name: string | null
    shop_slug: string | null
    shop_active: boolean | null
  }>(
    `SELECT s.id AS shop_id, s.name AS shop_name, s.slug AS shop_slug, s.is_active AS shop_active
     FROM public.admin_users au
     LEFT JOIN public.shops s ON s.owner_email = au.email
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
