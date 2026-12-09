// Shared guard for the admin support module's routes.
//
// Every admin route in this module runs through `runAdminSupport`:
// same session check, same error mapping, no copy-pasted guard code.
// Mutations also log to the admin activity trail (the control
// center's audit log) through `logSupportAdminAction`.

import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess, type AdminSessionUser } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { ValidationError } from '@/lib/support/validation'
import { fail, jsonError } from '@/lib/api-helpers'

export interface AdminAccess {
  user: AdminSessionUser
  shopId: string | null
  shopSlug: string | null
  shopName: string | null
}

/** Runs an admin handler behind the session check, with error mapping. */
export async function runAdminSupport(
  handler: (access: AdminAccess) => Promise<NextResponse>,
): Promise<NextResponse> {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response
  try {
    return await handler(access)
  } catch (error) {
    if (error instanceof ValidationError) return jsonError(error.message, 400)
    return fail(error)
  }
}

/** Reads a JSON body, or throws ValidationError on malformed JSON. */
export async function readJsonBody(request: NextRequest): Promise<unknown> {
  try {
    const body: unknown = await request.json()
    return body
  } catch {
    throw new ValidationError('جسم الطلب غير صالح')
  }
}

/** One audit-log line for a support admin action (never throws). */
export async function logSupportAdminAction(params: {
  action: string
  entityId?: string | null
  oldData?: Record<string, unknown> | null
  newData?: Record<string, unknown> | null
}): Promise<void> {
  await logAdminActivity({
    action: params.action,
    entityType: 'support',
    entityId: params.entityId ?? null,
    oldData: params.oldData ?? null,
    newData: params.newData ?? null,
  })
}
