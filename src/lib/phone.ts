/** Normalize Egyptian mobile numbers to the local 11-digit format. */
export function normalizeEgyptianPhone(phone: string): string | null {
  const compact = phone.trim().replace(/[\s()-]/g, '');
  const local = compact.replace(/^\+20/, '').replace(/^0020/, '');
  return /^01[0125]\d{8}$/.test(local) ? local : null;
}
