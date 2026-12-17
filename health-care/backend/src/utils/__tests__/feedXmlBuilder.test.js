const {
  buildGoogleFeedXml,
  buildProductXml,
  toPositivePrice,
} = require('../feedXmlBuilder');

const pricedProduct = {
  _id: 'priced-1',
  sku: 'SKU-PRICED',
  slug: 'priced-product',
  name: 'Priced Product',
  description: 'Available with a public price.',
  price: 1250,
  stock: 5,
  brand: { name: 'Mediport Brand' },
  category: { name: 'Consumables' },
  images: [{ url: 'https://cdn.example.com/priced.webp', isPrimary: true }],
};

const quoteOnlyProducts = [
  { ...pricedProduct, _id: 'q0', sku: 'SKU-ZERO', price: 0 },
  { ...pricedProduct, _id: 'q1', sku: 'SKU-NULL', price: null },
  { ...pricedProduct, _id: 'q2', sku: 'SKU-EMPTY', price: '' },
  { ...pricedProduct, _id: 'q3', sku: 'SKU-NEG', price: -10 },
  { ...pricedProduct, _id: 'q4', sku: 'SKU-LABEL', price: 'Price on request' },
];

describe('feedXmlBuilder quote-only filtering', () => {
  it('parses only strictly positive prices', () => {
    expect(toPositivePrice(1250)).toBe(1250);
    expect(toPositivePrice(' 99.50 ')).toBe(99.5);
    expect(toPositivePrice(0)).toBeNull();
    expect(toPositivePrice('0.00')).toBeNull();
    expect(toPositivePrice('')).toBeNull();
    expect(toPositivePrice('Price on request')).toBeNull();
    expect(toPositivePrice(null)).toBeNull();
  });

  it('returns an empty string when a product has no positive price', () => {
    for (const product of quoteOnlyProducts) {
      expect(buildProductXml(product, 'https://www.mediportbd.com')).toBe('');
    }
  });

  it('omits quote-only products from the Google Merchant feed', () => {
    const xml = buildGoogleFeedXml(
      [pricedProduct, ...quoteOnlyProducts],
      'https://www.mediportbd.com/'
    );

    expect(xml).toContain('<g:id>SKU-PRICED</g:id>');
    expect(xml).toContain('<g:price>1250.00 BDT</g:price>');
    expect(xml.match(/<item>/g)).toHaveLength(1);
    for (const product of quoteOnlyProducts) {
      expect(xml).not.toContain(product.sku);
    }
    expect(xml).not.toMatch(/<g:price>\s*0(?:\.0+)?\s*BDT<\/g:price>/);
  });

  it('still returns a valid RSS channel when every product is quote-only', () => {
    const xml = buildGoogleFeedXml(quoteOnlyProducts, 'https://www.mediportbd.com');

    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<channel>');
    expect(xml).not.toContain('<item>');
    expect(xml).not.toContain('<g:price>');
  });

  it('omits priced products that have no image (Google requires image_link)', () => {
    const noImage = { ...pricedProduct, _id: 'no-img', sku: 'SKU-NO-IMAGE', images: [] };
    expect(buildProductXml(noImage, 'https://www.mediportbd.com')).toBe('');

    const xml = buildGoogleFeedXml([pricedProduct, noImage], 'https://www.mediportbd.com');
    expect(xml.match(/<item>/g)).toHaveLength(1);
    expect(xml).not.toContain('SKU-NO-IMAGE');
  });

  it('supports legacy string image URLs when building image_link', () => {
    const legacyImage = {
      ...pricedProduct,
      _id: 'legacy-img',
      sku: 'SKU-LEGACY-IMAGE',
      images: ['https://cdn.example.com/legacy.webp'],
    };
    const xml = buildProductXml(legacyImage, 'https://www.mediportbd.com');
    expect(xml).toContain('<g:image_link>https://cdn.example.com/legacy.webp</g:image_link>');
  });
});
