/**
 * Google Merchant Center Product Feed
 *
 * Public alias for the backend-generated Merchant Center RSS/XML feed:
 *   GET /api/feeds/google-products.xml
 *
 * Proxying the backend feed keeps one XML producer and guarantees quote-only
 * products (price 0 / no price) and listings without a mandatory image are
 * omitted instead of being published with misleading/invalid attributes.
 *
 * Keep the server-side fetch uncached (`cache: 'no-store'`) and the edge cache
 * short so a backend feed fix reaches Merchant Center within minutes rather
 * than serving a stale snapshot from an earlier deployment/render.
 *
 * Feed URL: https://www.mediportbd.com/api/merchant-feed
 */

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function resolveBackendApiBase() {
  const backendOrigin = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (backendOrigin) {
    return backendOrigin.endsWith('/api') ? backendOrigin : `${backendOrigin}/api`;
  }
  const publicApi = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(publicApi)) return publicApi;
  return 'https://api.mediportbd.com/api';
}

export async function GET() {
  const baseFeedUrl = `${resolveBackendApiBase()}/feeds/google-products.xml`;

  try {
    // Cache-buster + no-store prevents both Next's fetch data cache and any
    // intermediate cache from pinning an old backend feed snapshot.
    const feedUrl = `${baseFeedUrl}${baseFeedUrl.includes('?') ? '&' : '?'}_ts=${Date.now()}`;
    const response = await fetch(feedUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch backend product feed: ${response.status}`);
    }

    const xml = await response.text();
    return new NextResponse(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Error fetching merchant feed:', error);

    // Do not return an empty 200 feed for a transient backend failure: Merchant
    // Center could treat that as every product being removed. Let it retry.
    const errorXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>MediportBD - Medical Equipment Bangladesh</title>
    <link>https://www.mediportbd.com</link>
    <description>Product feed temporarily unavailable. Please retry later.</description>
  </channel>
</rss>`;

    return new NextResponse(errorXml, {
      status: 502,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
}
