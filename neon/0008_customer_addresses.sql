-- Customer address book, scoped to the server-signed guest session.
-- Apply manually after review; this file is not executed by the application.
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL REFERENCES public.customer_sessions(session_id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(label) BETWEEN 1 AND 40),
  recipient_name TEXT NOT NULL CHECK (char_length(recipient_name) BETWEEN 1 AND 120),
  recipient_phone TEXT NOT NULL CHECK (char_length(recipient_phone) BETWEEN 7 AND 30),
  address_line TEXT NOT NULL CHECK (char_length(address_line) BETWEEN 5 AND 500),
  city TEXT NOT NULL CHECK (char_length(city) BETWEEN 1 AND 120),
  district TEXT,
  building TEXT,
  apartment TEXT,
  landmark TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_session
  ON public.customer_addresses (session_id, is_default DESC, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_addresses_one_default
  ON public.customer_addresses (session_id) WHERE is_default = true;

DROP TRIGGER IF EXISTS trg_customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER trg_customer_addresses_updated_at
  BEFORE UPDATE ON public.customer_addresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
