import { render, screen, waitFor } from '@testing-library/react';
import CheckoutEntryGuard from '../CheckoutEntryGuard';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/context/CartContext', () => ({ useCart: jest.fn() }));

const { useRouter } = require('next/navigation');
const originalFlag = process.env.NEXT_PUBLIC_GUEST_CART_ENABLED;

const setCartState = (cart, cartReady = true) => {
  useCart.mockReturnValue({ cart, cartReady });
};

beforeEach(() => {
  jest.clearAllMocks();
  process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'true';
  useRouter.mockReturnValue({ replace: jest.fn() });
  useAuth.mockReturnValue({ user: null, loading: false });
});

afterAll(() => {
  if (originalFlag === undefined) delete process.env.NEXT_PUBLIC_GUEST_CART_ENABLED;
  else process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = originalFlag;
});

describe('CheckoutEntryGuard', () => {
  it('sends a guest with a cart to login with a safe checkout return path', async () => {
    setCartState([{ id: '507f1f77bcf86cd799439011', quantity: 1 }]);
    render(<CheckoutEntryGuard><div>checkout body</div></CheckoutEntryGuard>);

    await waitFor(() =>
      expect(useRouter().replace).toHaveBeenCalledWith(
        '/login?redirect=%2Fcheckout&reason=checkout'
      )
    );
    expect(screen.queryByText('checkout body')).toBeNull();
  });

  it('sends a guest with an empty cart back to the cart page', async () => {
    setCartState([]);
    render(<CheckoutEntryGuard><div>checkout body</div></CheckoutEntryGuard>);

    await waitFor(() => expect(useRouter().replace).toHaveBeenCalledWith('/cart'));
  });

  it('renders checkout for an authenticated customer', async () => {
    useAuth.mockReturnValue({ user: { id: 'user-1', role: 'customer' }, loading: false });
    setCartState([{ id: 'p1', quantity: 1 }]);
    render(<CheckoutEntryGuard><div>checkout body</div></CheckoutEntryGuard>);

    expect(screen.getByText('checkout body')).toBeTruthy();
    expect(useRouter().replace).not.toHaveBeenCalled();
  });

  it('waits for auth and cart hydration before deciding', () => {
    useAuth.mockReturnValue({ user: null, loading: true });
    setCartState([], false);
    render(<CheckoutEntryGuard><div>checkout body</div></CheckoutEntryGuard>);

    expect(screen.queryByText('checkout body')).toBeNull();
    expect(useRouter().replace).not.toHaveBeenCalled();
  });

  it('is a pass-through when the feature flag is off', () => {
    process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'false';
    setCartState([]);
    render(<CheckoutEntryGuard><div>checkout body</div></CheckoutEntryGuard>);

    expect(screen.getByText('checkout body')).toBeTruthy();
    expect(useRouter().replace).not.toHaveBeenCalled();
  });
});
