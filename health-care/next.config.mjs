/** @type {import('next').NextConfig} */

// Validate required environment variables at build time
// This ensures the build fails fast if critical env vars are missing
import { validateEnv } from './src/utils/validateEnv.mjs';
try {
  validateEnv();
} catch (error) {
  // Log warning but don't fail build — env vars set in CF Pages / Vercel dashboard
  console.warn('⚠️ Environment validation warning:', error.message);
  console.warn('Continuing build - ensure env vars are set in the hosting dashboard');
}

// PWA configuration
import withPWA from 'next-pwa';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Workspace root = the directory ABOVE this app dir (monorepo layout).
// Derived from this file's location so it resolves correctly on Windows
// dev machines, GitHub Actions (ubuntu) AND Vercel — previously it was
// hardcoded to one developer's 'C:/Projects/Health Care' path, which is
// invalid on every non-Windows build environment.
const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const pwaConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/res\.cloudinary\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'cloudinary-images',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts-stylesheets',
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts-webfonts',
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
        },
      },
    },
    {
      // Invoice data must never be served stale after an admin edit. Without
      // this rule the generic /api cache below kept returning the pre-edit
      // invoice for up to 5 minutes (and after Render cold starts).
      urlPattern: /\/api\/(orders\/[^/]+\/invoice|invoices(\/|$))/i,
      handler: 'NetworkOnly',
    },
    {
      // Only cache GET API responses — never intercept POST/PUT/PATCH/DELETE.
      // A 10s service worker timeout on POST /api/orders was silently killing
      // order placement requests before the backend could respond.
      urlPattern: /\/api\/.*/i,
      handler: 'NetworkFirst',
      method: 'GET',
      options: {
        cacheName: 'api-cache',
        expiration: {
          maxEntries: 100,
          maxAgeSeconds: 5 * 60, // 5 minutes
        },
        networkTimeoutSeconds: 10,
      },
    },
  ],
});

// Conditionally load bundle analyzer — only available as a devDependency
// Vercel production builds skip devDependencies, so guard the import
let withBundleAnalyzer = (config) => config;
if (process.env.ANALYZE === 'true') {
  const bundleAnalyzer = (await import('@next/bundle-analyzer')).default;
  withBundleAnalyzer = bundleAnalyzer({
    enabled: true,
    openAnalyzer: false,
  });
}

