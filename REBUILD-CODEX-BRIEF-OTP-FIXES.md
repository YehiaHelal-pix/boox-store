# OTP security-fix round — brief for Codex

Working copy: `~/workspace/boox-store-work-otp` (branch `rebuild/from-scratch`). Work ONLY here.
Do NOT touch `~/workspace/boox-store-work`. Do NOT commit, push, merge, deploy, or touch any live database.
Do NOT run `npm run build` (Turbopack port failure in this sandbox) — verify with `npx tsc --noEmit` only.

Context: the email-OTP build was independently reviewed. Fix the findings below.
The review's F-4 (sign-in by phone vs email) is an OWNER decision — do NOT implement it.
Do NOT change the sign-in credential model (email + password via managed Neon Auth).
Do NOT touch support-chat files, `admin/`, or `neon/0003_security_hardening.sql`
(the copy's 0003 is the pre-fix version; the merge takes the main tree's fixed 0003 — leave it alone).

## Step 0 finding (already verified by the coordinator — do not re-litigate, report it as-is)

- Minimum password length is **8**, enforced server-side by the managed Neon Auth / better-auth instance.
  Evidence: better-auth 1.7.29 `node_modules/better-auth/dist/context/create-context.mjs:187`
  (`minPasswordLength: options.emailAndPassword?.minPasswordLength || 8`), enforced in
  `node_modules/better-auth/dist/utils/password.mjs:5-7` (PASSWORD_TOO_SHORT).
  @neondatabase/auth 0.7.0-beta exposes NO password-length option:
  `NeonAuthConfig = NeonAuthBase & NeonAuthLoggingInput`,
  `NeonAuthBase = { baseUrl, cookies }` only; no `emailAndPassword` / `minPasswordLength`
  anywhere in the package; `src/lib/auth/server.ts` passes only baseUrl + cookie secret.
  The 4-digit-password model is therefore DEAD as specified — it cannot be lowered from this checkout.
  (Only theoretical path: a server-side setting in the Neon console Auth section — unverified,
  outside this task.)

## F-1 (HIGH) — rate-limit the auth forwarder

File: `src/app/api/auth/[...path]/route.ts`. Before forwarding, apply the existing DB-backed
`enforceRateLimit` (`src/lib/rate-limit.ts`) to POST `sign-in/email` and `sign-up/email` ONLY.

- Read the path from `context.params.path` (segments `['sign-in','email']` / `['sign-up','email']`).
- Key per IP + email: parse the email from `request.clone()` (never consume the original request
  body — the forwarder must still forward the untouched request). 10 attempts / 15 min, counting
  ALL attempts (same pattern as the admin-login F-1 fix). If the body is unreadable or has no
  usable email, fall back to an IP-only key — still count the attempt.
- Do NOT rate-limit GET `get-session` (breaks session polling) or any other path/method.
- On limit: return 429 with the existing Arabic message style ('حاول مرة أخرى لاحقاً.').

## F-2 + F-3 (HIGH + MEDIUM) — server-side OTP gate

The OTP verify step must issue a server-side verification marker, and the auth forwarder must
require it before sign-up/sign-in.

- NEW migration `neon/0006_otp_gate.sql` (do NOT edit `neon/0005_otp.sql`):
  - `CREATE TABLE public.verified_otps (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), email TEXT NOT NULL, purpose TEXT NOT NULL CHECK (purpose IN ('signup','signin')), expires_at TIMESTAMPTZ NOT NULL, consumed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now());`
  - Index on `(email, purpose, created_at DESC)`.
  - `GRANT SELECT, INSERT, UPDATE ON public.verified_otps TO boox_app;`
    `ALTER TABLE public.verified_otps ENABLE ROW LEVEL SECURITY;`
    `CREATE POLICY app_access ON public.verified_otps FOR ALL TO boox_app USING (true) WITH CHECK (true);`
    (same pattern as 0005).
  - Include a comment (F-8) noting that the DELETE grant on `public.otp_codes` from 0005 is
    intentionally RETAINED because the send-path cleanup (F-7) runs as `boox_app`.
- In `src/lib/auth/otp.ts` (prefer the lib function so the marker is tied to the consume): after
  `verifyOtp` successfully consumes a code, insert a `verified_otps` row for the same normalized
  email + purpose with `expires_at = now() + interval '10 minutes'`. The marker is written ONLY
  on successful code consumption.
- In `src/app/api/auth/[...path]/route.ts`: for POST `sign-up/email` (purpose `'signup'`) and
  POST `sign-in/email` (purpose `'signin'`), before forwarding, require a valid unconsumed marker:
  SELECT the latest `verified_otps` row for the normalized email + purpose with
  `consumed_at IS NULL AND expires_at > now()`; if none, reject with a 400/403 and an Arabic
  message telling the user to verify the email code first (do NOT forward to Neon Auth).
  If present, atomically consume it
  (`UPDATE ... SET consumed_at = now() WHERE id = $1 AND consumed_at IS NULL AND expires_at > now() RETURNING id`);
  only forward if the consume returned a row (prevents double-use races).
  Email normalization must match `otp.ts`'s `normalizeEmail` (trim + lowercase).
- This also creates the server-side "verified" state (F-3): verification is no longer client-side only.

## F-6 (LOW) — canonical Egyptian phone normalization

In `src/lib/auth/otp.ts`, replace the local `normalizePhone` with the app's canonical
`normalizeEgyptianPhone` from `src/lib/queries.ts` (exported, `queries.ts:25`: strips
spaces/`()`/`-`, strips `+20`/`0020`, returns the 11-digit local form `01[0125]xxxxxxxx` or null).
Use it for BOTH the rate-limit keys and the stored phone in `sendOtp`/`verifyOtp`.
Keep both functions consistent (they already share the same local `normalizePhone`, so replacing
the one function covers both).

## F-7 (LOW) — cleanup in the send path

In `sendOtp` (`src/lib/auth/otp.ts`), before inserting the new code, DELETE that email/phone's
`otp_codes` rows `WHERE used_at IS NOT NULL OR expires_at < now() - interval '24 hours'`.
(Keep the existing UPDATE that marks live unconsumed rows used — the DELETE is additional cleanup
for stale rows.)

## F-5 (LOW) — account-existence check, conditional

Implement ONLY if a usable account-existence check exists in this codebase. Evidence already
found: `admin/list-users` exists in the Neon Auth API endpoint tree
(`node_modules/@neondatabase/auth/dist/types-E9GOFCYO.d.mts:243-244`) BUT no admin credential
exists in this checkout (`.env.example` has only `NEON_AUTH_BASE_URL` + `NEON_AUTH_COOKIE_SECRET`)
and the `createNeonAuth` client surface exposes no admin method
(grep "admin" in `node_modules/@neondatabase/auth/dist/next/server/index.d.mts`: zero hits).
Verify that yourself; if no usable check exists, record F-5 as NOT-APPLICABLE with that reason in
your report and do NOT invent one. If you do find a usable check, apply it in the send path for
purpose `'signin'` only, and return the same generic response either way (never reveal whether
the account exists).

## Verification

Run `npx tsc --noEmit` from the repo root at the end and report the exit code.
Do NOT run `npm run build`. Report every file changed with file:line, the F-5 verdict with
evidence, and anything you could not fix with the reason.
Follow `AGENTS.md` in this repo (versioned migrations, typed everywhere, data access via
`src/lib/db.ts`, no secrets, never invent data).
