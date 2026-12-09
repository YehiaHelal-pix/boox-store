-- ============================================================
-- Boox Store — 0002: AI customer-service system
-- REVIEWED 2026-11-29. File only — NOT run on the live Neon DB yet.
-- Run only after review, in the same way as 0001_init.sql.
-- Companion spec: AI-CUSTOMER-SERVICE-SYSTEM.md
--
-- Depends on 0001: public.set_updated_at() and the pg_trgm extension.
-- All statements are idempotent (IF NOT EXISTS / DROP TRIGGER IF EXISTS
-- / ON CONFLICT DO NOTHING) so the file can be re-run safely.
--
-- Review notes vs the draft:
--   * Triggers now DROP first, matching 0001 (the draft's plain
--     CREATE TRIGGER fails on a second run).
--   * support_conversations gains `language` ('ar' | 'en') so the
--     brain answers in the customer's language, and a composite
--     (status, created_at DESC) index for the admin inbox listing.
--   * NEW table support_proposals: unmatched phrasings the system
--     did not understand, collapsed by normalized phrase with an
--     occurrences counter. The admin approves/rejects them from the
--     admin side; an approval creates a support_knowledge row.
--     Learning is admin-approved only — a customer can never teach
--     the system a wrong price or promise.
--   * Seed knowledge rows (fixed UUIDs, ON CONFLICT DO NOTHING):
--     greeting, payment_methods, delivery, warranty, human.
--     Their answer templates contain NO price, NO date, NO promise —
--     only placeholders ({payment_number}, {whatsapp_number},
--     {shop_address}) filled at answer time from site_settings,
--     so a template can never contradict the live store data.
--   * `source` on support_messages keeps the spec's values
--     ('rule' | 'llm' | 'admin'), plus 'customer' for messages the
--     customer wrote (so the guardrail's source semantics stay clean).
--     The in-house brain writes 'rule'; 'llm' stays reserved for a
--     future owner-approved provider.
-- ============================================================

-- Conversations with customers (identity by phone, as in the rest of the store)
CREATE TABLE IF NOT EXISTS public.support_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_phone TEXT NOT NULL,
    customer_name TEXT,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'handed_off', 'closed')),
    language TEXT NOT NULL DEFAULT 'ar'
        CHECK (language IN ('ar', 'en')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_support_conversations_phone
    ON public.support_conversations (customer_phone);
CREATE INDEX IF NOT EXISTS idx_support_conversations_status_created
    ON public.support_conversations (status, created_at DESC);

-- Every message in a conversation, with its source (who/what answered)
CREATE TABLE IF NOT EXISTS public.support_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL
        REFERENCES public.support_conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('customer', 'system', 'admin')),
    body TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'rule'
        CHECK (source IN ('rule', 'llm', 'admin', 'customer')),
    -- 'customer' marks messages the customer wrote; auto-answers are
    -- 'rule' (in-house brain) or 'llm' (future owner-approved provider),
    -- admin replies are 'admin'. The guardrail reads this column.
    source_ref TEXT, -- e.g. knowledge id, or intent name for rule answers
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_support_messages_conversation
    ON public.support_messages (conversation_id, created_at);

