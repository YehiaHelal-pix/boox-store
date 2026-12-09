import type { NextConfig } from 'next'

// SECURITY: Server Actions reject cross-origin POSTs unless the origin is
// listed here. The previous value ['*'] disabled that check entirely, so
// any website could call any Server Action while a victim was signed in.
// Production allows only the real storefront origin (+ the current Vercel
// deployment URL, which covers preview deployments); dev allows localhost.
const allowedOrigins =
  process.env.NODE_ENV === 'production'
    ? ['boox-store.vercel.app', 'booxstore.dev', ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : [])]
    : ['localhost:3000']

const nextConfig: NextConfig = {
    async headers() {
      return [{
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      }];
    },
    experimental: { serverActions: { allowedOrigins } }
}
export default nextConfig
