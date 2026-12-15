import StructuredData, {
  generateProductSchema,
  generateBreadcrumbSchema,
} from '@/utils/structuredData';
import FAQSchema, { generateProductFAQs } from '@/components/seo/FAQSchema';
import { notFound, permanentRedirect } from 'next/navigation';
import { SITE_CONFIG } from '@/config/seo';
import ProductDetailPage from '@/views/ProductDetailPage';
// import TrustBand from '@/components/seo/TrustBand'; // Removed - not needed on product pages
import { API as API_BASE } from '@/constants/api';
import { CATEGORY_NAME_TO_SLUG } from '@/constants/categories';
import { productTitle, productTitleText, SITE_TITLE_SUFFIX } from '@/utils/metadata';

// ---------------------------------------------------------------------------
// Data fetching helper
// ---------------------------------------------------------------------------
// Returns { status, product }:
//   'ok'      – product found
//   'missing' – API confirmed the slug does not exist  -> safe to serve 404
//   'error'   – network/API failure (e.g. Render cold start) -> do NOT 404,
//               fall back to the noindex page so real products are never lost
async function fetchProduct(slug) {
  try {
    // Server-side fetches must use an absolute backend URL. In local dev
    // NEXT_PUBLIC_API_URL is the relative "/api" proxy path, and fetching that
    // from inside a server component/route hangs waiting on the dev proxy.
    const backendOrigin = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
    const serverApiBase = backendOrigin
      ? (backendOrigin.endsWith('/api') ? backendOrigin : `${backendOrigin}/api`)
      : API_BASE;
    // If the slug contains a slash (legacy slug with / in it), pass it as a
    // query param — Express won't decode %2F in path segments by default.
    const url = slug.includes('/')
      ? `${serverApiBase}/products?slug=${encodeURIComponent(slug)}`
      : `${serverApiBase}/products/${slug}`;
    const res = await fetch(url, {
      // 10 min — flash-deal prices must appear on the page soon after a deal
      // starts; cart/checkout still re-prices server-side, so this only bounds
      // display staleness. Tag suffix v2 busts pre-existing 1h cache entries.
      next: { revalidate: 600, tags: [`product-${slug}-v2`] },
    });
    if (res.status === 404) return { status: 'missing', product: null };
    if (!res.ok) return { status: 'error', product: null };
    const data = await res.json();
    const product = data.product || data.data || null;
    return product ? { status: 'ok', product } : { status: 'missing', product: null };
  } catch {
    return { status: 'error', product: null };
  }
}

// ---------------------------------------------------------------------------
// Metadata helpers
// ---------------------------------------------------------------------------

function extractName(field) {
  if (!field) return '';
  if (typeof field === 'object' && field.name) return String(field.name);
  if (typeof field === 'string') return field;
  return '';
}

function formatPrice(price) {
  if (!price) return 'Contact for Price';
  return `৳${Number(price).toLocaleString('en-BD')}`;
}

function buildDescription(name, brandName, catName, price, description) {
  const priceStr = formatPrice(price);
  // Try to use the actual product description for a richer snippet
  if (description && description.length > 40) {
    // Trim to a clean sentence boundary within 155 chars
    const clean = description.replace(/\s+/g, ' ').trim();
    const suffix = ` Price: ${priceStr}. Buy in Bangladesh.`;
    const maxBody = 155 - suffix.length;
    const body = clean.length <= maxBody
      ? clean
      : clean.slice(0, maxBody - 1).replace(/\s+\S*$/, '') + '…';
    return body + suffix;
  }
  // Fallback: assemble from structured fields
  const parts = [`Buy ${name} online in Bangladesh.`];
  if (brandName) parts.push(`Brand: ${brandName}.`);
  if (catName)   parts.push(`Category: ${catName}.`);
  parts.push(`Price: ${priceStr}.`);
  const raw = parts.join(' ').replace(/\s+/g, ' ').trim();
  return raw.length <= 155 ? raw : raw.slice(0, 152) + '…';
}

