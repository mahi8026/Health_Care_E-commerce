// health-care/src/views/__tests__/CheckoutPage.analytics.test.jsx
//
// P2 regression: begin_checkout must fire exactly once, after the persisted
// cart hydrates. Before the fix it ran in a mount-only effect while the cart
// was still empty, so GA4 recorded zero checkout starts.

import { render } from '@testing-library/react';
import CheckoutPage from '../CheckoutPage';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import GA4Tracker from '@/services/GA4Tracker';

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
jest.mock('@/components/checkout/DeliveryAddress', () => () => null);
jest.mock('@/components/checkout/DeliveryOptions', () => () => null);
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
  { id: 'p1', name: 'ECG Machine', category: 'Diagnostic Equipment', price: 100, quantity: 2 },
];

function cartState(cart) {
  return {
    cart,
    clearCart: jest.fn(),
    getCartTotal: () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({
    user: null,
    isAuthenticated: () => false,
    loading: false,
  });
});

describe('CheckoutPage analytics', () => {
  it('fires begin_checkout once after cart hydration and never on an empty cart', () => {
    useCart.mockReturnValue(cartState([]));

    const { rerender } = render(<CheckoutPage />);
    expect(GA4Tracker.trackBeginCheckout).not.toHaveBeenCalled();

    useCart.mockReturnValue(cartState(cartItems));
    rerender(<CheckoutPage />);

    expect(GA4Tracker.trackBeginCheckout).toHaveBeenCalledTimes(1);
    expect(GA4Tracker.trackBeginCheckout).toHaveBeenCalledWith(
      cartItems,
      200
    );

    rerender(<CheckoutPage />);
    expect(GA4Tracker.trackBeginCheckout).toHaveBeenCalledTimes(1);
  });
});
