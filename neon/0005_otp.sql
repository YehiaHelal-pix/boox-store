-- Customer email OTP challenges. Apply through the normal reviewed migration process.
CREATE TABLE public.otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('signup', 'signin')),
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_codes_email_purpose ON public.otp_codes (email, purpose, created_at DESC);
CREATE INDEX idx_otp_codes_phone_purpose ON public.otp_codes (phone, purpose, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.otp_codes TO boox_app;
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.otp_codes FOR ALL TO boox_app USING (true) WITH CHECK (true);
