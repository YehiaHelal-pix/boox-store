-- Boox Store — 0007: support operations analytics indexes
--
-- Adds indexes for the read-only support overview endpoint and the
-- admin inbox's newest-activity ordering. These indexes cover growing
-- timestamp-based scans; no rows or existing support data are changed.
--
-- IMPORTANT: CREATE INDEX CONCURRENTLY cannot run inside a transaction.
-- Execute this file as a standalone migration outside an explicit
-- transaction. Review the active Neon database before applying it.
--
-- Depends on the support tables from 0002_chat_system.sql.

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_support_conversations_created_at
    ON public.support_conversations (created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_support_conversations_updated_at
    ON public.support_conversations (updated_at DESC, id DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_support_messages_created_at
    ON public.support_messages (created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_support_handoffs_created_at_conversation
    ON public.support_handoffs (created_at DESC, conversation_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_support_handoffs_unresolved_created_at
    ON public.support_handoffs (created_at DESC)
    WHERE resolved_at IS NULL;
