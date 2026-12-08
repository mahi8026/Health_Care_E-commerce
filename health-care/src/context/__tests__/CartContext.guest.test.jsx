import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import { CartProvider, useCart } from '../CartContext';
import {
  GUEST_CART_STORAGE_KEY,
  readGuestCart,
  writeGuestCart,
} from '@/utils/guestCart';
import { showToast } from '@/components/ui/Toast';
import GA4Tracker from '@/services/GA4Tracker';

jest.mock('@/components/ui/Toast', () => ({
  showToast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('@/services/GA4Tracker', () => ({
  __esModule: true,
  default: {
    trackAddToCart: jest.fn(),
    trackRemoveFromCart: jest.fn(),
  },
}));

const P1 = '507f1f77bcf86cd799439011';
const P2 = '507f1f77bcf86cd799439022';
const originalFlag = process.env.NEXT_PUBLIC_GUEST_CART_ENABLED;
const baseProduct = {
  id: P1,
  name: 'ECG Machine',
  price: 100,
  stock: 10,
  category: 'Diagnostic Equipment',
  images: [],
};
const secondProduct = { ...baseProduct, id: P2, name: 'Dengue Test Kit', price: 50 };
const sizedProduct = {
  ...baseProduct,
  variants: { sizes: [{ name: 'L', stock: 5, priceAdjustment: 10, isAvailable: true }] },
};

function Harness() {
  const cart = useCart();
  return (
    <div>
      <span data-testid="ready">{String(cart.cartReady)}</span>
      <span data-testid="cart">{JSON.stringify(cart.cart)}</span>
      <button onClick={() => cart.addToCart(baseProduct, 1)}>addP1</button>
      <button onClick={() => cart.addToCart(secondProduct, 1)}>addP2</button>
      <button onClick={() => cart.addToCart(sizedProduct, 1, { size: { name: 'L', priceAdjustment: 10 } })}>
        addSized
      </button>
      <button onClick={() => cart.addToCart({ ...baseProduct, price: 0 }, 1)}>addUnpriced</button>
      <button onClick={() => cart.addToCart({ ...baseProduct, stock: 0 }, 1)}>addOutOfStock</button>
      <button onClick={() => cart.addToCart({ ...baseProduct, stock: 5 }, 10)}>addOverStock</button>
      <button onClick={() => cart.addToCart({ ...baseProduct, stock: 1000 }, 100)}>addTooMany</button>
      <button onClick={() => cart.addToCart({ ...baseProduct, stock: 1000 }, 99)}>add99</button>
      <button onClick={() => cart.updateQuantity(P1, 5)}>qty5</button>
      <button onClick={() => cart.updateQuantity(P1, 100)}>qty100</button>
      <button onClick={() => cart.removeFromCart(P1)}>removeP1</button>
      <button onClick={() => cart.clearCart()}>clear</button>
      <button onClick={() => cart.syncCartToBackend()}>sync</button>
    </div>
  );
}

const renderCart = () => render(<CartProvider><Harness /></CartProvider>);
const cartJson = () => JSON.parse(screen.getByTestId('cart').textContent);
const waitForHydration = async () => {
  await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'));
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'true';
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
});

afterEach(() => {
  cleanup();
});

afterAll(() => {
  if (originalFlag === undefined) delete process.env.NEXT_PUBLIC_GUEST_CART_ENABLED;
  else process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = originalFlag;
});

describe('guest add-to-cart', () => {
  it('adds a product without a token and persists it locally', async () => {
    renderCart();
    await waitForHydration();

    fireEvent.click(screen.getByText('addP1'));

    await waitFor(() => expect(cartJson()).toHaveLength(1));
    expect(cartJson()[0]).toMatchObject({ id: P1, quantity: 1 });
    expect(readGuestCart()).toEqual([expect.objectContaining({ id: P1, quantity: 1 })]);
    expect(GA4Tracker.trackAddToCart).toHaveBeenCalledTimes(1);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('adds multiple products and variants without merging different sizes', async () => {
    renderCart();
    await waitForHydration();

    fireEvent.click(screen.getByText('addP1'));
    fireEvent.click(screen.getByText('addP2'));
    fireEvent.click(screen.getByText('addSized'));
    fireEvent.click(screen.getByText('addSized'));

    await waitFor(() => expect(cartJson()).toHaveLength(3));
    const sized = cartJson().find((item) => item.selectedSize?.name === 'L');
    expect(sized.quantity).toBe(2);
    expect(GA4Tracker.trackAddToCart).toHaveBeenCalledTimes(4);
  });

  it('updates quantities, enforces 99 per line and removes items', async () => {
    renderCart();
    await waitForHydration();

    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(cartJson()).toHaveLength(1));

    fireEvent.click(screen.getByText('qty5'));
    await waitFor(() => expect(cartJson()[0].quantity).toBe(5));

    fireEvent.click(screen.getByText('qty100'));
    expect(cartJson()[0].quantity).toBe(5);
    expect(showToast.warning).toHaveBeenCalledWith('Maximum 99 units per item.');

    fireEvent.click(screen.getByText('removeP1'));
    await waitFor(() => expect(cartJson()).toHaveLength(0));
    expect(GA4Tracker.trackRemoveFromCart).toHaveBeenCalledTimes(1);
  });

  it('allows the 99 boundary but rejects the 100th unit', async () => {
    renderCart();
    await waitForHydration();

    fireEvent.click(screen.getByText('add99'));
    await waitFor(() => expect(cartJson()).toHaveLength(1));
    expect(cartJson()[0].quantity).toBe(99);

    fireEvent.click(screen.getByText('addTooMany'));
    expect(cartJson()[0].quantity).toBe(99);
    expect(showToast.warning).toHaveBeenCalledWith('Maximum 99 units per item.');
  });

  it('survives refresh from guest storage', async () => {
    const first = renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(readGuestCart()).toHaveLength(1));
    first.unmount();

    renderCart();
    await waitForHydration();
    await waitFor(() => expect(cartJson()).toHaveLength(1));
    expect(cartJson()[0]).toMatchObject({ id: P1, quantity: 1 });
  });

  it('ignores malformed or unknown-version guest storage', async () => {
    localStorage.setItem(GUEST_CART_STORAGE_KEY, '{not json');
    renderCart();
    await waitForHydration();
    expect(cartJson()).toEqual([]);

    cleanup();
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify({ v: 99, items: [{ id: P1 }] }));
    renderCart();
    await waitForHydration();
    expect(cartJson()).toEqual([]);
  });

  it('blocks quote-only, out-of-stock and over-stock guest adds without analytics', async () => {
    renderCart();
    await waitForHydration();

    fireEvent.click(screen.getByText('addUnpriced'));
    fireEvent.click(screen.getByText('addOutOfStock'));
    fireEvent.click(screen.getByText('addOverStock'));
    fireEvent.click(screen.getByText('addTooMany'));

    expect(cartJson()).toEqual([]);
    expect(GA4Tracker.trackAddToCart).not.toHaveBeenCalled();
    expect(showToast.warning).toHaveBeenCalledWith(
      'This item is available by quotation. Please use Request a Quote.'
    );
    expect(showToast.warning).toHaveBeenCalledWith('Only 0 units available.');
    expect(showToast.warning).toHaveBeenCalledWith('Only 5 units available.');
    expect(showToast.warning).toHaveBeenCalledWith('Maximum 99 units per item.');
  });

  it('keeps the legacy login gate when the feature flag is off', async () => {
    process.env.NEXT_PUBLIC_GUEST_CART_ENABLED = 'false';
    const loginPrompt = jest.fn();
    window.addEventListener('require-login-for-cart', loginPrompt);

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));

    expect(cartJson()).toEqual([]);
    expect(loginPrompt).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(GUEST_CART_STORAGE_KEY)).toBeNull();
    expect(GA4Tracker.trackAddToCart).not.toHaveBeenCalled();

    window.removeEventListener('require-login-for-cart', loginPrompt);
  });

  it('stores only product data in the guest bucket (no PII or auth secrets)', async () => {
    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(readGuestCart()).toHaveLength(1));

    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    expect(raw).not.toContain('token');
    expect(raw).not.toContain('email');
    expect(raw).not.toContain('phone');
    expect(raw).not.toContain('password');
  });

  it('updates an open tab when another tab changes the guest cart', async () => {
    renderCart();
    await waitForHydration();
    const other = [{ id: P2, _id: P2, name: 'Dengue Test Kit', price: 50, quantity: 2 }];
    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify({ v: 1, items: other }));

    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: GUEST_CART_STORAGE_KEY }));
    });

    await waitFor(() => expect(cartJson()).toHaveLength(1));
    expect(cartJson()[0]).toMatchObject({ id: P2, quantity: 2 });
  });
});

