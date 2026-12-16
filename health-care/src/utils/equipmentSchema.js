import { toPositivePrice } from './offerPricing';

/**
 * Build the schema.org ItemList entries used by equipment price-guide pages.
 *
 * Quote-only products (price 0/empty/junk) keep their Product entry but omit
 * `offers` entirely — a 0 BDT Offer is a Google Rich Results policy violation.
 *
 * @param {unknown[]} products - products rendered in the page's product grid
 * @param {string} baseUrl - canonical site origin
 * @returns {Object[]} schema.org ListItem entries
 */
export function buildEquipmentItemList(products, baseUrl) {
  if (!Array.isArray(products)) return [];

  return products.slice(0, 20).map((product, index) => {
    const price = toPositivePrice(product?.price);
    return {
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: product?.name,
        image: (Array.isArray(product?.images) && product.images[0]) || product?.image,
        url: `${baseUrl}/products/${product?.slug || product?._id}`,
        ...(price !== null && {
          offers: {
            '@type': 'Offer',
            price: price.toString(),
            priceCurrency: 'BDT',
            availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }),
      },
    };
  });
}
