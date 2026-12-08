// P3 regression guard: guest-cart work must not change the purchase contract.
// Purchase stays server-confirmed, deduplicated by transaction id, BDT and PII-free.

jest.mock('react-ga4', () => ({
  initialize: jest.fn(),
  send: jest.fn(),
  event: jest.fn(),
  set: jest.fn(),
}));

import GA4Tracker from '../GA4Tracker';
import ReactGA from 'react-ga4';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const order = {
  orderId: 'ORD-9001',
  total: 250,
  deliveryFee: 50,
  paymentMethod: 'cod',
  items: [{ product: '507f1f77bcf86cd799439011', name: 'ECG Machine', price: 100, quantity: 2 }],
};

beforeEach(() => {
  jest.clearAllMocks();
  GA4Tracker.isInitialized = false;
  GA4Tracker._initPromise = null;
  GA4Tracker._purchaseFired.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => console.error.mockRestore());

describe('purchase guard', () => {
  it('fires one BDT purchase with a unique transaction id and no PII', async () => {
    GA4Tracker.initialize('G-TEST123');

    GA4Tracker.trackPurchase(order);
    GA4Tracker.trackPurchase(order);

    await flush();

    expect(ReactGA.event).toHaveBeenCalledTimes(1);
    const [name, payload] = ReactGA.event.mock.calls[0];
    expect(name).toBe('purchase');
    expect(payload).toMatchObject({
      transaction_id: 'ORD-9001',
      currency: 'BDT',
      value: 250,
      shipping: 50,
      payment_method: 'cod',
    });
    for (const key of ['email', 'phone', 'customer_email', 'customer_phone', 'name']) {
      expect(payload).not.toHaveProperty(key);
    }
    expect(JSON.stringify(payload)).not.toContain('@');
  });
});
