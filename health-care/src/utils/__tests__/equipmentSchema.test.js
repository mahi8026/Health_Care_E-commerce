import { buildEquipmentItemList } from '../equipmentSchema';

const BASE = 'https://www.mediportbd.com';

const priced = {
  _id: 'priced',
  slug: 'priced-product',
  name: 'Priced Product',
  price: 4500,
  stock: 2,
  images: ['https://cdn.example.com/priced.webp'],
};

const quoteOnly = {
  _id: 'quote-only',
  slug: 'quote-only-product',
  name: 'Quote Only Product',
  price: 0,
  stock: 10,
  images: ['https://cdn.example.com/quote-only.webp'],
};

describe('buildEquipmentItemList', () => {
  it('only emits offers for positive-priced products', () => {
    const items = buildEquipmentItemList([priced, quoteOnly], BASE);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      '@type': 'ListItem',
      position: 1,
      item: {
        '@type': 'Product',
        url: `${BASE}/products/priced-product`,
        offers: {
          '@type': 'Offer',
          price: '4500',
          priceCurrency: 'BDT',
          availability: 'https://schema.org/InStock',
        },
      },
    });
    expect(items[1].item).not.toHaveProperty('offers');
    expect(JSON.stringify(items)).not.toMatch(/"price"\s*:\s*"?0(?:\.0+)?"?/);
    expect(JSON.stringify(items)).not.toContain('"price":"0');
  });

  it.each([
    ['zero', 0],
    ['null', null],
    ['undefined', undefined],
    ['empty string', ''],
    ['non-numeric label', 'Price on request'],
  ])('omits the Offer when price is %s', (_label, price) => {
    const [entry] = buildEquipmentItemList([{ ...quoteOnly, price }], BASE);
    expect(entry.item).not.toHaveProperty('offers');
  });

  it('returns an empty list for non-array input and caps at 20 entries', () => {
    expect(buildEquipmentItemList(null, BASE)).toEqual([]);
    const many = Array.from({ length: 25 }, (_, i) => ({ ...priced, _id: `p-${i}`, slug: `p-${i}` }));
    expect(buildEquipmentItemList(many, BASE)).toHaveLength(20);
  });
});
