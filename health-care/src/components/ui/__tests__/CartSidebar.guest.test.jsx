import { render, screen, fireEvent } from '@testing-library/react';
import CartSidebar from '../CartSidebar';
import { useCart } from '@/context/CartContext';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/context/CartContext', () => ({ useCart: jest.fn() }));

jest.mock('@/services/GA4Tracker', () => ({
  __esModule: true,
  default: { trackEvent: jest.fn() },
}));

const item = {
  id: '507f1f77bcf86cd799439011',
  name: 'ECG Machine',
  price: 100,
  quantity: 2,
  stock: 10,
  images: [],
};

const updateQuantity = jest.fn();
const removeFromCart = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  useCart.mockReturnValue({
    cart: [item],
    updateQuantity,
    removeFromCart,
    getCartTotal: () => 200,
    getCartCount: () => 2,
  });
});

describe('guest cart sidebar', () => {
  it('opens, closes and exposes accessible quantity controls', () => {
    const onClose = jest.fn();
    render(<CartSidebar isOpen onClose={onClose} />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('ECG Machine')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close cart' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for ECG Machine' }));
    expect(updateQuantity).toHaveBeenCalledWith(item.id, 3);

    fireEvent.click(screen.getByRole('button', { name: 'Decrease quantity for ECG Machine' }));
    expect(updateQuantity).toHaveBeenCalledWith(item.id, 1);

    fireEvent.click(screen.getByRole('button', { name: 'Remove ECG Machine from cart' }));
    expect(removeFromCart).toHaveBeenCalledWith(item.id);
  });
});
