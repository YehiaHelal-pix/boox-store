import type { NextConfig } from 'next';
const allowedOrigins =
  process.env.NODE_ENV === 'production'
    ? process.env.ADMIN_ORIGIN
      ? [new URL(process.env.ADMIN_ORIGIN).host]
      : []
    : ['localhost:3001'];
const config: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self' data: https://fonts.gstatic.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  experimental: { serverActions: { allowedOrigins } },
};
export default config;
