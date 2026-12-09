import { createHash, randomInt, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query, queryOne } from '@/lib/db';
import { normalizeEgyptianPhone } from '@/lib/queries';
import { sendOtpEmail } from '@/lib/email';
import type { OtpPurpose } from '@/types/database';

const scrypt = promisify(scryptCallback);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
type OtpRow = { id: string; code_hash: string; attempts: number };

function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

async function hashCode(code: string, salt = randomBytes(16).toString('hex')): Promise<string> {
  const hash = await scrypt(code, salt, 64) as Buffer;
  return `${salt}:${hash.toString('hex')}`;
}

async function isCodeHashValid(code: string, encoded: string): Promise<boolean> {
  const [salt, expectedHex] = encoded.split(':');
  if (!salt || !expectedHex || !/^[a-f\d]{128}$/i.test(expectedHex)) return false;
  const actual = await scrypt(code, salt, 64) as Buffer;
  return timingSafeEqual(actual, Buffer.from(expectedHex, 'hex'));
}

export async function sendOtp(input: { email: string; phone: string; purpose: OtpPurpose }): Promise<'sent' | 'limited' | 'invalid'> {
  const email = normalizeEmail(input.email);
  const phone = normalizeEgyptianPhone(input.phone);
  if (!email || !phone) return 'invalid';
  const { enforceRateLimit } = await import('@/lib/rate-limit');
  const keyEmail = createHash('sha256').update(email).digest('hex');
  const keyPhone = createHash('sha256').update(phone).digest('hex');
  const limits = await Promise.all([
    enforceRateLimit(`otp:send:minute:email:${keyEmail}`, 1, MINUTE),
    enforceRateLimit(`otp:send:hour:email:${keyEmail}`, 5, HOUR),
    enforceRateLimit(`otp:send:minute:phone:${keyPhone}`, 1, MINUTE),
    enforceRateLimit(`otp:send:hour:phone:${keyPhone}`, 5, HOUR),
  ]);
  if (limits.some((allowed) => !allowed)) return 'limited';

  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  const codeHash = await hashCode(code);
  await query(
    `DELETE FROM public.otp_codes
     WHERE email = $1 AND purpose = $2
       AND (used_at IS NOT NULL OR expires_at < now() - interval '24 hours')`,
    [email, input.purpose],
  );
  await query('UPDATE public.otp_codes SET used_at = now() WHERE email = $1 AND purpose = $2 AND used_at IS NULL', [email, input.purpose]);
  await query(
    `INSERT INTO public.otp_codes (email, phone, purpose, code_hash, expires_at)
     VALUES ($1, $2, $3, $4, now() + interval '10 minutes')`,
    [email, phone, input.purpose, codeHash],
  );
  await sendOtpEmail(email, code);
  return 'sent';
}

export async function verifyOtp(input: { email: string; phone: string; purpose: OtpPurpose; code: string }): Promise<boolean> {
  const email = normalizeEmail(input.email);
  const phone = normalizeEgyptianPhone(input.phone);
  if (!email || !phone || !/^\d{6}$/.test(input.code)) return false;
  const row = await queryOne<OtpRow>(
    `SELECT id, code_hash, attempts FROM public.otp_codes
     WHERE email = $1 AND phone = $2 AND purpose = $3 AND used_at IS NULL AND expires_at > now()
     ORDER BY created_at DESC, id DESC LIMIT 1`,
    [email, phone, input.purpose],
  );
  if (!row || row.attempts >= 5) return false;
  const matches = await isCodeHashValid(input.code, row.code_hash);
  if (!matches) {
    await query('UPDATE public.otp_codes SET attempts = attempts + 1, used_at = CASE WHEN attempts >= 4 THEN now() ELSE used_at END WHERE id = $1 AND used_at IS NULL AND attempts < 5', [row.id]);
    return false;
  }
  const consumed = await queryOne<{ id: string }>(
    `UPDATE public.otp_codes SET used_at = now()
     WHERE id = $1 AND used_at IS NULL AND expires_at > now() AND attempts < 5
     RETURNING id`,
    [row.id],
  );
  if (!consumed) return false;
  await query(
    `INSERT INTO public.verified_otps (email, purpose, expires_at)
     VALUES ($1, $2, now() + interval '10 minutes')`,
    [email, input.purpose],
  );
  return true;
}

export function normalizeOtpEmail(value: string): string | null {
  return normalizeEmail(value);
}

export function isOtpPurpose(value: unknown): value is OtpPurpose {
  return value === 'signup' || value === 'signin';
}