const nextConfig = {
  // Proxy /api/* to the backend in development to avoid CORS issues
  async rewrites() {
    // On Cloudflare Pages/Workers, rewrites to external hosts are not supported.
    // API calls go directly to NEXT_PUBLIC_API_URL from the browser.
    // Only proxy in Node.js environments (local dev / Vercel).
    const isCloudflare = process.env.CF_PAGES === '1';
    const isProduction = process.env.NODE_ENV === 'production';
    
    // DISABLED PROXY IN PRODUCTION - Use direct API calls to avoid config issues
    // Frontend will call https://api.mediportbd.com/api/* directly via NEXT_PUBLIC_API_URL
    if (isCloudflare || isProduction) {
      return {
        beforeFiles: [
          {
            source: '/products/category/:slug',
            destination: '/products/category/:slug',
          },
        ],
        afterFiles: [],
      };
    }

    // Development only - proxy to localhost backend
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    return {
      beforeFiles: [
        // Keep category routes intact - don't redirect them
        {
          source: '/products/category/:slug',
          destination: '/products/category/:slug',
        },
      ],
      afterFiles: [
        {
          source: '/api/:path*',
          destination: `${backendUrl}/api/:path*`,
        },
      ],
    };
  },

  // Redirect old query-param category URLs to slug-based URLs
  async redirects() {
    // Force canonical www — redirect bare domain to www to prevent duplicate content
    const wwwRedirect = [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'mediportbd.com' }],
        destination: 'https://www.mediportbd.com/:path*',
        permanent: true,
        statusCode: 301, // Explicit 301 — Google handles 308 inconsistently
      },
    ];

    // Redirect old query-param category URLs to slug-based URLs.
    // Slugs MUST match CATEGORY_SLUG_MAP in src/constants/categories.js exactly —
    // any mismatch sends Googlebot to a 404 and creates "Page with redirect" errors.
    const categoryRedirects = [
      { name: 'Diagnostic Equipment',            slug: 'diagnostic-equipment' },
      { name: 'Surgical Instruments',            slug: 'surgical-instruments' },
      { name: 'Laboratory Reagents',             slug: 'laboratory-reagents' },
      { name: 'Laboratory Equipment',            slug: 'laboratory-equipment' },
      { name: 'Hospital Machines',               slug: 'hospital-machines' },
      { name: 'PPE & Safety',                    slug: 'ppe-and-safety' },
      { name: 'Orthopedic Supports',             slug: 'orthopedic-supports' },
      { name: 'Surgical & Wound Care',           slug: 'surgical-and-wound-care' },
      { name: 'Consumables',                     slug: 'consumables' },
      { name: 'Diabetes Care',                   slug: 'diabetes-care' },
      { name: 'Ophthalmology & ENT Equipment',   slug: 'ophthalmology-and-ent-equipment' },
      { name: 'IV & Infusion Therapy',           slug: 'iv-and-infusion-therapy' },
      { name: 'Physiotherapy & Rehabilitation',  slug: 'physiotherapy-and-rehabilitation' },
      { name: 'Medical Supplies',                slug: 'medical-supplies' },
      { name: 'Blood Bank Supplies',             slug: 'blood-bank-supplies' },
      { name: 'Respiratory Equipment',           slug: 'respiratory-equipment' },
      { name: 'Medical Devices',                 slug: 'medical-devices' },
      { name: 'Compression Garments',            slug: 'compression-garments' },
      { name: 'Diagnostic Devices',              slug: 'diagnostic-devices' },
      { name: 'Mobility Aids',                   slug: 'mobility-aids' },
    ];

    return [
      ...wwwRedirect,
      // ── Legacy / renamed URL redirects ──────────────────────────────────
      // These URLs appeared in Google Search Console as "Redirect error" because
      // Google cached a non-www URL that then hits the www 301 and lands on a
      // different canonical. These redirects are NOT needed for pages that exist —
      // the root fix is to add https://www.mediportbd.com as the GSC property
      // (or verify www in the existing property) so validation runs against www.
      // Duplicate Accu-Chek Active test-strip listing consolidated into the
      // canonical 50-strip product (the generic listing is inactive in the DB).
      {
        source: '/products/accu-chek-active-blood-glucose-test-strips',
        destination: '/products/accu-chek-active-test-strips-50pc',
        permanent: true,
        statusCode: 301,
      },
      // ── End legacy redirects ─────────────────────────────────────────────
      ...categoryRedirects.map(({ name, slug }) => ({
        source: '/products',
        has: [{ type: 'query', key: 'category', value: name }],
        destination: `/products/category/${slug}`,
        permanent: true,
        statusCode: 301, // Explicit 301 — 308 (default for permanent) is handled inconsistently by crawlers
      })),
    ];
  },

  // Security + caching headers
  async headers() {
    return [
      // Next.js handles _next/static caching automatically
      // Cache static files in /public
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      // Static brand assets served from /public default to `max-age=0`, which
      // Lighthouse reports as "Use efficient cache lifetimes" (140 KiB). They
      // only change when the brand does, so a long TTL is safe. Not `immutable`
      // because the filenames are not content-hashed.
      {
        source: '/Mediport_Logo.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/og-default.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/icons/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' },
        ],
      },
      // Filtered/paginated product listing URLs (?q=, ?sort=, ?brand=, ?page=2+)
      // carry a canonical back to /products but Google still sometimes indexes them
      // as "duplicate without user-selected canonical". The X-Robots-Tag header
      // stops that for non-canonical query-param variants while keeping /products
      // itself fully indexable (the `has` condition requires a query param to fire).
      {
        source: '/products',
        has: [{ type: 'query', key: 'q' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'page', value: '(?!1$).*' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      // Security headers for all pages
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          // Lighthouse "proper origin isolation" (Best Practices). allow-popups
          // rather than same-origin: bKash/Nagad payment flows open the gateway
          // in a new window and a future popup-based return must keep its opener.
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://ssl.google-analytics.com https://browser.sentry-cdn.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://news.google.com https://connect.facebook.net",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com https://www.google-analytics.com https://ssl.gstatic.com https://www.gstatic.com https://img.youtube.com https://news.google.com https://www.facebook.com https://static.xx.fbcdn.net",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' https://health-care-e-commerce-ubyy.onrender.com https://api.mediportbd.com https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://o4508309534613504.ingest.de.sentry.io https://res.cloudinary.com https://img.youtube.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://news.google.com https://www.google.com/preferences/source https://graph.facebook.com https://www.facebook.com https://connect.facebook.net https://static.xx.fbcdn.net https://pixel.facebook.com",
              "frame-src 'self' https://www.youtube.com https://www.google.com https://news.google.com",
              "media-src 'self' https://res.cloudinary.com",
              "worker-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'self'",
              "upgrade-insecure-requests"
            ].join('; ')
          }
        ],
      },
    ];
  },

  // Image optimization configuration
  images: {
    // All remote images are hosted on Cloudinary, which serves optimized
    // AVIF/WebP via optimizeCloudinaryUrl (src/utils/cloudinary.js).
    //
    // History: Vercel's /_next/image optimizer exceeded its monthly quota and
    // returned 402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED, so `unoptimized:
    // true` was set as an emergency brake. That brake also made Next ignore
    // every `sizes` prop and ship one fixed-width asset to all viewports
    // (Lighthouse: 567-673 KiB of avoidable image bytes, and the mobile LCP
    // element). A CUSTOM loader restores real responsive srcsets while still
    // never touching Vercel's optimizer — Cloudinary does the resizing.
    loader: 'custom',
    loaderFile: './src/utils/cloudinaryLoader.js',
    formats: ['image/avif', 'image/webp'],
    // Trimmed device/image sizes — only the breakpoints actually used in the UI
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 2592000, // 30 days (was 1 year — allow re-optimization)
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'mediportbd.com',
      },
      {
        protocol: 'https',
        hostname: '**.mediportbd.com',
      },
      // Cloudinary — product images uploaded via CldUploadWidget
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      // Unsplash — hero slider fallback images
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      // YouTube — VideoSection thumbnail (CSP img-src already allows it)
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
    ],
  },
  
  // Enable SWC minification for better performance
  // Note: swcMinify is enabled by default in Next.js 16+

  // Remove console.log in production builds, but keep console.error and console.warn
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },

  // Optimize imports for large icon/component libraries to reduce bundle size
  experimental: {
    optimizePackageImports: ['react-icons', 'recharts', 'date-fns', '@heroicons/react'],
    // Turbopack-compatible optimizations
    webpackBuildWorker: true,
  },

  // Turbopack config — empty object to silence warning about webpack config
  // Turbopack is still used by default in Next.js 16, but we have PWA webpack plugins
  turbopack: {},

  // TypeScript is installed only for ESLint (eslint-config-next dependency)
  // Skip build-time type checking — this is a JS codebase with no tsconfig.json
  typescript: {
    ignoreBuildErrors: true,
  },

  // Enable source maps in production for Sentry error tracking
  // NOTE: Disabled to reduce bundle size — re-enable only when debugging production errors
  productionBrowserSourceMaps: false,
};

export default withBundleAnalyzer(pwaConfig(nextConfig));
