// health-care/src/utils/safeRedirect.js
//
// Same-origin post-auth redirects only. A `redirect` query parameter must never
// become an open redirect (https://evil.example, //evil.example, javascript:,
// backslash tricks, control characters).

const CANONICAL_ORIGIN = 'https://www.mediportbd.com';
const RETURN_TO_KEY = 'Mediport_auth_return_to';
// Never bounce back into the authentication flow itself (redirect loops).
const AUTH_PATHS = [
  /^\/login(?:\/|$)/,
  /^\/register(?:\/|$)/,
  /^\/oauth(?:\/|$)/,
  /^\/forgot-password(?:\/|$)/,
  /^\/reset-password(?:\/|$)/,
];

/**
 * Return a safe same-origin path (pathname + search + hash) or `fallback`.
 * @param {string|null|undefined} value
 * @param {string|null} fallback
 * @returns {string|null}
 */
export function safeRedirectPath(value, fallback = '/') {
  if (typeof value !== 'string') return fallback;
  // Reject control characters before trimming so "\n//evil" cannot normalise
  // into an accepted value.
  if (/[\u0000-\u001F\u007F]/.test(value)) return fallback;

  const raw = value.trim();
  if (!raw || raw.length > 2048) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback;

  try {
    const url = new URL(raw, CANONICAL_ORIGIN);
    if (url.origin !== CANONICAL_ORIGIN) return fallback;
    if (!url.pathname.startsWith('/')) return fallback;
    if (AUTH_PATHS.some((pattern) => pattern.test(url.pathname))) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Build a login URL that preserves a validated return path. */
export function buildLoginRedirect(returnTo = '/checkout', reason = 'checkout') {
  const target = safeRedirectPath(returnTo, '/');
  const params = new URLSearchParams({ redirect: target });
  if (reason) params.set('reason', reason);
  return `/login?${params.toString()}`;
}

/** Build a login/register switch URL that keeps the return path and reason. */
export function buildAuthPath(pathname, { redirect, reason } = {}) {
  const target = safeRedirectPath(redirect, '/');
  const params = new URLSearchParams();
  if (target !== '/') params.set('redirect', target);
  if (reason) params.set('reason', reason);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * Remember the intended post-OAuth destination. Session-scoped and one-time.
 * Invalid values are ignored rather than stored.
 */
export function saveAuthReturnPath(value) {
  if (typeof window === 'undefined') return;
  try {
    const safe = safeRedirectPath(value, null);
    if (safe && safe !== '/') {
      sessionStorage.setItem(RETURN_TO_KEY, safe);
    } else {
      sessionStorage.removeItem(RETURN_TO_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

/** Read and remove the stored post-OAuth destination. */
export function consumeAuthReturnPath() {
  if (typeof window === 'undefined') return '/';
  try {
    const stored = sessionStorage.getItem(RETURN_TO_KEY);
    sessionStorage.removeItem(RETURN_TO_KEY);
    return safeRedirectPath(stored, '/');
  } catch {
    return '/';
  }
}
