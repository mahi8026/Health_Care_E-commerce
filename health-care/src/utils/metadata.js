/**
 * Metadata Generator Utility for MediportBD
 *
 * Centralized metadata generation for all pages using the Next.js Metadata API.
 * Includes Open Graph tags, Twitter Card tags, canonical URLs, and robots directives.
 */

import { siteConfig } from '@/config/seo'

/**
 * Site-name suffix used by the root layout title template.
 */
export const SITE_TITLE_SUFFIX = ' | MediportBD';

/**
 * Build a Next.js Metadata `title` that renders the site name exactly once.
 *
 * The root layout already appends ` | MediportBD` through its title
 * template, so passing another suffixed string would render
 * `... | MediportBD | MediportBD`. This helper preserves a configured
 * suffix when present and adds it only when missing.
 *
 * @param {string} title - Candidate title, with or without the site suffix
 * @returns {{ absolute: string }} Exact browser-tab title
 */
export function finalTitle(title) {
  const text = String(title ?? '').trim();
  if (!text) {
    return { absolute: siteConfig.name };
  }

  const suffixed = text.toLowerCase().endsWith('| mediportbd')
    ? text
    : `${text}${SITE_TITLE_SUFFIX}`;

  return { absolute: suffixed };
}

/**
 * Renderable string form of {@link finalTitle}, for Open Graph/Twitter.
 *
 * @param {string} title - Candidate title, with or without the site suffix
 * @returns {string} Exact share title
 */
export function socialTitle(title) {
  return finalTitle(title).absolute;
}

/**
 * Display budget for a product `<title>`, in characters, INCLUDING the site
 * suffix. Search results truncate around 60 characters, so anything longer
 * loses its tail — but product-identifying words matter more than the trailing
 * site name. This budget only decides whether the site name is appended; a
 * product name is never truncated to fit it.
 */
export const TITLE_DISPLAY_BUDGET = 60;

/**
 * Build a product `<title>` that carries no volatile data (no price) and shows
 * the site name only when the whole line still fits the display budget.
 *
 * Returns a plain string so the root layout's ` | MediportBD` template
 * completes the line when it fits, and `{ absolute }` — which bypasses that
 * template — when the name alone already fills the budget. Long titles
 * therefore drop the *site suffix*, never meaningful product words.
 *
 * @param {string} name - Product name (e.g. "Yamasu Aneroid Sphygmomanometer")
 * @param {string} [brandName] - Brand, prefixed only when the name lacks it
 * @returns {string | { absolute: string }} Next.js metadata `title` value
 */
export function productTitle(name, brandName = '') {
  const cleanName = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (!cleanName) {
    return { absolute: siteConfig.name };
  }

  const brand = String(brandName ?? '').replace(/\s+/g, ' ').trim();
  const nameHasBrand =
    brand && cleanName.toLowerCase().startsWith(brand.toLowerCase());
  const core = nameHasBrand || !brand ? cleanName : `${brand} ${cleanName}`;

  return core.length + SITE_TITLE_SUFFIX.length <= TITLE_DISPLAY_BUDGET
    ? core
    : { absolute: core };
}

/**
 * Renderable title string for Open Graph / Twitter, which accept only strings.
 * Mirrors the pre-existing behaviour where the share title carried no site
 * suffix (the suffix was added by the layout for the document title only).
 *
 * @param {string | { absolute: string }} title - Value from {@link productTitle}
 * @returns {string}
 */
export function productTitleText(title) {
  return typeof title === 'string' ? title : title.absolute;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build an absolute URL from a path.
 * @param {string} path - Relative path (e.g. '/products/123')
 * @returns {string} Absolute URL
 */
function buildUrl(path) {
  const base = siteConfig.url.replace(/\/$/, '')
  const normalised = path ? `/${path.replace(/^\//, '')}` : ''
  return `${base}${normalised}`
}

/**
 * Build the robots directive string from noindex / nofollow flags.
 * @param {boolean} noindex
 * @param {boolean} nofollow
 * @returns {Object} Next.js robots metadata object
 */
function buildRobots(noindex = false, nofollow = false) {
  return {
    index: !noindex,
    follow: !nofollow,
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Get the default Open Graph image URL.
 * Falls back to the site-wide ogImage defined in siteConfig.
 *
 * @returns {string} Absolute URL to the default OG image
 */
export function getDefaultOGImage() {
  const image = siteConfig.ogImage || '/og-default.png'
  // If already absolute, return as-is; otherwise make it absolute.
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image
  }
  return buildUrl(image)
}

/**
 * Generate a Next.js metadata object for a generic page.
 *
 * @param {Object} params
 * @param {string}  params.title       - Page title; an existing " | MediportBD" suffix is stripped first
 * @param {string}  params.description - Meta description
 * @param {string}  [params.path]      - Relative path used for canonical URL
 * @param {string}  [params.image]     - Open Graph image URL (absolute or relative)
 * @param {string}  [params.type]      - Open Graph type (default: 'website')
 * @param {boolean} [params.noindex]   - Prevent search-engine indexing
 * @param {boolean} [params.nofollow]  - Prevent link following
 * @returns {Object} Next.js metadata object whose `title` is `{ absolute }`
 *   (the site name is baked in once, so the root layout template cannot
 *   append it a second time)
 */
export function generatePageMetadata({
  title,
  description,
  path,
  image,
  type = 'website',
  noindex = false,
  nofollow = false,
} = {}) {
  // Title de-duplication. Two independent sources were appending the brand:
  // pageMetadata entries usually already end with "| MediportBD", and the root
  // layout applies its own "%s | MediportBD" template. That produced
  // "Checkout | MediportBD | MediportBD | MediportBD" live in production.
  // Strip any existing suffix, build the full title exactly once, then return it
  // as `absolute` so the layout template cannot append a second one.
  const baseTitle = String(title || '')
    .replace(/\s*\|\s*MediportBD\s*$/i, '')
    .trim()
  const resolvedTitle = baseTitle
    ? `${baseTitle} | ${siteConfig.name}`
    : siteConfig.name

  const resolvedDescription = description || siteConfig.description

  const canonicalUrl = path ? buildUrl(path) : siteConfig.url

  const ogImage = image
    ? image.startsWith('http')
      ? image
      : buildUrl(image)
    : getDefaultOGImage()

  return {
    title: { absolute: resolvedTitle },
    description: resolvedDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: buildRobots(noindex, nofollow),
    openGraph: {
      title: resolvedTitle,
      description: resolvedDescription,
      url: canonicalUrl,
      type,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: resolvedTitle,
        },
      ],
      siteName: siteConfig.name,
      locale: siteConfig.locale,
    },
    twitter: {
      card: siteConfig.twitter?.card || 'summary_large_image',
      site: siteConfig.twitter?.site,
      title: resolvedTitle,
      description: resolvedDescription,
      images: [ogImage],
    },
  }
}

