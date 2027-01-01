import type { NextConfig } from 'next'
import path from 'node:path'

// Separate owner app (Vercel project boox-store-admin, root directory
// `admin`). It reuses the single implementation in ../src through
// re-export route files — no duplicated store or admin code.
//
// Package resolution: files in ../src resolve node_modules by walking
// up from ../src, which never reaches admin/node_modules — on Vercel
// (install inside admin/ only) the build then fails with
// "Module not found". Every runtime dependency is therefore aliased
// explicitly to this app's own node_modules, for both Turbopack and
// webpack. Proven by an isolated build with no root node_modules.
const PACKAGES = [
  'react-icons',
  'lucide-react',
  'framer-motion',
  'gsap',
  'clsx',
  'tailwind-merge',
  'canvas-confetti',
  'react-intersection-observer',
  'sharp',
  'jimp',
  'pg',
]
const alias = Object.fromEntries(
  PACKAGES.map((name) => [name, path.join(__dirname, 'node_modules', name)]),
)

const nextConfig: NextConfig = {
  // Type checking runs in the store build/CI over the same ../src;
  // tsc from admin/ cannot resolve package types for ../src files.
  typescript: { ignoreBuildErrors: true },
  outputFileTracingRoot: path.join(__dirname, '..'),
  turbopack: { resolveAlias: alias },
  webpack: (config) => {
    config.resolve.alias = { ...config.resolve.alias, ...alias }
    config.resolve.modules = [
      path.join(__dirname, 'node_modules'),
      'node_modules',
    ]
    return config
  },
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
  experimental: {
    serverActions: {
      allowedOrigins: [
        'boox-store-admin.vercel.app',
        ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : []),
        ...(() => {
          try {
            return process.env.ADMIN_ORIGIN
              ? [new URL(process.env.ADMIN_ORIGIN).host]
              : []
          } catch {
            return []
          }
        })(),
      ],
    },
  },
}
export default nextConfig
