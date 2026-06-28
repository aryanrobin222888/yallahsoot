/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── Compression ──────────────────────────────────────────────────────────────
  compress: true,

  // ── Remove X-Powered-By header (minor security + perf) ───────────────────────
  poweredByHeader: false,

  // ── Production console removal (reduces JS bundle noise) ─────────────────────
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
      ? { exclude: ['error', 'warn'] }
      : false,
  },

  // ── Tree-shake large icon/animation libraries ─────────────────────────────────
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },

  // ── Image Optimization ────────────────────────────────────────────────────────
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 604800, // 7 days — up from 24h, reduces repeated image fetches
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },

  // ── Cache-Control Headers (fixes "Use efficient cache lifetimes" audit) ───────
  async headers() {
    return [
      {
        // Static assets: fonts, JS chunks, CSS — immutable for 1 year
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Public WebP images (logo, og-image, etc.)
        source: '/:path*.webp',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        // Public JPG/PNG images
        source: '/:path*.jpg',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        // Public PNG images
        source: '/:path*.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        // API routes: short cache with stale-while-revalidate
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=30, stale-while-revalidate=300',
          },
        ],
      },
      {
        // Service worker — never cache
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      // ── Redirect team and player images directly to the API-Sports CDN ──
      {
        source: '/api/sofascore/team/:id/image',
        destination: 'https://media.api-sports.io/football/teams/:id.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/player/:id/image',
        destination: 'https://media.api-sports.io/football/players/:id.png',
        permanent: true,
      },
      {
        source: '/api/football/team/:id/image',
        destination: 'https://media.api-sports.io/football/teams/:id.png',
        permanent: true,
      },
      {
        source: '/api/football/player/:id/image',
        destination: 'https://media.api-sports.io/football/players/:id.png',
        permanent: true,
      },

      // ── Redirect league images to their corresponding API-Sports CDN URLs ──
      {
        source: '/api/sofascore/unique-tournament/16/image',
        destination: 'https://media.api-sports.io/football/leagues/1.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/7/image',
        destination: 'https://media.api-sports.io/football/leagues/2.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/17/image',
        destination: 'https://media.api-sports.io/football/leagues/39.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/8/image',
        destination: 'https://media.api-sports.io/football/leagues/140.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/35/image',
        destination: 'https://media.api-sports.io/football/leagues/78.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/23/image',
        destination: 'https://media.api-sports.io/football/leagues/135.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/34/image',
        destination: 'https://media.api-sports.io/football/leagues/61.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/955/image',
        destination: 'https://media.api-sports.io/football/leagues/307.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/808/image',
        destination: 'https://media.api-sports.io/football/leagues/233.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/679/image',
        destination: 'https://media.api-sports.io/football/leagues/3.png',
        permanent: true,
      },
      {
        source: '/api/sofascore/unique-tournament/200/image',
        destination: 'https://media.api-sports.io/football/leagues/239.png',
        permanent: true,
      },

      // ── Legacy Redirects ──
      {
        source: '/matches-today',
        destination: '/',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

