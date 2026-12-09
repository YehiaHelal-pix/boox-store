// /api/admin/support/knowledge/[id] — edit or delete one knowledge row.
//
// PATCH: intent, trigger_phrases, answer_template, is_active (partial).
// DELETE: removes the row entirely. Both are audit-logged.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, readJsonBody, runAdminSupport } from '@/lib/support/admin-guard'
import {
  deleteKnowledgeRow,
  getKnowledgeRow,
  updateKnowledgeRow,
} from '@/lib/support/queries'
import { parseKnowledgeUpdate } from '@/lib/support/validation'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async (access) => {
    const input = parseKnowledgeUpdate(await readJsonBody(request))

    const existing = await getKnowledgeRow(id)
    if (!existing) return jsonError('المعرفة غير موجودة', 404)

    const updated = await updateKnowledgeRow(id, {
      intent: input.intent,
      trigger_phrases: input.triggerPhrases,
      answer_template: input.answerTemplate,
      is_active: input.isActive,
      updated_by: access.user.id,
    })
    if (!updated) return jsonError('تعذر تحديث المعرفة', 500)
    await logSupportAdminAction({
      action: 'support.knowledge.update',
      entityId: id,
      oldData: { intent: existing.intent, is_active: existing.is_active },
      newData: { intent: updated.intent, is_active: updated.is_active },
    })
    return NextResponse.json(updated)
  })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async () => {
    const existing = await getKnowledgeRow(id)
    if (!existing) return jsonError('المعرفة غير موجودة', 404)
    await deleteKnowledgeRow(id)
    await logSupportAdminAction({
      action: 'support.knowledge.delete',
      entityId: id,
      oldData: { intent: existing.intent },
    })
    return NextResponse.json({ ok: true })
  })
}