describe('authenticated behaviour and login reconciliation', () => {
  const mergedItem = (quantity = 1, price = 100) => ({
    product: {
      _id: P1,
      name: 'ECG Machine',
      slug: 'ecg-machine',
      images: [],
      brand: 'Mediport',
      category: 'Diagnostic Equipment',
      stock: 10,
    },
    quantity,
    price,
    selectedSize: null,
  });

  it('keeps the existing authenticated add-to-cart path and does not use guest storage', async () => {
    localStorage.setItem('Mediport_token', 'test-token');
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));

    await waitFor(() => expect(cartJson()).toHaveLength(1));
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(global.fetch.mock.calls[0][0]).toContain('/cart/items');
    expect(localStorage.getItem(GUEST_CART_STORAGE_KEY)).toBeNull();
  });

  it('merges a guest cart once on login, adopts server quantities/prices and retires the guest bucket', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { items: [mergedItem(3, 120)] } }),
    });

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(readGuestCart()).toHaveLength(1));

    localStorage.setItem('Mediport_token', 'test-token');
    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-in'));
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(global.fetch.mock.calls[0][0]).toContain('/cart/sync');
    await waitFor(() => expect(readGuestCart()).toEqual([]));
    await waitFor(() => expect(cartJson()[0]).toMatchObject({ id: P1, quantity: 3, price: 120 }));
    // The merge must not report a second add_to_cart.
    expect(GA4Tracker.trackAddToCart).toHaveBeenCalledTimes(1);

    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-in'));
    });
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('explains items removed during reconciliation', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { items: [mergedItem(1, 100)] } }),
    });

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    fireEvent.click(screen.getByText('addP2'));
    await waitFor(() => expect(readGuestCart()).toHaveLength(2));

    localStorage.setItem('Mediport_token', 'test-token');
    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-in'));
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1), { timeout: 3000 });
    await waitFor(() => expect(cartJson()).toHaveLength(1));
    expect(showToast.warning).toHaveBeenCalledWith(
      '1 cart item removed because they are no longer available.'
    );
  });

  it('drops a debounced account-cart write when logout happens first', async () => {
    localStorage.setItem('Mediport_token', 'test-token');
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(cartJson()).toHaveLength(1));

    // The auth-cart persistence is debounced by 250ms; logout immediately.
    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-out'));
    });
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(localStorage.getItem('Mediport_cart')).toBeNull();
    expect(cartJson()).toEqual([]);
  });

  it('resets the in-memory and stored carts on logout', async () => {
    localStorage.setItem('Mediport_token', 'test-token');
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(cartJson()).toHaveLength(1));

    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-out'));
    });

    await waitFor(() => expect(cartJson()).toEqual([]));
    expect(localStorage.getItem('Mediport_cart')).toBeNull();
    expect(readGuestCart()).toEqual([]);
  });

  it('does not merge a guest cart into a second account after logout', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { items: [mergedItem(1, 100)] } }),
    });

    renderCart();
    await waitForHydration();
    fireEvent.click(screen.getByText('addP1'));
    await waitFor(() => expect(readGuestCart()).toHaveLength(1));

    localStorage.setItem('Mediport_token', 'account-a');
    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-in'));
    });
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1), { timeout: 3000 });

    act(() => {
      window.dispatchEvent(new CustomEvent('user-logged-out'));
    });
    await waitFor(() => expect(cartJson()).toEqual([]));
    cleanup();

    localStorage.setItem('Mediport_token', 'account-b');
    renderCart();
    await waitForHydration();
    await new Promise((resolve) => setTimeout(resolve, 700));

    expect(global.fetch).toHaveBeenCalledTimes(1); // no second merge
    expect(cartJson()).toEqual([]);
  });
});
