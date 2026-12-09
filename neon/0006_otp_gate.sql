-- One-use server-side authorization markers created only after an OTP is consumed.
CREATE TABLE public.verified_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('signup','signin')),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_verified_otps_email_purpose_created
  ON public.verified_otps (email, purpose, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.verified_otps TO boox_app;
ALTER TABLE public.verified_otps ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_access ON public.verified_otps FOR ALL TO boox_app USING (true) WITH CHECK (true);

-- The DELETE grant on public.otp_codes from 0005 is intentionally retained because the send-path cleanup (F-7) runs as boox_app.
