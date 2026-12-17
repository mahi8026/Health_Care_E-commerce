import {
  GUEST_CART_STORAGE_KEY,
  MAX_GUEST_QUANTITY_PER_LINE,
  checkGuestCartEligibility,
  clearGuestCart,
  isGuestCartEnabled,
  isValidProductId,
  readGuestCart,
  sanitizeGuestCartItems,
  writeGuestCart,
} from '../guestCart';

const P1 = '507f1f77bcf86cd799439011';
const P2 = '507f1f77bcf86cd799439022';
const originalFlag = process.env.NEXT_PUBLIC_GUEST_CART_ENABLED;

beforeEach(() => {
  localStorage.clear();
  process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'true';
});

afterAll(() => {
  if (originalFlag === undefined) delete process.env.NEXT_PUBLIC_GUEST_CART_ENABLED;
  else process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = originalFlag;
});

describe('feature flag', () => {
  it('is off unless explicitly enabled', () => {
    process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'false';
    expect(isGuestCartEnabled()).toBe(false);
    process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'true';
    expect(isGuestCartEnabled()).toBe(true);
  });
});

describe('storage sanitisation', () => {
  it('keeps valid lines and removes malformed, duplicate or invalid-id rows', () => {
    const items = sanitizeGuestCartItems([
      { id: P1, name: 'ECG', price: 100, quantity: 2, stock: 5 },
      { id: P1, name: 'ECG duplicate', price: 100, quantity: 9 },
      { id: 'not-an-object-id', name: 'Bad', price: 10, quantity: 1 },
      { _id: P2, name: 'Reagent', price: '50', quantity: 0 },
      { _id: P2, name: 'Reagent', price: '50', quantity: 3, category: { name: 'Lab' } },
      null,
      'junk',
    ]);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ id: P1, quantity: 2 });
    expect(items[1]).toMatchObject({ id: P2, quantity: 3, price: 50 });
  });

  it('caps quantity per line at 99 and keeps variant identity', () => {
    const [item] = sanitizeGuestCartItems([
      {
        id: P1,
        quantity: 500,
        price: 100,
        selectedSize: { name: 'L', priceAdjustment: 10, stock: 999 },
      },
    ]);

    expect(item.quantity).toBe(MAX_GUEST_QUANTITY_PER_LINE);
    expect(item.selectedSize).toEqual({ name: 'L', priceAdjustment: 10 });
  });

  it('drops malformed storage, unknown versions and bare non-array data', () => {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, '{bad json');
    expect(readGuestCart()).toEqual([]);

    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify({ v: 999, items: [{ id: P1 }] }));
    expect(readGuestCart()).toEqual([]);

    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify({ v: 1, items: 'nope' }));
    expect(readGuestCart()).toEqual([]);
  });

  it('round-trips a versioned cart and tolerates a legacy array', () => {
    writeGuestCart([{ id: P1, name: 'ECG', price: 100, quantity: 2 }]);
    expect(readGuestCart()).toEqual([expect.objectContaining({ id: P1, quantity: 2 })]);

    localStorage.setItem(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify([{ id: P2, name: 'Reagent', price: 20, quantity: 1 }])
    );
    expect(readGuestCart()).toEqual([expect.objectContaining({ id: P2 })]);
  });

  it('clears the guest bucket', () => {
    writeGuestCart([{ id: P1, name: 'ECG', price: 100, quantity: 1 }]);
    clearGuestCart();
    expect(localStorage.getItem(GUEST_CART_STORAGE_KEY)).toBeNull();
  });
});

describe('guest eligibility', () => {
  const product = {
    id: P1,
    name: 'ECG Machine',
    price: 100,
    stock: 10,
    isActive: true,
  };

  it('accepts an in-stock priced product', () => {
    expect(checkGuestCartEligibility(product, 2).ok).toBe(true);
  });

  it('rejects invalid ids, inactive products and quote-only products', () => {
    expect(checkGuestCartEligibility({ ...product, id: 'slug-only' }, 1).reason).toBe('invalid_product');
    expect(checkGuestCartEligibility({ ...product, isActive: false }, 1).reason).toBe('inactive');
    expect(checkGuestCartEligibility({ ...product, price: 0 }, 1).reason).toBe('quote_only');
    expect(checkGuestCartEligibility({ ...product, price: null }, 1).reason).toBe('quote_only');
  });

  it('rejects quantities above 99 or above known stock', () => {
    expect(checkGuestCartEligibility(product, 100).reason).toBe('quantity_limit');
    expect(checkGuestCartEligibility(product, 99, 1).reason).toBe('quantity_limit');
    expect(checkGuestCartEligibility(product, 11).reason).toBe('stock');
    expect(checkGuestCartEligibility(product, 0).reason).toBe('invalid_quantity');
  });

  it('requires a valid, in-stock size for sized products', () => {
    const sized = {
      ...product,
      variants: { sizes: [
        { name: 'S', stock: 2, priceAdjustment: 0, isAvailable: true },
        { name: 'M', stock: 10, priceAdjustment: 5, isAvailable: false },
      ] },
    };

    expect(checkGuestCartEligibility(sized, 1).reason).toBe('size_required');
    expect(checkGuestCartEligibility(sized, 1, 0, { name: 'M' }).reason).toBe('invalid_size');
    expect(checkGuestCartEligibility(sized, 3, 0, { name: 'S' }).reason).toBe('stock');
    expect(checkGuestCartEligibility(sized, 2, 0, { name: 'S' }).ok).toBe(true);
  });

  it('validates Mongo ObjectIds only', () => {
    expect(isValidProductId(P1)).toBe(true);
    expect(isValidProductId('507f1f77bcf86cd79943901')).toBe(false);
    expect(isValidProductId('ecg-machine')).toBe(false);
  });
});
