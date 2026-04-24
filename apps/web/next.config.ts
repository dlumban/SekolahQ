import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: [
    '@sekolahq/ui-web',
    '@sekolahq/types',
    '@sekolahq/validators',
    '@sekolahq/utils',
    '@sekolahq/constants',
    '@sekolahq/api-client',
  ],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: '*.cloudflare.com' },
    ],
  },
  experimental: {
    serverActions: { allowedOrigins: ['localhost:3000'] },
  },
}

export default nextConfig
