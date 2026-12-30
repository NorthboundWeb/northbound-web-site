import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // Routes from the previous version of the site, kept so old links and search results still land somewhere useful.
      { source: '/contact', destination: '/start', permanent: true },
      { source: '/discover', destination: '/services', permanent: true },
      { source: '/projects', destination: '/work', permanent: true },
      { source: '/projects/:path*', destination: '/work', permanent: true },
      { source: '/approach', destination: '/services', permanent: true },
      { source: '/work/:slug', destination: '/demos/:slug', permanent: false },
      { source: '/booking', destination: '/start', permanent: false },
      { source: '/services/management', destination: '/services', permanent: false },
      { source: '/diary', destination: '/', permanent: false },
      { source: '/login', destination: '/start', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          // Browsers that have been here once only ever use https from then on.
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          // Nobody can frame the site, load plugins, repoint its links or send its forms elsewhere.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
          },
        ],
      },
    ]
  },
}

export default nextConfig
