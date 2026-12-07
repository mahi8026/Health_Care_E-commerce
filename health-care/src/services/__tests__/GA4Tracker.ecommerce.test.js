// health-care/src/services/__tests__/GA4Tracker.ecommerce.test.js
//
// P2 regression tests for the B2C ecommerce funnel payloads:
// view_cart → begin_checkout → add_payment_info → purchase.
// The begin_checkout bug: CheckoutPage passes flat cart items, but the tracker
// assumed { product, quantity } and threw, dropping every event.

jest.mock('react-ga4', () => ({
  initialize: jest.fn(),
  send: jest.fn(),
  event: jest.fn(),
  set: jest.fn(),
}));

import GA4Tracker from '../GA4Tracker';
import ReactGA from 'react-ga4';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const flatCart = [
  { id: 'p1', name: 'ECG Machine', category: 'Diagnostic Equipment', price: 100, quantity: 2 },
  { _id: 'p2', name: 'Dengue Test Kit', category: { name: 'Rapid Tests' }, price: 50, quantity: 1 },
];

beforeEach(() => {
  jest.clearAllMocks();
  GA4Tracker.isInitialized = false;
  GA4Tracker._initPromise = null;
  GA4Tracker._purchaseFired.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

describe('GA4Tracker ecommerce funnel', () => {
  it('normalizes populated category objects for view_item and add_to_cart', async () => {
    GA4Tracker.initialize('G-TEST123');
    const product = {
      _id: 'p9',
      name: 'Chemistry Reagent',
      category: { _id: 'c1', name: 'Laboratory Reagents' },
      price: 75,
    };

    GA4Tracker.trackViewItem(product);
    GA4Tracker.trackAddToCart(product, 2);

    await flush();

    const viewItem = ReactGA.event.mock.calls.find((call) => call[0] === 'view_item');
    const addToCart = ReactGA.event.mock.calls.find((call) => call[0] === 'add_to_cart');
    expect(viewItem[1].items[0].item_category).toBe('Laboratory Reagents');
    expect(addToCart[1].items[0].item_category).toBe('Laboratory Reagents');
  });

  it('emits begin_checkout from the flat cart shape used by CheckoutPage', async () => {
    GA4Tracker.initialize('G-TEST123');

    GA4Tracker.trackBeginCheckout(flatCart, 250);

    await flush();

    expect(ReactGA.event).toHaveBeenCalledWith(
      'begin_checkout',
      expect.objectContaining({
        currency: 'BDT',
        value: 250,
        items: [
          {
            item_id: 'p1',
            item_name: 'ECG Machine',
            item_category: 'Diagnostic Equipment',
            price: 100,
            quantity: 2,
          },
          {
            item_id: 'p2',
            item_name: 'Dengue Test Kit',
            item_category: 'Rapid Tests',
            price: 50,
            quantity: 1,
          },
        ],
      })
    );
  });

  it('still supports the nested { product, quantity } cart shape', async () => {
    GA4Tracker.initialize('G-TEST123');

    GA4Tracker.trackBeginCheckout(
      [{ product: { _id: 'p3', name: 'Nebulizer', category: 'Equipment', price: 80 }, quantity: 3 }],
      240
    );

    await flush();

    expect(ReactGA.event).toHaveBeenCalledWith(
      'begin_checkout',
      expect.objectContaining({
        value: 240,
        items: [expect.objectContaining({ item_id: 'p3', quantity: 3 })],
      })
    );
  });

  it('emits view_cart with a computed value and item list', async () => {
    GA4Tracker.initialize('G-TEST123');

    GA4Tracker.trackViewCart(flatCart);

    await flush();

    expect(ReactGA.event).toHaveBeenCalledWith(
      'view_cart',
      expect.objectContaining({
        currency: 'BDT',
        value: 250,
        items: expect.arrayContaining([
          expect.objectContaining({ item_id: 'p1', quantity: 2 }),
          expect.objectContaining({ item_id: 'p2', quantity: 1 }),
        ]),
      })
    );
  });

  it('adds GA4 add_payment_info without removing payment_method_selected', async () => {
    GA4Tracker.initialize('G-TEST123');

    GA4Tracker.trackPaymentMethodSelected('cod', {
      value: 250,
      items: flatCart,
      shippingTier: 'standard',
    });

    await flush();

    expect(ReactGA.event).toHaveBeenCalledWith(
      'payment_method_selected',
      expect.objectContaining({ payment_method: 'cod' })
    );
    expect(ReactGA.event).toHaveBeenCalledWith(
      'add_payment_info',
      expect.objectContaining({
        currency: 'BDT',
        value: 250,
        payment_type: 'cod',
        shipping_tier: 'standard',
        items: expect.arrayContaining([expect.objectContaining({ item_id: 'p1' })]),
      })
    );
  });

  it('reports purchase with a unique transaction id and dedupes repeats', async () => {
    GA4Tracker.initialize('G-TEST123');

    const order = {
      orderId: 'ORD-1001',
      total: 300,
      deliveryFee: 50,
      paymentMethod: 'cod',
      items: [{ product: 'p1', name: 'ECG Machine', price: 100, quantity: 3 }],
    };

    GA4Tracker.trackPurchase(order);
    GA4Tracker.trackPurchase(order);

    await flush();

    expect(ReactGA.event).toHaveBeenCalledTimes(1);
    expect(ReactGA.event).toHaveBeenCalledWith(
      'purchase',
      expect.objectContaining({
        transaction_id: 'ORD-1001',
        currency: 'BDT',
        value: 300,
        shipping: 50,
      })
    );
  });

  it('never sends contact PII in ecommerce payloads', async () => {
    GA4Tracker.initialize('G-TEST123');

    GA4Tracker.trackBeginCheckout(flatCart, 250);
    GA4Tracker.trackPaymentMethodSelected('cod', { value: 250, items: flatCart });
    GA4Tracker.trackPurchase({
      orderId: 'ORD-1002',
      total: 250,
      deliveryFee: 0,
      paymentMethod: 'cod',
      items: [{ product: 'p1', name: 'ECG Machine', price: 100, quantity: 2 }],
    });

    await flush();

    for (const call of ReactGA.event.mock.calls) {
      const payload = call[1] || {};
      for (const key of ['email', 'phone', 'customer_email', 'customer_phone', 'name']) {
        expect(payload).not.toHaveProperty(key);
      }
      expect(JSON.stringify(payload)).not.toContain('@');
    }
  });
});
