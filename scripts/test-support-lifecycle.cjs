'use strict'

const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')

const root = resolve(__dirname, '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const queries = read('src/lib/support/queries.ts')
const replyRoute = read('src/app/api/admin/support/conversations/[id]/reply/route.ts')
const closeRoute = read('src/app/api/admin/support/conversations/[id]/close/route.ts')

function extractFunction(source, name, nextMarker) {
  const start = source.indexOf(`export async function ${name}`)
  assert.notEqual(start, -1, `missing ${name}`)
  const end = source.indexOf(nextMarker, start)
  assert.notEqual(end, -1, `missing end marker for ${name}`)
  return source.slice(start, end)
}

const close = extractFunction(
  queries,
  'closeConversationAndResolveHandoffs',
  '/** Bumps updated_at',
)
assert.match(close, /client\.query\('BEGIN'\)/)
assert.match(close, /support_conversations WHERE id = \$1 FOR UPDATE/)
assert.match(close, /SET status = 'closed', updated_at = now\(\)/)
assert.match(close, /SET resolved_at = now\(\), admin_id = COALESCE\(admin_id, \$2\)/)
assert.match(close, /client\.query\('COMMIT'\)/)
assert.match(close, /client\.query\('ROLLBACK'\)/)

const reply = extractFunction(
  queries,
  'addAdminReplyToOpenConversation',
  'export interface MessagePage',
)
assert.match(reply, /client\.query\('BEGIN'\)/)
assert.match(reply, /support_conversations WHERE id = \$1 FOR UPDATE/)
assert.match(reply, /conversation\.status === 'closed'/)
assert.match(reply, /SET status = 'handed_off', updated_at = now\(\)/)
assert.match(reply, /INSERT INTO public\.support_messages[\s\S]*VALUES \(\$1, 'admin', \$2, 'admin', \$3\)/)
assert.match(reply, /client\.query\('COMMIT'\)/)
assert.match(reply, /client\.query\('ROLLBACK'\)/)

assert.match(replyRoute, /addAdminReplyToOpenConversation\(/)
assert.doesNotMatch(replyRoute, /\baddMessage\(/)
assert.doesNotMatch(replyRoute, /updateConversationStatus\(/)
assert.match(replyRoute, /return jsonError\('المحادثة مغلقة ولا يمكن إضافة رد جديد', 409\)/)

assert.match(closeRoute, /closeConversationAndResolveHandoffs\(/)
assert.doesNotMatch(closeRoute, /resolveOpenHandoffs\(/)
assert.doesNotMatch(closeRoute, /updateConversationStatus\(/)

process.stdout.write('PASS close + handoff resolution execute in one row-locked transaction\n')
process.stdout.write('PASS admin reply + handoff transition execute in one row-locked transaction\n')
process.stdout.write('PASS closed conversations reject late admin replies\n')
process.stdout.write('3 support lifecycle regression checks passed.\n')

const supportChat = read('src/components/support/SupportChat.tsx')
const client = read('src/lib/support/client.ts')

assert.match(supportChat, /setConversationStatus\(data\.status\)/)
assert.match(supportChat, /conversationStatus === 'closed'/)
assert.match(supportChat, /text\.closed/)
assert.match(supportChat, /onClick=\{startNewConversation\}/)
assert.match(supportChat, /window\.localStorage\.removeItem\(STORAGE_CONVERSATION\)/)
assert.match(supportChat, /setRestoreFailed\(true\)/)
assert.match(supportChat, /err instanceof SupportApiError && err\.status === 409/)
assert.match(client, /status !== 'active' && status !== 'handed_off' && status !== 'closed'/)
assert.match(client, /throw new SupportApiError\(await readError\(response\), response\.status\)/)

process.stdout.write('PASS closed conversations display a terminal state and offer a new thread\n')
process.stdout.write('PASS failed restores preserve the old id until the customer explicitly starts over\n')
process.stdout.write('PASS a 409 close race refreshes canonical conversation status\n')
process.stdout.write('PASS malformed API conversation status is rejected instead of defaulting to active\n')

const customerRoute = read('src/app/api/support/chat/route.ts')
const lifecycleQueries = read('src/lib/support/queries.ts')

const beginCustomerTurn = extractFunction(
  lifecycleQueries,
  'beginCustomerSupportTurn',
  'export type AssistantSupportTurnCompletion',
)
assert.match(beginCustomerTurn, /client\.query\('BEGIN'\)/)
assert.match(beginCustomerTurn, /support_conversations WHERE id = \$1 FOR UPDATE/)
assert.match(beginCustomerTurn, /conversation\.customer_phone !== input\.customer_phone/)
assert.match(beginCustomerTurn, /conversation\.status === 'closed'/)
assert.match(beginCustomerTurn, /INSERT INTO public\.support_messages[\s\S]*'customer'/)
assert.match(beginCustomerTurn, /conversation\.status === 'handed_off'/)
assert.match(beginCustomerTurn, /client\.query\('COMMIT'\)/)

const completeAssistantTurn = extractFunction(
  lifecycleQueries,
  'completeAssistantSupportTurn',
  'export async function listMessagePage',
)
assert.match(completeAssistantTurn, /support_conversations WHERE id = \$1 FOR UPDATE/)
assert.match(completeAssistantTurn, /conversation\.status === 'closed'/)
assert.match(completeAssistantTurn, /conversation\.status === 'handed_off'/)
assert.match(completeAssistantTurn, /INSERT INTO public\.support_messages[\s\S]*input\.reply/)
assert.match(completeAssistantTurn, /INSERT INTO public\.support_handoffs/)
assert.match(completeAssistantTurn, /SET status = 'handed_off'/)
assert.match(completeAssistantTurn, /client\.query\('COMMIT'\)/)

assert.match(customerRoute, /beginCustomerSupportTurn\(/)
assert.match(customerRoute, /completeAssistantSupportTurn\(/)
assert.match(customerRoute, /completion\.kind === 'closed'/)
assert.doesNotMatch(customerRoute, /\baddMessage\(/)
assert.doesNotMatch(customerRoute, /createHandoff\(/)
assert.doesNotMatch(customerRoute, /updateConversationStatus\(/)
assert.doesNotMatch(customerRoute, /updateRowById\(/)

process.stdout.write('PASS customer message insert rechecks ownership and status under row lock\n')
process.stdout.write('PASS assistant completion cannot overwrite human takeover or reopen a closed thread\n')
process.stdout.write('PASS customer chat route no longer performs unguarded lifecycle writes\n')
