// /api/admin/support/knowledge — the knowledge editor's list + create.
//
// GET: every knowledge row, newest first (?limit=, ?offset=).
// POST: creates a row (intent, trigger_phrases, answer_template).
// The admin's rows are the system's source of truth: a new row takes
// effect in the next answer — no deploy, no cache to clear.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, readJsonBody, runAdminSupport } from '@/lib/support/admin-guard'
import { createKnowledgeRow, listKnowledgeRows } from '@/lib/support/queries'
import { parseKnowledgeCreate, parsePagination } from '@/lib/support/validation'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  return runAdminSupport(async () => {
    const { limit, offset } = parsePagination(request.nextUrl.searchParams, 100)
    return NextResponse.json(await listKnowledgeRows({ limit, offset }))
  })
}

export async function POST(request: NextRequest) {
  return runAdminSupport(async (access) => {
    const input = parseKnowledgeCreate(await readJsonBody(request))
    const row = await createKnowledgeRow({
      intent: input.intent,
      trigger_phrases: input.triggerPhrases,
      answer_template: input.answerTemplate,
      updated_by: access.user.id,
    })
    if (!row) return jsonError('تعذر إنشاء المعرفة', 500)
    await logSupportAdminAction({
      action: 'support.knowledge.create',
      entityId: row.id,
      newData: { intent: row.intent },
    })
    return NextResponse.json(row, { status: 201 })
  })
}
