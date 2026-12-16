import { render } from '@testing-library/react';
import OfferSchema, { AggregateOfferSchema, generateOfferFromProduct } from '../OfferSchema';

const product = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Quote Only Fixture',
  slug: 'quote-only-fixture',
  description: 'Product priced only by quotation.',
  price: 0,
  stock: 10,
};

function renderJsonLd(element) {
  const { container } = render(element);
  const script = container.querySelector('script[type="application/ld+json"]');
  return script ? JSON.parse(script.innerHTML) : null;
}

describe('OfferSchema price guard', () => {
  it('renders a positive-price Offer', () => {
    const schema = renderJsonLd(
      <OfferSchema product={{ ...product, price: 1500 }} offer={{ discountedPrice: 1200, originalPrice: 1500 }} />
    );

    expect(schema.offers.price).toBe('1200');
    expect(schema.offers.priceCurrency).toBe('BDT');
    expect(schema.offers.priceSpecification.price).toBe('1200');
  });

  it('returns null instead of emitting a 0 BDT Offer for quote-only products', () => {
    const container = render(
      <OfferSchema product={product} offer={{ price: 0, discountedPrice: 0, originalPrice: 1000 }} />
    ).container;

    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
    expect(container.innerHTML).not.toContain('"price":"0');
  });
});

describe('AggregateOfferSchema price guard', () => {
  it('returns null when every offer is unpriced', () => {
    const container = render(
      <AggregateOfferSchema
        product={product}
        offers={[{ price: 0, stock: 5 }, { discountedPrice: null, price: '', stock: 2 }]}
      />
    ).container;

    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
  });

  it('drops zero-priced offers from a mixed list and emits only positive prices', () => {
    const schema = renderJsonLd(
      <AggregateOfferSchema
        product={product}
        offers={[
          { price: 0, stock: 5 },
          { price: 900, stock: 2 },
          { discountedPrice: 750, price: 800, stock: 0 },
        ]}
      />
    );

    expect(schema.offers['@type']).toBe('AggregateOffer');
    expect(schema.offers.offerCount).toBe('2');
    expect(schema.offers.lowPrice).toBe('750');
    expect(schema.offers.highPrice).toBe('900');
    expect(schema.offers.offers.every((o) => Number(o.price) > 0)).toBe(true);
    expect(JSON.stringify(schema)).not.toMatch(/"price"\s*:\s*"0(\.0+)?"/);
  });
});

describe('generateOfferFromProduct', () => {
  it('returns null for quote-only products', () => {
    expect(generateOfferFromProduct({ price: 0 })).toBeNull();
    expect(generateOfferFromProduct({ price: 'Price on request' })).toBeNull();
  });

  it('returns a discount object only for positive discounted prices', () => {
    expect(generateOfferFromProduct({ price: 1500, originalPrice: 2000, sellingPrice: 1500 })).toEqual(
      expect.objectContaining({ originalPrice: 2000, discountedPrice: 1500 })
    );
  });
});
