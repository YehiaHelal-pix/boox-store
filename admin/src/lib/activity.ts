import { query } from '@/lib/db';
export async function logAdminActivity(input: {
  action: string;
  entityType: string;
  entityId?: string;
  adminId: string;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    await query(
      'INSERT INTO public.admin_activity_log (action, entity_type, entity_id, admin_id, old_data, new_data) VALUES ($1,$2,$3,$4,$5,$6)',
      [
        input.action,
        input.entityType,
        input.entityId ?? null,
        input.adminId,
        input.oldData ?? null,
        input.newData ?? null,
      ],
    );
  } catch (error) {
    console.error('Admin activity audit log failed:', { action: input.action, error });
  }
}
