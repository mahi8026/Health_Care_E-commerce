/**
 * Shared positive-price guard for structured data.
 *
 * Only a real, finite, strictly positive price may become an Offer.
 * Quote-only products use price 0/empty; publishing those as a 0 BDT Offer is
 * misleading and violates Google Rich Results policy. Keep every Offer
 * producer (product pages, collection lists, equipment guides, offer schema)
 * on this helper so the rule cannot drift between surfaces.
 *
 * @param {unknown} price - raw product/offer price value
 * @returns {number|null} positive finite price, or null when no Offer is allowed
 */
export function toPositivePrice(price) {
  const numeric = typeof price === 'number'
    ? price
    : (typeof price === 'string' && price.trim() !== '') ? parseFloat(price) : NaN;
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}
