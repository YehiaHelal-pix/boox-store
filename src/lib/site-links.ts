// Owner-provided real contact links (2026-12-31) — the single source
// for the footer, contact section, maintenance address link and the
// LocalBusiness sameAs. Admin settings may override a link, but only
// after scheme + host validation: a stored javascript:/data:/http:
// value or a look-alike host is never rendered, the owner link below
// is used instead.
export const OWNER_LINKS = {
  whatsappNumber: '201113614021',
  whatsappDisplay: '01113614021',
  whatsapp: 'https://wa.me/201113614021',
  instagram: 'https://www.instagram.com/ahmed_boox22?fqnt=MXhlYW43MHZmYmMzaQ==',
  facebook: 'https://www.facebook.com/share/1GDY9NDBaA/',
  tiktok:
    'https://www.tiktok.com/@boox_store?_r=1&_t=zs-98wlnkxqzje&fbclid=IwVERDUAWjTlFleHRuA2FlbQIxMABwZG9mBXNydGMGYXBwX2lkDDM1MDY4NTUzMTcyOAABH4LJuwFU63PrTiGHpLhAMPVfgcTbd8risZ7gG-QNT1cqFahGLNcjZB72skYJ_aem_zo7DqXGvvIsTJ31HHkvCtg',
  maps: 'https://maps.app.goo.gl/QkhFxSiTQYrEumoH6',
  addressAr: 'عند موقف معرض المراتب، كورنيش النيل، الجلاتمة، منشأة القناطر، الجيزة 12964',
  addressEn: 'By the mattress showroom stop, Nile Corniche, Al-Jalatma, Manshat Al-Qanater, Giza 12964',
} as const

export type SiteLinkKey = 'instagram_url' | 'facebook_url' | 'tiktok_url' | 'maps_url'

const ALLOWED_HOSTS: Record<SiteLinkKey, readonly string[]> = {
  instagram_url: ['instagram.com', 'www.instagram.com'],
  facebook_url: ['facebook.com', 'www.facebook.com', 'm.facebook.com'],
  tiktok_url: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'],
  maps_url: ['maps.app.goo.gl', 'www.google.com', 'google.com', 'maps.google.com', 'goo.gl'],
}

const DEFAULTS: Record<SiteLinkKey, string> = {
  instagram_url: OWNER_LINKS.instagram,
  facebook_url: OWNER_LINKS.facebook,
  tiktok_url: OWNER_LINKS.tiktok,
  maps_url: OWNER_LINKS.maps,
}

/** True only for an https URL on the exact expected host for its key. */
export function isSafeSiteLink(key: SiteLinkKey, value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return false
  }
  return (
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    ALLOWED_HOSTS[key].includes(url.hostname.toLowerCase())
  )
}

/** A validated admin override, else the owner-provided real link. */
export function siteLink(key: SiteLinkKey, override?: unknown): string {
  return isSafeSiteLink(key, override) ? (override as string).trim() : DEFAULTS[key]
}

/** The real sameAs list; validated settings win, owner links fill gaps. */
export function sameAsLinks(config: Record<string, unknown> = {}): string[] {
  return [
    siteLink('instagram_url', config.instagram_url),
    siteLink('facebook_url', config.facebook_url),
    siteLink('tiktok_url', config.tiktok_url),
  ]
}
