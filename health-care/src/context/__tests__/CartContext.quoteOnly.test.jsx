import { render, screen, fireEvent } from '@testing-library/react';
import { CartProvider, useCart } from '../CartContext';

const mockInfo = jest.fn();
const mockSuccess = jest.fn();

jest.mock('@/components/ui/Toast', () => ({
  showToast: {
    info: (...args) => mockInfo(...args),
    success: (...args) => mockSuccess(...args),
    warning: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/services/GA4Tracker', () => ({
  __esModule: true,
  default: { trackAddToCart: jest.fn(), trackRemoveFromCart: jest.fn() },
}));

function Consumer() {
  const { addToCart, cart } = useCart();
  return (
    <div>
      <span data-testid="cart-size">{cart.length}</span>
      <button
        type="button"
        onClick={() => addToCart({ _id: 'quote-1', name: 'Quote Only Product', price: 0 }, 1)}
      >
        Add unpriced
      </button>
    </div>
  );
}

describe('CartContext quote-only guard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    window.localStorage.setItem('Mediport_token', 'test-token');
    global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }));
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('refuses to add a 0-price product and tells the customer to request a quote', () => {
    render(
      <CartProvider>
        <Consumer />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Add unpriced/i }));

    expect(screen.getByTestId('cart-size').textContent).toBe('0');
    expect(mockInfo).toHaveBeenCalledWith(
      'This product is available by quotation. Please request a quote.'
    );
    expect(mockSuccess).not.toHaveBeenCalled();
  });
});
