import { render, screen, waitFor } from '@testing-library/react';
import CheckoutPage from '../CheckoutPage';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/context/CartContext', () => ({ useCart: jest.fn() }));
jest.mock('@/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/hooks/useT', () => ({ useT: () => (key) => key }));

jest.mock('@/services/GA4Tracker', () => ({
  __esModule: true,
  default: {
    trackBeginCheckout: jest.fn(),
    trackPaymentMethodSelected: jest.fn(),
    trackPurchase: jest.fn(),
  },
}));

jest.mock('@/utils/pricing', () => ({
  calculateCartItemPrice: jest.fn(),
  isEligibleForB2BPricing: jest.fn(() => false),
}));

jest.mock('@/utils/guestCartTracking', () => ({ trackGuestCartForEmail: jest.fn() }));

jest.mock('@/components/checkout/CheckoutSteps', () => () => null);
jest.mock('@/components/checkout/DeliveryAddress', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ value }) =>
      React.createElement('pre', { 'data-testid': 'address-value' }, JSON.stringify(value)),
  };
});
jest.mock('@/components/checkout/DeliveryOptions', () => {
  const DeliveryOptions = () => null;
  return { __esModule: true, default: DeliveryOptions, getDeliveryEta: () => '1-2 business days' };
});
jest.mock('@/components/checkout/PaymentMethods', () => () => null);
jest.mock('@/components/checkout/OrderConfirmation', () => () => null);
jest.mock('@/components/checkout/CheckoutAuthGate', () => () => null);
jest.mock('@/components/payment/PaymentModal', () => () => null);
jest.mock('@/components/ui/Spinner', () => ({
  __esModule: true,
  default: () => null,
  ButtonLoader: () => null,
}));
jest.mock('@/components/checkout/OrderSummary', () => {
  const OrderSummary = () => null;
  return { __esModule: true, default: OrderSummary, getDeliveryFee: () => 70 };
});

const cartItems = [
  { id: '507f1f77bcf86cd799439011', name: 'ECG Machine', category: 'Diagnostic Equipment', price: 100, quantity: 2 },
];

function setupCart() {
  useCart.mockReturnValue({
    cart: cartItems,
    cartReady: true,
    clearCart: jest.fn(),
    getCartTotal: () => 200,
  });
}

const addressValue = () => JSON.parse(screen.getByTestId('address-value').textContent);

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  setupCart();
});

describe('CheckoutPage saved-address prefill', () => {
  it('derives the division when prefilling a saved non-Dhaka address', async () => {
    useAuth.mockReturnValue({
      user: {
        name: 'Dr Buyer',
        phone: '01712345678',
        addresses: [
          {
            street: '12 CDA Avenue',
            district: 'Chattogram',
            thana: 'Panchlaish',
            postcode: '4000',
          },
        ],
      },
      isAuthenticated: () => true,
      loading: false,
    });

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(addressValue()).toMatchObject({
        fullName: 'Dr Buyer',
        phone: '01712345678',
        street: '12 CDA Avenue',
        division: 'Chattogram',
        district: 'Chattogram',
        thana: 'Panchlaish',
        postcode: '4000',
      });
    });
  });

  it('derives the division when restoring a saved checkout address without one', async () => {
    useAuth.mockReturnValue({ user: null, isAuthenticated: () => false, loading: false });
    sessionStorage.setItem(
      'Mediport_checkout_address',
      JSON.stringify({
        fullName: 'Restored Buyer',
        phone: '01712345678',
        street: '5 Zindabazar Road',
        district: 'Sylhet',
        thana: 'Zindabazar',
        postcode: '3100',
      })
    );

    render(<CheckoutPage />);

    await waitFor(() => {
      expect(addressValue()).toMatchObject({
        fullName: 'Restored Buyer',
        division: 'Sylhet',
        district: 'Sylhet',
      });
    });
    expect(sessionStorage.getItem('Mediport_checkout_address')).toBeNull();
  });
});
