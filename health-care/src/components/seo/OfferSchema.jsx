/**
 * OfferSchema — Google Rich Results for Special Offers & Discounts
 * 
 * Displays price drops, discounts, and special offers in Google search results.
 * Shows original price, discounted price, and validity period.
 * 
 * @see https://schema.org/Offer
 * @see https://developers.google.com/search/docs/appearance/structured-data/product#offer
 */

import { escapeJsonLd } from '@/utils/helpers';
import getSiteUrl from '@/utils/siteUrl';
import { toPositivePrice } from '@/utils/offerPricing';

export default function OfferSchema({ product, offer }) {
  if (!product || !offer) return null;

  // Quote-only products must not emit a zero-price Offer.
  const offerPrice =
    toPositivePrice(offer.discountedPrice) ??
    toPositivePrice(offer.price) ??
    toPositivePrice(product.price);
  if (offerPrice === null) return null;

  const baseUrl = getSiteUrl();
  const productUrl = `${baseUrl}/products/${product.slug || product._id}`;
  
  // Calculate default validity date (30 days from now) - use server-side timestamp if available
  const defaultValidUntil = offer.validUntil || (() => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);
    return futureDate.toISOString().split('T')[0];
  })();

  // Calculate discount percentage if not provided
  const discountPercentage = offer.discountPercentage || 
    (offer.originalPrice && offer.discountedPrice
      ? Math.round(((offer.originalPrice - offer.discountedPrice) / offer.originalPrice) * 100)
      : 0);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: escapeJsonLd(product.name),
    image: product.images?.[0] || `${baseUrl}/images/placeholder-product.jpg`,
    description: escapeJsonLd(product.description || product.shortDescription || product.name),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'BDT',
      price: offerPrice.toString(),
      priceValidUntil: defaultValidUntil,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: 'MediportBD',
        url: baseUrl
      }
    }
  };

  // Add price specification for showing discount
  const originalPrice = toPositivePrice(offer.originalPrice);
  const discountedPrice = toPositivePrice(offer.discountedPrice);
  if (originalPrice !== null && discountedPrice !== null && originalPrice > discountedPrice) {
    schema.offers.priceSpecification = {
      '@type': 'UnitPriceSpecification',
      price: discountedPrice.toString(),
      priceCurrency: 'BDT',
      valueAddedTaxIncluded: false
    };

    // Add original price as additional property
    schema.offers.eligibleQuantity = {
      '@type': 'QuantitativeValue',
      value: '1'
    };
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * AggregateOfferSchema — For products with multiple offers/variants
 * 
 * Use when product has multiple pricing options (e.g., different sizes, bulk pricing)
 */
export function AggregateOfferSchema({ product, offers }) {
  if (!product || !Array.isArray(offers)) return null;

  const pricedOffers = offers
    .map((offer) => {
      if (!offer) return null;
      const price = toPositivePrice(offer.discountedPrice) ?? toPositivePrice(offer.price);
      return price === null ? null : { ...offer, price };
    })
    .filter(Boolean);
  if (pricedOffers.length === 0) return null;

  const baseUrl = getSiteUrl();
  const productUrl = `${baseUrl}/products/${product.slug || product._id}`;

  // Find lowest and highest positive prices
  const prices = pricedOffers.map(o => o.price);
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: escapeJsonLd(product.name),
    image: product.images?.[0] || `${baseUrl}/images/placeholder-product.jpg`,
    description: escapeJsonLd(product.description || product.shortDescription || product.name),
    offers: {
      '@type': 'AggregateOffer',
      url: productUrl,
      priceCurrency: 'BDT',
      lowPrice: lowPrice.toString(),
      highPrice: highPrice.toString(),
      offerCount: pricedOffers.length.toString(),
      offers: pricedOffers.map(offer => ({
        '@type': 'Offer',
        price: offer.price.toString(),
        priceCurrency: 'BDT',
        availability: offer.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        seller: {
          '@type': 'Organization',
          name: 'MediportBD'
        }
      }))
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Helper function to check if product has active discount
 */
export function hasActiveDiscount(product) {
  if (!product) return false;

  // Check if product has discount fields
  if (product.originalPrice && product.sellingPrice && product.originalPrice > product.sellingPrice) {
    return true;
  }

  // Check if product has offer object
  if (product.offer && product.offer.discountedPrice && product.offer.originalPrice) {
    const now = new Date();
    const validUntil = product.offer.validUntil ? new Date(product.offer.validUntil) : null;
    
    // Check if offer is still valid
    if (!validUntil || validUntil > now) {
      return true;
    }
  }

  // Check if product has discount percentage
  if (product.discount && product.discount > 0) {
    return true;
  }

  return false;
}

/**
 * Helper function to generate offer data from product
 */
export function generateOfferFromProduct(product) {
  if (!product) return null;

  const originalPrice = toPositivePrice(product.originalPrice || product.mrp || product.price);
  const discountedPrice = toPositivePrice(product.sellingPrice || product.discountedPrice || product.price);
  
  if (originalPrice === null || discountedPrice === null) return null;

  // Only return offer if there's an actual discount
  if (originalPrice <= discountedPrice) return null;

  // Calculate future date (30 days from now)
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 30);
  const validUntil = product.offerValidUntil || futureDate.toISOString().split('T')[0];

  return {
    originalPrice,
    discountedPrice,
    discountPercentage: Math.round(((originalPrice - discountedPrice) / originalPrice) * 100),
    validUntil
  };
}
