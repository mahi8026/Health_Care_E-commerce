/**
 * Development-only diagnostic endpoint for backend connectivity.
 *
 * Production must never expose backend configuration or internal diagnostics.
 * The endpoint is intentionally disabled in production (404, no body) and the
 * response no longer echoes the backend URL or any product identifiers.
 */

const notFound = () =>
  new Response(null, {
    status: 404,
    headers: {
      'Cache-Control': 'no-store',
    },
  });

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return notFound();
  }

  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5001';

  const debug = {
    timestamp: new Date().toISOString(),
  };

  try {
    const startTime = Date.now();
    const res = await fetch(`${backendUrl}/api/products?limit=2&fields=slug,_id`, {
      signal: AbortSignal.timeout(15000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mediport-Sitemap-Debug',
      },
    });

    const elapsed = Date.now() - startTime;

    if (!res.ok) {
      debug.fetch_result = 'FAILED';
      debug.status_code = res.status;
      debug.elapsed_ms = elapsed;
    } else {
      const data = await res.json();
      debug.fetch_result = 'SUCCESS';
      debug.status_code = res.status;
      debug.elapsed_ms = elapsed;
      debug.products_returned = Array.isArray(data.data) ? data.data.length : 0;
    }
  } catch {
    debug.fetch_result = 'ERROR';
  }

  return Response.json(debug, {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
