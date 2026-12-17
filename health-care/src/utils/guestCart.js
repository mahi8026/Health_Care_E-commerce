// health-care/src/utils/guestCart.js
//
// Guest cart storage and validation (Phase P3).
//
// Guests keep their cart in a browser-local key, never on the server. Only the
// product id, quantity and size selection are authoritative when the cart is
// reconciled at login; prices are re-derived by the backend. This module never
// stores personal data or authentication material.
//
// The feature is deliberately opt-in via NEXT_PUBLIC_GUEST_CART_ENABLED=true.
// Production stays on the existing login-gated behaviour until that flag is
// explicitly set at build time.

import { CART_CONFIG } from '@/constants/config';

export const GUEST_CART_STORAGE_KEY = 'Mediport_guest_cart';
export const MAX_GUEST_QUANTITY_PER_LINE = 99;
export const MAX_GUEST_CART_ITEMS = CART_CONFIG.MAX_ITEMS;
const STORAGE_VERSION = 1;
const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

export function isGuestCartEnabled() {
  return process.env.NEXT_PUBLIC_GUEST_CART_ENABLED === 'true';
}

export function isValidProductId(value) {
  return typeof value === 'string' && OBJECT_ID.test(value);
}

function safeItemId(item) {
  const id = item?.id || item?._id;
  return isValidProductId(String(id || '')) ? String(id) : null;
}

function normalizeSelectedSize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return null;
  const adjustment = Number(raw.priceAdjustment);
  return {
    name,
    priceAdjustment: Number.isFinite(adjustment) ? adjustment : 0,
  };
}

/**
 * Keep only fields the cart UI needs, with hard bounds. Client storage can be
 * edited by the user; this is defence-in-depth for display and merge input.
 * Server sync/order pricing never trusts the stored price.
 */
export function sanitizeGuestCartItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];

  const seen = new Set();
  const items = [];

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const id = safeItemId(raw);
    if (!id) continue;

    const selectedSize = normalizeSelectedSize(raw.selectedSize);
    const key = `${id}::${selectedSize?.name || ''}`;
    if (seen.has(key)) continue;
    if (items.length >= MAX_GUEST_CART_ITEMS) break;

    const quantity = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(quantity) || quantity < 1) continue;

    seen.add(key);
    const price = Number(raw.price);
    items.push({
      ...raw,
      id,
      _id: raw._id || id,
      quantity: Math.min(quantity, MAX_GUEST_QUANTITY_PER_LINE),
      price: Number.isFinite(price) && price >= 0 ? price : 0,
      ...(selectedSize ? { selectedSize } : {}),
    });
  }

  return items;
}

/** Read the guest cart. Malformed, stale-version or unavailable storage -> []. */
export function readGuestCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);

    // Tolerate a legacy bare array, but only the versioned envelope is written.
    if (Array.isArray(parsed)) return sanitizeGuestCartItems(parsed);
    if (!parsed || parsed.v !== STORAGE_VERSION || !Array.isArray(parsed.items)) {
      return [];
    }
    return sanitizeGuestCartItems(parsed.items);
  } catch {
    return [];
  }
}

/** Persist the guest cart in a versioned envelope. Never throws. */
export function writeGuestCart(items) {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      v: STORAGE_VERSION,
      items: sanitizeGuestCartItems(items),
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage can be blocked (private mode/quota). Guest cart is best-effort.
  }
}

export function clearGuestCart() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Validate a guest add/update against the product data we have on the client.
 * The server remains authoritative for stock, price and order creation.
 *
 * @param {Object} product
 * @param {number} quantityToAdd
 * @param {number} existingQuantity
 * @param {{name:string}} [selectedSize]
 * @returns {{ok:boolean, reason?:string, message?:string}}
 */
export function checkGuestCartEligibility(product, quantityToAdd, existingQuantity = 0, selectedSize = null) {
  if (!product || typeof product !== 'object') {
    return { ok: false, reason: 'invalid_product', message: 'This product is not available.' };
  }

  if (!isValidProductId(String(product.id || product._id || ''))) {
    return { ok: false, reason: 'invalid_product', message: 'This product is not available.' };
  }

  if (product.isActive === false) {
    return { ok: false, reason: 'inactive', message: 'This product is not available.' };
  }

  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0) {
    return {
      ok: false,
      reason: 'quote_only',
      message: 'This item is available by quotation. Please use Request a Quote.',
    };
  }

  const requested = Math.floor(Number(quantityToAdd));
  if (!Number.isFinite(requested) || requested < 1) {
    return { ok: false, reason: 'invalid_quantity', message: 'Please choose a valid quantity.' };
  }

  const nextQuantity = Math.max(0, Math.floor(Number(existingQuantity) || 0)) + requested;
  if (nextQuantity > MAX_GUEST_QUANTITY_PER_LINE) {
    return {
      ok: false,
      reason: 'quantity_limit',
      message: `Maximum ${MAX_GUEST_QUANTITY_PER_LINE} units per item.`,
    };
  }

  const sizes = product.variants?.sizes;
  if (Array.isArray(sizes) && sizes.length > 0) {
    if (!selectedSize?.name) {
      return { ok: false, reason: 'size_required', message: 'Please select a size.' };
    }
    const variant = sizes.find((s) => s.name === selectedSize.name);
    if (!variant || variant.isAvailable === false) {
      return { ok: false, reason: 'invalid_size', message: 'The selected size is no longer available.' };
    }
    if (Number.isFinite(Number(variant.stock)) && nextQuantity > Number(variant.stock)) {
      return {
        ok: false,
        reason: 'stock',
        message: `Only ${Number(variant.stock)} units available for this size.`,
      };
    }
    return { ok: true };
  }

  if (Number.isFinite(Number(product.stock)) && nextQuantity > Number(product.stock)) {
    return {
      ok: false,
      reason: 'stock',
      message: `Only ${Number(product.stock)} units available.`,
    };
  }

  return { ok: true };
}
