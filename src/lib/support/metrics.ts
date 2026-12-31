// Read-only operational metrics for the separate Boox Store admin inbox.
// All time windows are calculated by Postgres so every admin session sees
// the same snapshot. The query intentionally returns aggregates only;
// customer names, phone numbers, message bodies and order data never leave
// the support data layer through this endpoint.

import { queryOne } from '@/lib/db'

export interface SupportOverviewMetrics {
  generated_at: string
  period_days: 30
  conversations: {
    active: number
    waiting_for_team: number
    closed: number
    created_today: number
    created_last_30_days: number
    handoff_rate_percent_last_30_days: number
    last_activity_at: string | null
  }
  handoffs: { unresolved: number }
  messages: { customer_today: number; total_today: number }
  proposals: { pending: number }
  first_response: {
    sample_size: number
    average_seconds: number | null
    median_seconds: number | null
  }
}

interface SupportOverviewRow {
  generated_at: string
  active_conversations: number
  waiting_for_team: number
  closed_conversations: number
  conversations_created_today: number
  conversations_created_last_30_days: number
  handoffs_created_last_30_days: number
  handoff_rate_percent_last_30_days: number
  last_activity_at: string | null
  unresolved_handoffs: number
  customer_messages_today: number
  total_messages_today: number
  pending_proposals: number
  first_response_sample_size: number
  first_response_average_seconds: number | null
  first_response_median_seconds: number | null
}

/**
 * Produces one bounded aggregate snapshot for the support operations view.
 *
 * "First response" means the first admin-authored message after the first
 * customer-authored message in a conversation created in the last 30 days.
 * It excludes automated rule replies and is not an SLA promise.
 * "Today" uses the store's Africa/Cairo calendar day. The 30-day handoff
 * rate counts distinct conversations created in that same 30-day period
 * that received at least one handoff, including ones later closed.
 */
export async function getSupportOverview(): Promise<SupportOverviewMetrics> {
  const row = await queryOne<SupportOverviewRow>(
    `WITH conversation_summary AS (
       SELECT
         COUNT(*) FILTER (WHERE status = 'active')::int AS active_conversations,
         COUNT(*) FILTER (WHERE status = 'handed_off')::int AS waiting_for_team,
         COUNT(*) FILTER (WHERE status = 'closed')::int AS closed_conversations,
         COUNT(*) FILTER (
           WHERE created_at >= (
             date_trunc('day', now() AT TIME ZONE 'Africa/Cairo')
             AT TIME ZONE 'Africa/Cairo'
           )
         )::int AS conversations_created_today,
         COUNT(*) FILTER (
           WHERE created_at >= now() - INTERVAL '30 days'
         )::int AS conversations_created_last_30_days,
         MAX(updated_at) AS last_activity_at
       FROM public.support_conversations
     ),
     handoff_summary AS (
       SELECT
         COUNT(*) FILTER (WHERE h.resolved_at IS NULL)::int AS unresolved_handoffs,
         COUNT(DISTINCT h.conversation_id) FILTER (
           WHERE h.created_at >= now() - INTERVAL '30 days'
             AND c.created_at >= now() - INTERVAL '30 days'
         )::int AS handoffs_created_last_30_days
       FROM public.support_handoffs h
       JOIN public.support_conversations c ON c.id = h.conversation_id
     ),
     message_summary AS (
       SELECT
         COUNT(*) FILTER (
           WHERE created_at >= (
             date_trunc('day', now() AT TIME ZONE 'Africa/Cairo')
             AT TIME ZONE 'Africa/Cairo'
           ) AND role = 'customer'
         )::int AS customer_messages_today,
         COUNT(*) FILTER (
           WHERE created_at >= (
             date_trunc('day', now() AT TIME ZONE 'Africa/Cairo')
             AT TIME ZONE 'Africa/Cairo'
           )
         )::int AS total_messages_today
       FROM public.support_messages
     ),
     proposal_summary AS (
       SELECT COUNT(*)::int AS pending_proposals
       FROM public.support_proposals
       WHERE status = 'pending'
     ),
     first_customer_per_conversation AS (
       SELECT
         c.id,
         MIN(m.created_at) AS first_customer_at
       FROM public.support_conversations c
       JOIN public.support_messages m ON m.conversation_id = c.id
       WHERE c.created_at >= now() - INTERVAL '30 days'
         AND m.created_at >= now() - INTERVAL '30 days'
         AND m.role = 'customer'
       GROUP BY c.id
     ),
     first_response_per_conversation AS (
       SELECT
         fc.id,
         fc.first_customer_at,
         MIN(m.created_at) FILTER (
           WHERE m.role = 'admin' AND m.created_at >= fc.first_customer_at
         ) AS first_admin_at
       FROM first_customer_per_conversation fc
       LEFT JOIN public.support_messages m ON m.conversation_id = fc.id
       GROUP BY fc.id, fc.first_customer_at
     ),
     response_summary AS (
       SELECT
         COUNT(*) FILTER (WHERE first_admin_at IS NOT NULL)::int
           AS first_response_sample_size,
         AVG(EXTRACT(EPOCH FROM (first_admin_at - first_customer_at)))
           FILTER (WHERE first_admin_at IS NOT NULL)::double precision
           AS first_response_average_seconds,
         PERCENTILE_CONT(0.5) WITHIN GROUP (
           ORDER BY EXTRACT(EPOCH FROM (first_admin_at - first_customer_at))
         ) FILTER (WHERE first_admin_at IS NOT NULL)
           AS first_response_median_seconds
       FROM first_response_per_conversation
     )
     SELECT
       now()::text AS generated_at,
       cs.active_conversations,
       cs.waiting_for_team,
       cs.closed_conversations,
       cs.conversations_created_today,
       cs.conversations_created_last_30_days,
       hs.handoffs_created_last_30_days,
       hs.unresolved_handoffs,
       ms.customer_messages_today,
       ms.total_messages_today,
       ps.pending_proposals,
       rs.first_response_sample_size,
       rs.first_response_average_seconds,
       rs.first_response_median_seconds,
       cs.last_activity_at,
       CASE
         WHEN cs.conversations_created_last_30_days = 0 THEN 0::double precision
         ELSE ROUND(
           100.0 * hs.handoffs_created_last_30_days
           / cs.conversations_created_last_30_days,
           1
         )::double precision
       END AS handoff_rate_percent_last_30_days
     FROM conversation_summary cs
     CROSS JOIN handoff_summary hs
     CROSS JOIN message_summary ms
     CROSS JOIN proposal_summary ps
     CROSS JOIN response_summary rs`,
  )

  if (!row) throw new Error('تعذر تحميل مؤشرات خدمة العملاء')

  return {
    generated_at: row.generated_at,
    period_days: 30,
    conversations: {
      active: row.active_conversations,
      waiting_for_team: row.waiting_for_team,
      closed: row.closed_conversations,
      created_today: row.conversations_created_today,
      created_last_30_days: row.conversations_created_last_30_days,
      handoff_rate_percent_last_30_days: row.handoff_rate_percent_last_30_days,
      last_activity_at: row.last_activity_at,
    },
    handoffs: { unresolved: row.unresolved_handoffs },
    messages: {
      customer_today: row.customer_messages_today,
      total_today: row.total_messages_today,
    },
    proposals: { pending: row.pending_proposals },
    first_response: {
      sample_size: row.first_response_sample_size,
      average_seconds: row.first_response_average_seconds,
      median_seconds: row.first_response_median_seconds,
    },
  }
}