-- Admin-defined knowledge: the system's source of truth.
-- The admin edits these from the admin side; no answer may contradict them.
CREATE TABLE IF NOT EXISTS public.support_knowledge (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    intent TEXT NOT NULL,               -- e.g. 'price_inquiry', 'availability', 'order_status'
    trigger_phrases TEXT[] NOT NULL DEFAULT '{}',
    answer_template TEXT NOT NULL,      -- may contain placeholders filled from real data
    is_active BOOLEAN NOT NULL DEFAULT true,
    updated_by TEXT,                    -- admin user id
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_support_knowledge_intent
    ON public.support_knowledge (intent) WHERE is_active;

-- Handoffs to a human admin (system unsure, or money/commitment involved)
CREATE TABLE IF NOT EXISTS public.support_handoffs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL
        REFERENCES public.support_conversations(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    admin_id TEXT,                      -- admin user id who took over (NULL until taken)
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_support_handoffs_conversation
    ON public.support_handoffs (conversation_id);

-- Proposed learnings: phrasings the system did not understand, surfaced
-- to the admin. One row per normalized phrase; `occurrences` counts how
-- many customers used it. Approval creates a support_knowledge row with
-- the suggested intent + answer; rejection only marks it rejected.
CREATE TABLE IF NOT EXISTS public.support_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phrase TEXT NOT NULL,               -- the customer's wording, as written
    normalized_phrase TEXT NOT NULL,    -- digits + alef forms normalized, for dedupe
    suggested_intent TEXT,
    suggested_answer TEXT,
    occurrences INTEGER NOT NULL DEFAULT 1 CHECK (occurrences >= 1),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    conversation_id UUID REFERENCES public.support_conversations(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    resolved_by TEXT                     -- admin user id who approved/rejected
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_support_proposals_normalized
    ON public.support_proposals (normalized_phrase);
CREATE INDEX IF NOT EXISTS idx_support_proposals_status
    ON public.support_proposals (status, occurrences DESC);

-- --------------------------------------------------------------------------
-- Scale: indexes on the hot paths the brain queries per message.
--   * products.model trigram — the brain looks products up by model
--     signature with ILIKE patterns; without this the lookup scans the
--     whole catalog on every price/availability question.
--   * products.color btree — DISTINCT colors for entity extraction.
--     (pg_trgm already exists from 0001.)
-- --------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_model_trgm
    ON public.products USING gin (model gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_color
    ON public.products (color);

-- Growth note: support_messages is the fastest-growing table (one row
-- per message in every conversation). It stays fast via the
-- (conversation_id, created_at) index and cursor pagination on reads.
-- If volume ever demands it, archive closed conversations older than
-- 12 months to cold storage — do not partition preemptively.

-- updated_at triggers (same function as 0001_init.sql)
DROP TRIGGER IF EXISTS trg_support_conversations_updated_at ON public.support_conversations;
CREATE TRIGGER trg_support_conversations_updated_at
    BEFORE UPDATE ON public.support_conversations
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_support_knowledge_updated_at ON public.support_knowledge;
CREATE TRIGGER trg_support_knowledge_updated_at
    BEFORE UPDATE ON public.support_knowledge
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_support_proposals_updated_at ON public.support_proposals;
CREATE TRIGGER trg_support_proposals_updated_at
    BEFORE UPDATE ON public.support_proposals
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --------------------------------------------------------------------------
-- Seed knowledge (admin-editable defaults). Fixed UUIDs + ON CONFLICT
-- DO NOTHING so re-running the file never duplicates them.
-- No template below states a price, a date, or a promise; placeholders
-- are filled from site_settings at answer time.
-- --------------------------------------------------------------------------
INSERT INTO public.support_knowledge (id, intent, trigger_phrases, answer_template) VALUES
  ('00000000-0000-4000-8000-000000000101', 'greeting',
   ARRAY['السلام عليكم', 'اهلا', 'أهلا', 'مرحبا', 'هاي', 'hello', 'hi', 'مساء الخير', 'صباح الخير', 'good morning', 'good evening'],
   'أهلاً بيك في Boox Store — ملك التفاح. أقدر أساعدك إزاي؟ ممكن تسألني عن سعر جهاز، أو توفر لون ومساحة، أو حالة طلبك، أو الصيانة والتقسيط والتوصيل.'),
  ('00000000-0000-4000-8000-000000000102', 'payment_methods',
   ARRAY['طرق الدفع', 'ادفع ازاي', 'الدفع', 'فودافون كاش', 'انستا باي', 'انستاباي', 'payment', 'how to pay', 'vodafone cash', 'instapay'],
   'الدفع تحويل مباشر: فودافون كاش أو إنستا باي على الرقم {payment_number}. بعد التحويل ابعت رقم العملية وصورة الإثبات، وطلبك بيتأكد بعد مراجعة الإدارة — ومش بيتسجل مدفوع قبل تأكيدها.'),
  ('00000000-0000-4000-8000-000000000103', 'delivery',
   ARRAY['التوصيل', 'توصيل', 'الشحن', 'توصل', 'delivery', 'shipping', 'do you deliver'],
   'التوصيل متاح من المحل في {shop_address}. التكلفة والمواعيد حسب العنوان، والإدارة بتأكدهالك قبل ما نأكد الطلب.'),
  ('00000000-0000-4000-8000-000000000104', 'warranty',
   ARRAY['الضمان', 'ضمان', 'warranty', 'guarantee'],
   'الضمان حسب حالة الجهاز ونوعه، والتفاصيل بتتأكد مع الإدارة للجهاز اللي اخترته قبل الشراء.'),
  ('00000000-0000-4000-8000-000000000105', 'human',
   ARRAY['عايز اكلم حد', 'عايز حد', 'موظف', 'حد يرد', 'كلم الادارة', 'human', 'agent', 'talk to someone', 'support', 'عايز انسان'],
   'حاضر — حولت محادثتك للإدارة، وهيرد عليك موظف من المتجر في أقرب وقت. لو مستعجل، تقدر تبعت واتساب على {whatsapp_number}.')
ON CONFLICT (id) DO NOTHING;
