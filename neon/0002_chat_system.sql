-- Customer support schema; no external AI provider or live data is invoked here.
CREATE TABLE public.support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone TEXT NOT NULL,
  customer_name TEXT,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'handed_off', 'closed')),
  language TEXT NOT NULL DEFAULT 'ar' CHECK (language IN ('ar', 'en')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_support_conversations_phone ON public.support_conversations (customer_phone, created_at DESC);
CREATE INDEX idx_support_conversations_status_created ON public.support_conversations (status, created_at DESC, id);
CREATE TRIGGER trg_support_conversations_updated_at BEFORE UPDATE ON public.support_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'system', 'admin')),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  source TEXT NOT NULL CHECK (source IN ('rule', 'admin', 'customer')),
  source_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_support_messages_conversation_created ON public.support_messages (conversation_id, created_at, id);

CREATE TABLE public.support_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intent TEXT NOT NULL,
  trigger_phrases TEXT[] NOT NULL DEFAULT '{}',
  answer_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_support_knowledge_active_intent ON public.support_knowledge (intent) WHERE is_active;
CREATE TRIGGER trg_support_knowledge_updated_at BEFORE UPDATE ON public.support_knowledge FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.support_handoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  admin_id TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_support_handoffs_conversation ON public.support_handoffs (conversation_id, created_at DESC);

CREATE TABLE public.support_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phrase TEXT NOT NULL,
  normalized_phrase TEXT NOT NULL UNIQUE,
  suggested_intent TEXT,
  suggested_answer TEXT,
  occurrences INTEGER NOT NULL DEFAULT 1 CHECK (occurrences > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  conversation_id UUID REFERENCES public.support_conversations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT
);
CREATE INDEX idx_support_proposals_status_occurrences ON public.support_proposals (status, occurrences DESC, created_at);
CREATE TRIGGER trg_support_proposals_updated_at BEFORE UPDATE ON public.support_proposals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- General replies contain no prices, stock assertions, dates, or guarantees.
INSERT INTO public.support_knowledge (intent, trigger_phrases, answer_template) VALUES
  ('greeting', ARRAY['السلام عليكم', 'أهلا', 'مرحبا', 'hello', 'hi'], 'أهلاً بيك في بوكس ستور. أقدر أساعدك في اختيار جهاز أو متابعة طلب.'),
  ('payment_methods', ARRAY['طرق الدفع', 'فودافون كاش', 'انستا باي', 'payment methods'], 'تفاصيل الدفع تظهر ضمن خطوات الطلب، ويظل الطلب بانتظار تأكيد المتجر بعد إرسال الإثبات.'),
  ('price_inquiry', ARRAY['السعر', 'بكام', 'price'], 'السعر المعروض يحدده المتجر. إذا لم يظهر سعر، أرسل استفسارك ليصل إلى فريق المتجر.'),
  ('human', ARRAY['موظف', 'الإدارة', 'support', 'agent'], 'يمكنك إرسال استفسارك لفريق المتجر ليتابع معك.')
ON CONFLICT (intent) WHERE is_active DO NOTHING;
