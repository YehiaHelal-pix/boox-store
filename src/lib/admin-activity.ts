import { query } from '@/lib/db'

export async function logAdminActivity(params: {
  action: string
  entityType: string
  entityId?: string | null
  oldData?: Record<string, unknown> | null
  newData?: Record<string, unknown> | null
}) {
  const { action, entityType, entityId = null, oldData = null, newData = null } = params

  try {
    await query(
      `INSERT INTO public.admin_activity_log (action, entity_type, entity_id, old_data, new_data)
       VALUES ($1, $2, $3, $4, $5)`,
      [action, entityType, entityId, oldData, newData],
    )
  } catch (error) {
    console.error('Failed to write admin activity log:', error instanceof Error ? error.message : error)
  }
}