function buildKeywords(name, brandName, catName, sku) {
  const tokens = [
    name,
    brandName && `${brandName} ${name}`,
    catName,
    sku,
    `${name} price Bangladesh`,
    brandName && `${brandName} Bangladesh`,
    `buy ${name} online BD`,
    'Bangladesh',
  ].filter(Boolean);
  return [...new Set(tokens)].join(', ');
}

// ---------------------------------------------------------------------------
// Resolve slug from catch-all segments
// Handles both clean slugs (/products/my-product) and legacy slugs with
// forward slashes (/products/flu-a/b) by joining all segments back together.
// ---------------------------------------------------------------------------
function resolveSlug(segments) {
  return Array.isArray(segments) ? segments.join('/') : String(segments);
}

// ---------------------------------------------------------------------------
// Dynamic metadata
// ---------------------------------------------------------------------------
export async function generateMetadata({ params }) {
  const { id: segments } = await params;
  const slug = resolveSlug(segments);

  // ID-based URLs are always redirected in the Page component — return minimal
  // metadata here so Next.js doesn't cache or expose metadata for raw ObjectId paths.
  const isIdBasedUrl = /^[a-f0-9]{24}$/i.test(slug);
  if (isIdBasedUrl) {
    return {
      robots: { index: false, follow: false },
    };
  }

  const { status, product } = await fetchProduct(slug);

  if (!product) {
    if (status === 'missing') notFound();
    // Backend error (cold start / timeout) — return noindex so Googlebot
    // doesn't cache an empty shell. Next.js will revalidate in 60s on the
    // next crawl once the backend warms up, at which point the product will
    // be correctly indexed with its real metadata.
    return {
      title: 'Product Details | MediportBD',
      description: 'Medical equipment product details.',
      robots: { index: false, follow: false },
    };
  }

  const name      = product.name || 'Product';
  const brandName = extractName(product.brand);
  const catName   = extractName(product.category);

  // Canonical always uses the clean slug stored on the product (no slashes)
  const canonicalSlug = product.slug || slug;

  // Brand-first title, but ONLY when the name doesn't already start with the brand.
  // Many product names already include it (e.g. "Abbott Bioline Dengue Test"), so
  // dedup avoids spammy "Abbott Abbott ..." titles. Pattern: "Jumper Digital BP Monitor HA300".
  //
  // SEO-01 — the <title> carries no volatile data. A price in the title dates the
  // search snippet and rewrites the title on every price change, so the price lives
  // in the meta description and the Offer/Product JSON-LD instead. productTitle()
  // appends the site suffix only when the whole line fits the display budget and
  // never truncates the product name.
  // Optional admin-provided SEO overrides. Titles without the site suffix are
  // handled like productTitle(): let the root layout append the suffix only
  // when the whole line fits the 60-char budget, otherwise use { absolute }
  // so the layout does not add a duplicate suffix.
  const customSeoTitle = typeof product.seoTitle === 'string' ? product.seoTitle.trim() : '';
  let title;
  if (customSeoTitle) {
    const hasSiteSuffix = customSeoTitle.toLowerCase().endsWith('| mediportbd');
    title = hasSiteSuffix || customSeoTitle.length + SITE_TITLE_SUFFIX.length > 60
      ? { absolute: customSeoTitle }
      : customSeoTitle;
  } else {
    title = productTitle(name, brandName);
  }
  const titleText = productTitleText(title);
  const customMetaDescription = typeof product.metaDescription === 'string'
    ? product.metaDescription.replace(/\s+/g, ' ').trim()
    : '';
  const description = customMetaDescription || buildDescription(name, brandName, catName, product.price, product.description);
  const keywords    = buildKeywords(name, brandName, catName, product.sku);

  const primaryImg = product.images?.find(i => i?.isPrimary) || product.images?.[0];
  const rawImageUrl =
    (typeof primaryImg === 'string' ? primaryImg : primaryImg?.url) || '';

  const canonicalUrl = `${SITE_CONFIG.url}/products/${canonicalSlug}`;

  // Build branded OG image URL via the /og edge route.
  // - If the product has a photo, use the split layout (photo left, info right).
  // - Otherwise fall back to the full-width branded card.
  // The price is formatted without the ৳ symbol so it renders cleanly in the card.
  const priceParam = product.price ? `৳${Number(product.price).toLocaleString('en-BD')}` : '';
  const ogParams = new URLSearchParams({
    title:    name,
    ...(brandName  && { brand:    brandName }),
    ...(catName    && { category: catName }),
    ...(priceParam && { price:    priceParam }),
    ...(rawImageUrl && { productImage: rawImageUrl }),
  });
  const ogImageUrl = `${SITE_CONFIG.url}/og?${ogParams.toString()}`;

  return {
    title,
    description,
    keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: titleText,
      description,
      url:    canonicalUrl,
      type:   'website',
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: `${name} — MediportBD Bangladesh` }],
    },
    twitter: {
      card:        'summary_large_image',
      title:       titleText,
      description,
      images:      [ogImageUrl],
    },
  };
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
export default async function ProductPage({ params }) {
  const { id: segments } = await params;
  const slug = resolveSlug(segments);
  const { status, product } = await fetchProduct(slug);

  if (!product && status === 'missing') notFound();

  // On backend error: render the shell (client will fetch via ProductDetailPage's
  // own API call), and tell Next.js to revalidate in 60s so the SSR cache clears
  // quickly once the backend recovers.
  if (!product && status === 'error') {
    // Opt out of ISR caching for this render so Next.js doesn't lock in a
    // blank page — the next request will re-fetch from the backend fresh.
    // Next.js 16 exposes unstable_noStore from next/cache (not next/navigation);
    // imported lazily so test environments don't load server-only internals.
    const { unstable_noStore } = await import('next/cache');
    unstable_noStore();
  }

  // ── Canonical redirect ────────────────────────────────────────────────────
  // If the URL was accessed via a MongoDB ObjectId (24-char hex):
  //   • Has a slug → 308 permanent redirect to the canonical slug URL (keeps link equity)
  //   • No slug yet → 308 permanent redirect to /products (avoids a 200 on a bare ID URL
  //     that Google will never index and wastes crawl budget)
  const isIdBasedUrl = /^[a-f0-9]{24}$/i.test(slug);
  if (isIdBasedUrl) {
    if (product?.slug) {
      permanentRedirect(`/products/${product.slug}`); // 308 permanent redirect
    } else {
      // Legacy product with no slug — send Googlebot to the category listing
      // rather than serving an unindexable page on a raw ObjectId URL.
      permanentRedirect('/products'); // 308 permanent redirect
    }
  }

  const canonicalSlug = product?.slug || slug;
  const catName = typeof product?.category === 'object'
    ? product.category?.name
    : product?.category || 'Products';

  const categorySlug = CATEGORY_NAME_TO_SLUG[catName];
  const categoryUrl  = categorySlug
    ? `${SITE_CONFIG.url}/products/category/${categorySlug}`
    : `${SITE_CONFIG.url}/products?category=${encodeURIComponent(catName)}`;

  const breadcrumbs = [
    { name: 'Home',                     url: SITE_CONFIG.url },
    { name: catName,                    url: categoryUrl },
    { name: product?.name ?? 'Product', url: `${SITE_CONFIG.url}/products/${canonicalSlug}` },
  ];

  const productSchema    = product ? generateProductSchema(product) : null;
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);
  const faqs             = product ? generateProductFAQs(product) : null;

  return (
    <>
      {productSchema    && <StructuredData schema={productSchema} />}
      {breadcrumbSchema && <StructuredData schema={breadcrumbSchema} />}
      {faqs             && <FAQSchema faqs={faqs} />}

      {/* <TrustBand /> */}
      <ProductDetailPage key={canonicalSlug} productId={slug} initialProduct={product} heroPriority={true} />
    </>
  );
}
