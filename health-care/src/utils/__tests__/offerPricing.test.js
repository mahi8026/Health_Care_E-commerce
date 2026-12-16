import { toPositivePrice } from '../offerPricing';

describe('toPositivePrice', () => {
  it('returns positive numeric and numeric-string prices', () => {
    expect(toPositivePrice(1500)).toBe(1500);
    expect(toPositivePrice(0.5)).toBe(0.5);
    expect(toPositivePrice('1999.99')).toBe(1999.99);
    expect(toPositivePrice(' 250 ')).toBe(250);
  });

  it.each([
    ['zero', 0],
    ['zero string', '0'],
    ['zero decimal string', '0.00'],
    ['negative', -50],
    ['negative string', '-10'],
    ['null', null],
    ['undefined', undefined],
    ['empty string', ''],
    ['whitespace string', '   '],
    ['non-numeric string', 'Price on request'],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['object', {}],
    ['boolean', true],
  ])('rejects %s', (_label, price) => {
    expect(toPositivePrice(price)).toBeNull();
  });
});