/**
 * Generate a Next.js metadata object for a product detail page.
 * Handles null / undefined product gracefully by returning a noindex fallback.
 *
 * @param {Object|null} product
 * @param {string} product.name        - Product name
 * @param {string} product.description - Product description
 * @param {string} [product.image]     - Product image URL
 * @param {string} [product.brand]     - Product brand
 * @param {string} [product.category]  - Product category
 * @param {string} [product._id]       - Product ID (used to build canonical URL)
 * @returns {Object} Next.js metadata object
 */
export function generateProductMetadata(product) {
  // Graceful fallback when product data is missing
  if (!product) {
    return generatePageMetadata({
      title: 'Product Not Found',
      description: 'The requested product could not be found on MediportBD.',
      path: '/products',
      noindex: true,
    })
  }

  const name     = (product.name || 'Product').trim()
  const brandRaw = (typeof product.brand === 'object' ? product.brand?.name : product.brand || '').trim()
  const catRaw   = typeof product.category === 'object' ? product.category?.name : product.category

  // Brand-first SERP title, but ONLY when the name doesn't already start with the brand.
  // Many product names already include it (e.g. "Abbott Bioline Dengue Test"), so
  // dedup avoids spammy "Abbott Abbott ..." titles and keeps keywords dense for the
  // "price in Bangladesh" money queries. Pattern: "Jumper Digital BP Monitor HA300".
  const nameHasBrand =
    brandRaw && name.toLowerCase().startsWith(brandRaw.toLowerCase())
  // Keep the title tied to catalogue data. Do not promise delivery, certification,
  // warranty, review counts, or B2B terms catalogue-wide.
  const moneySuffix = product.price && Number(product.price) > 0
    ? `Price ৳${Number(product.price).toLocaleString('en-BD')}`
    : 'Buy Online Bangladesh';
  const title = `${nameHasBrand ? '' : brandRaw ? `${brandRaw} ` : ''}${name} — ${moneySuffix} | ${siteConfig.name}`;

  // Rich description: first 110 chars of description + brand + price
  const descChunk = (product.description || '').replace(/\s+/g, ' ').trim().slice(0, 110)
  const priceStr  = product.price ? `৳${Number(product.price).toLocaleString()}` : ''
  const description = descChunk
    ? `Buy ${name} in Bangladesh. ${descChunk} Brand: ${brandRaw || 'See product listing'}. Price: ${priceStr || 'Contact for price'}. Check product-specific certifications, availability and delivery options on the listing.`
    : `Buy ${name} in Bangladesh. Brand: ${brandRaw || 'See product listing'}. Price: ${priceStr || 'Contact for price'}. Check product-specific certifications, availability and delivery options on the listing.`

  // Use slug for canonical URL when available — avoids MongoDB ID in URL
  const slugOrId = product.slug || product._id
  const path     = slugOrId ? `/products/${slugOrId}` : '/products'
  const canonicalUrl = buildUrl(path)

  // Primary image: support images array (new format) and legacy product.image string
  const primaryImg = product.images?.find(i => i?.isPrimary) || product.images?.[0]
  const rawImage   = (typeof primaryImg === 'string' ? primaryImg : primaryImg?.url) || product.image
  const ogImage    = rawImage
    ? rawImage.startsWith('http') ? rawImage : buildUrl(rawImage)
    : getDefaultOGImage()

  const keywords = [
    name,
    brandRaw,
    catRaw ? `${catRaw} Bangladesh` : '',
    `buy ${name} online BD`,
    product.sku || '',
  ].filter(Boolean).join(', ')

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: buildRobots(false, false),
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'product',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: name,
        },
      ],
      siteName: siteConfig.name,
      locale: siteConfig.locale,
    },
    twitter: {
      card: siteConfig.twitter?.card || 'summary_large_image',
      site: siteConfig.twitter?.site,
      title,
      description,
      images: [ogImage],
    },
  }
}
