/**
 * Invoice endpoint client.
 *
 * The printable invoice must NEVER silently fall back to raw order data. A raw
 * order can have different prices, delivery charges and customer details from a
 * saved admin revision, so falling back made an edited invoice look stale.
 * Instead, transient backend failures (Render cold starts/restarts) are retried
 * and the caller must show a retryable error.
 */

// 500 is included because backends commonly return it while restarting
// (Render deploy/cold start), not only for genuine application errors.
const TRANSIENT_STATUSES = [500, 502, 503, 504];
const RETRY_DELAYS_MS = [1200, 3500];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fetch the composed invoice for an order, retrying transient failures.
 *
 * @param {string} apiUrl   Backend base URL (e.g. https://api.example.com/api)
 * @param {string} orderId  Order ObjectId
 * @param {object} headers  Request headers (Authorization, etc.)
 * @param {object} [options]
 * @param {number} [options.maxAttempts=3]
 * @param {(ms: number) => Promise<void>} [options.sleepFn]
 * @returns {Promise<Response>} the successful response (never a fallback order)
 */
export async function fetchInvoiceWithRetry(apiUrl, orderId, headers, options = {}) {
  const { maxAttempts = 3, sleepFn = sleep } = options;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetch(`${apiUrl}/orders/${orderId}/invoice?v=${Date.now()}`, {
        headers,
        cache: 'no-store',
      });
    } catch (error) {
      // Network errors are retryable (backend spinning up).
      lastError = error;
      if (attempt < maxAttempts) {
        await sleepFn(RETRY_DELAYS_MS[attempt - 1] || 3500);
        continue;
      }
      break;
    }

    if (response.ok) {
      return response;
    }

    // 4xx / other non-transient responses must not be retried.
    if (!TRANSIENT_STATUSES.includes(response.status)) {
      throw new Error(`Invoice request failed (${response.status})`);
    }

    lastError = new Error(`Invoice service is temporarily unavailable (${response.status})`);

    if (attempt < maxAttempts) {
      await sleepFn(RETRY_DELAYS_MS[attempt - 1] || 3500);
    }
  }

  throw lastError || new Error('Failed to load invoice');
}
