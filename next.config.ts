import type { NextConfig } from 'next'

// SECURITY: Server Actions reject cross-origin POSTs unless the origin is
// listed here. The previous value ['*'] disabled that check entirely, so
// any website could call any Server Action while a victim was signed in.
// Production allows only the real storefront origin (+ the current Vercel
// deployment URL, which covers preview deployments); dev allows localhost.
// The independent owner site (boox-store-admin) is configured through
// ADMIN_ORIGIN (full origin, e.g. https://admin.example.com); only its
// host is allowlisted for Server Actions, never a wildcard.
const adminOriginHost = (() => {
  try { return process.env.ADMIN_ORIGIN ? new URL(process.env.ADMIN_ORIGIN).host : null } catch { return null }
})()
const allowedOrigins =
  process.env.NODE_ENV === 'production'
    ? ['boox-store.vercel.app', 'booxstore.dev', ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : []), ...(adminOriginHost ? [adminOriginHost] : [])]
    : ['localhost:3000']

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            { protocol: 'https', hostname: 'images.unsplash.com' },
            { protocol: 'https', hostname: 'via.placeholder.com' },
            { protocol: 'https', hostname: 'www.apple.com' },
            { protocol: 'https', hostname: 'fdn2.gsmarena.com' },
            { protocol: 'https', hostname: 'store.storeimages.cdn-apple.com' },
            { protocol: 'https', hostname: 'f.nooncdn.com' },
        ],
    },
    experimental: { serverActions: { allowedOrigins } }
}
export default nextConfig
