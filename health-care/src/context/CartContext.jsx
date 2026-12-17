"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import GA4Tracker from '@/services/GA4Tracker';
import { showToast } from '@/components/ui/Toast';
import { API } from '@/constants/api';
import {
  GUEST_CART_STORAGE_KEY,
  MAX_GUEST_QUANTITY_PER_LINE,
  checkGuestCartEligibility,
  clearGuestCart,
  isGuestCartEnabled,
  readGuestCart,
  writeGuestCart,
} from '@/utils/guestCart';

import { CART_CONFIG } from '@/constants/config';

const MAX_CART_ITEMS = CART_CONFIG.MAX_ITEMS;
const AUTH_CART_STORAGE_KEY = 'Mediport_cart';
const CartContext = createContext();

const EMPTY_CART = [];

function readStoredAuthCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AUTH_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Keep the pre-P3 sanitisation for the authenticated cart.
    return parsed.map((item) => ({
      ...item,
      brand: typeof item.brand === 'object' ? (item.brand?.name || '') : (item.brand || ''),
      category: typeof item.category === 'object' ? (item.category?.name || '') : (item.category || ''),
    }));
  } catch {
    return [];
  }
}

function hasAuthToken() {
  if (typeof window === 'undefined') return false;
  try {
    return !!localStorage.getItem('Mediport_token');
  } catch {
    return false;
  }
}

// Debounced localStorage persistence — avoids a synchronous JSON.stringify
// + write on every cart mutation (rapid quantity clicks, multi-add).
const persistQueue = new Map();
function clearScheduledPersist() {
  persistQueue.clear();
}
function schedulePersist(key, value) {
  persistQueue.set(key, value);
  if (persistQueue.size === 1) {
    setTimeout(() => {
      persistQueue.forEach((v, k) => {
        try {
          localStorage.setItem(k, JSON.stringify(v));
        } catch {
          // localStorage may be blocked (Safari private mode, etc.)
        }
      });
      persistQueue.clear();
    }, 250);
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  // FIX-009: Use a ref instead of state so the guard is synchronously readable
  // across all closures — prevents double-sync on rapid login events.
  const syncPendingRef = useRef(false);
  // P3: a guest cart is merged once per login session. The server merge is
  // idempotent (max quantity), but this avoids duplicate sync requests.
  const guestMergeDoneRef = useRef(false);

  // Hydrate once: detect auth + load the correct storage bucket. Waiting for
  // this before persisting prevents an early render from writing an empty cart
  // over the saved guest/auth cart.
  useEffect(() => {
    const hydrateCart = () => {
      const loggedIn = hasAuthToken();
      setIsLoggedIn(loggedIn);
      setCart(
        !loggedIn && isGuestCartEnabled()
          ? readGuestCart()
          : readStoredAuthCart()
      );
      setHydrated(true);
    };
    hydrateCart();
  }, []);

  // Update cart in backend if logged in
  const updateBackendCart = useCallback(async (action, productId, quantity, size = null) => {
    if (!isLoggedIn) return;

    try {
      const token = localStorage.getItem('Mediport_token');
      let url = `${API}/cart/items`;
      let method = 'POST';
      let body = {};

      if (action === 'add') {
        body = { productId, quantity, selectedSize: size };
      } else if (action === 'update') {
        url = `${API}/cart/items/${productId}`;
        method = 'PUT';
        body = { quantity, selectedSize: size };
      } else if (action === 'remove') {
        // F6 — backend targets product+size rows; without ?size it would
        // delete every variant of the product.
        url = `${API}/cart/items/${productId}${size?.name ? `?size=${encodeURIComponent(size.name)}` : ''}`;
        method = 'DELETE';
      } else if (action === 'clear') {
        url = `${API}/cart`;
        method = 'DELETE';
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: method !== 'DELETE' ? JSON.stringify(body) : undefined
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Cart sync failed (${res.status})`);
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.error('Backend cart update error:', error);
      showToast.error('Cart update failed. Please try again.');
    }
  }, [isLoggedIn]);

  // Sync cart to backend when user logs in
   
  const syncCartToBackend = useCallback(async () => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('Mediport_token');
    if (!token || syncPendingRef.current || cart.length === 0) return;

    syncPendingRef.current = true;
    const guestItemsBeforeMerge = cart;
    try {
      const response = await fetch(`${API}/cart/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items: cart })
      });

      if (!response.ok) {
        throw new Error(`Cart sync failed (${response.status})`);
      }

      const data = await response.json();
      if (data.success && data.data && Array.isArray(data.data.items)) {
        // Update cart with merged result from backend — normalize populated fields
        const mergedCart = data.data.items.map(item => ({
          id: item.product._id,
          _id: item.product._id,
          name: item.product.name,
          slug: item.product.slug,
          price: item.price,
          images: item.product.images,
          brand: typeof item.product.brand === 'object' ? (item.product.brand?.name || '') : (item.product.brand || ''),
          category: typeof item.product.category === 'object' ? (item.product.category?.name || '') : (item.product.category || ''),
          stock: item.product.stock,
          quantity: item.quantity,
          // F3 — survive login-sync so sized items stay orderable and distinct
          selectedSize: item.selectedSize || null,
        }));
        setCart(mergedCart);

        if (isGuestCartEnabled()) {
          const lineKey = (item) =>
            `${item.id || item._id}::${item.selectedSize?.name || ''}`;
          const beforeByKey = new Map(guestItemsBeforeMerge.map((item) => [lineKey(item), item]));
          const mergedKeys = new Set(mergedCart.map(lineKey));
          const removed = guestItemsBeforeMerge.filter((item) => !mergedKeys.has(lineKey(item)));
          const priceChanged = mergedCart.some((item) => {
            const before = beforeByKey.get(lineKey(item));
            return before && Number(before.price) !== Number(item.price);
          });

          // The guest bucket is retired only after a confirmed reconciliation.
          clearGuestCart();
          guestMergeDoneRef.current = true;

          if (removed.length > 0) {
            showToast.warning(
              `${removed.length} cart item${removed.length === 1 ? '' : 's'} removed because they are no longer available.`
            );
          } else if (priceChanged) {
            showToast.info('Some cart prices were updated to current catalogue prices.');
          }
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.error('Cart sync error:', error);
      showToast.warning('Could not sync cart. Changes saved locally.');
    } finally {
      syncPendingRef.current = false;
    }
  }, [cart]);

  // Listen for login event to trigger cart sync
  // syncCartToBackendRef keeps this listener stable so it is not torn
  // down/re-added on every cart mutation.
  const syncCartToBackendRef = useRef(syncCartToBackend);
  useEffect(() => {
    syncCartToBackendRef.current = syncCartToBackend;
  }, [syncCartToBackend]);

  useEffect(() => {
    const handleLogin = () => {
      setIsLoggedIn(true);
      if (isGuestCartEnabled() && guestMergeDoneRef.current) return;
      // Sync cart after a short delay to ensure the token is stored
      setTimeout(() => {
        syncCartToBackendRef.current();
      }, 500);
    };

    const handleLogout = () => {
      // Account boundary: discard the previous account's cart and any
      // unmerged guest cart so a shared browser cannot leak one into another.
      guestMergeDoneRef.current = false;
      syncPendingRef.current = false;
      // Drop any debounced write queued before logout so it cannot re-create
      // the previous account's cart after the session boundary.
      clearScheduledPersist();
      setIsLoggedIn(false);
      setCart([]);
      try {
        localStorage.removeItem(AUTH_CART_STORAGE_KEY);
        clearGuestCart();
      } catch {
        // ignore storage failures
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('user-logged-in', handleLogin);
      window.addEventListener('user-logged-out', handleLogout);
      return () => {
        window.removeEventListener('user-logged-in', handleLogin);
        window.removeEventListener('user-logged-out', handleLogout);
      };
    }
  }, []);

  // Persist to the correct bucket only after hydration. Guests use a separate
  // key so an account cart can never bleed into another account on logout.
  useEffect(() => {
    if (!hydrated) return;
    if (!isLoggedIn && isGuestCartEnabled()) {
      writeGuestCart(cart);
    } else {
      schedulePersist(AUTH_CART_STORAGE_KEY, cart);
    }
  }, [cart, hydrated, isLoggedIn]);

  // Keep guest carts in sync across tabs (same browser only, no PII).
  useEffect(() => {
    if (!isGuestCartEnabled()) return;
    const handleStorage = (event) => {
      if (event.key !== GUEST_CART_STORAGE_KEY || isLoggedIn) return;
      setCart(readGuestCart());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [isLoggedIn]);

  const addToCart = useCallback((product, quantity = 1, options = {}) => {
    // Quote-only products (price 0 / missing) must never enter the cart at ৳0.
    if (!(Number(product?.price) > 0)) {
      showToast.info('This product is available by quotation. Please request a quote.');
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('Mediport_token') : null;
    const guestEnabled = isGuestCartEnabled();
    const isGuest = !token && guestEnabled;

    // P3 flag off (production default): preserve the existing login gate.
    if (!token && !guestEnabled) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('require-login-for-cart', {
          detail: { productName: product?.name || '' }
        }));
      }
      return;
    }

    const safeQty = isGuest
      ? Math.max(1, Math.floor(Number(quantity) || 1))
      : Math.max(1, quantity);
    const productId = product.id || product._id;
    const { size } = options;
    
    if (!productId) {
      process.env.NODE_ENV !== "production" && console.error('Product missing ID:', product);
      showToast.error('Failed to add product to cart');
      return;
    }

    // Normalize populated objects to plain strings so cart items are always serializable
    const normalizedProduct = {
      ...product,
      id: productId,
      brand: typeof product.brand === 'object' ? (product.brand?.name || '') : (product.brand || ''),
      category: typeof product.category === 'object' ? (product.category?.name || '') : (product.category || ''),
    };

    // Add size information if provided
    if (size) {
      normalizedProduct.selectedSize = {
        name: size.name,
        priceAdjustment: size.priceAdjustment || 0
      };
    }

    // For products with sizes, treat each size as a unique cart item
    const cartKey = size ? `${productId}-${size.name}` : productId;
    const existingItem = cart.find(item => {
      const itemId = item.id || item._id;
      const itemSize = item.selectedSize?.name;
      const currentSize = size?.name;

      if (size) {
        return itemId === productId && itemSize === currentSize;
      }
      return itemId === productId && !itemSize;
    });

    if (isGuest) {
      const eligibility = checkGuestCartEligibility(
        product,
        safeQty,
        existingItem?.quantity || 0,
        size
      );
      if (!eligibility.ok) {
        showToast.warning(eligibility.message);
        return;
      }
    }

    if (cart.length >= MAX_CART_ITEMS) {
      showToast.warning(`Cart is full! Maximum ${MAX_CART_ITEMS} items allowed.`);
      return;
    }

    let newCart;
    if (existingItem) {
      newCart = cart.map(item => {
        const itemId = item.id || item._id;
        const itemSize = item.selectedSize?.name;
        const currentSize = size?.name;

        if (size) {
          return (itemId === productId && itemSize === currentSize)
            ? { ...item, quantity: item.quantity + safeQty }
            : item;
        }
        return (itemId === productId && !itemSize)
          ? { ...item, quantity: item.quantity + safeQty }
          : item;
      });
      showToast.success(`Updated ${product.name}${size ? ` (${size.name})` : ''} quantity in cart`);
    } else {
      newCart = [...cart, { ...normalizedProduct, quantity: safeQty }];
      showToast.success(`${product.name}${size ? ` (${size.name})` : ''} added to cart!`);
    }

    // Side effects live OUTSIDE the state updater so React can never run them
    // twice (StrictMode double-invoke) — no duplicate analytics or sync calls.
    setCart(newCart);
    GA4Tracker.trackAddToCart(product, safeQty);
    if (token) {
      updateBackendCart('add', productId, safeQty, size);
    }
  }, [cart, updateBackendCart]);

  const removeFromCart = useCallback((productId) => {
    // FIX-004: Use (i.id || i._id) so items stored with only _id (e.g. from
    // old localStorage snapshots) can also be found and removed.
    const item = cart.find(i => (i.id || i._id) === productId);
    if (item) {
      GA4Tracker.trackRemoveFromCart(item, item.quantity);
      showToast.info(`${item.name}${item.selectedSize ? ` (${item.selectedSize.name})` : ''} removed from cart`);
    }

    setCart(cart.filter(i =>
      !((i.id || i._id) === productId &&
        (!i.selectedSize || !item?.selectedSize || i.selectedSize.name === item.selectedSize.name))
    ));
    // F6 — pass the variant's size so the server removes only that row.
    updateBackendCart('remove', productId, null, item?.selectedSize || null);
  }, [cart, updateBackendCart]);

  const updateQuantity = useCallback((productId, quantity, options = {}) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('Mediport_token') : null;
    const isGuest = !token && isGuestCartEnabled();
    // Enforce minimum quantity of 1
    const safeQty = isGuest
      ? Math.max(1, Math.floor(Number(quantity) || 1))
      : Math.max(1, quantity);
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    if (isGuest && safeQty > MAX_GUEST_QUANTITY_PER_LINE) {
      showToast.warning(`Maximum ${MAX_GUEST_QUANTITY_PER_LINE} units per item.`);
      return;
    }
    const item = cart.find(i =>
      (i.id || i._id) === productId &&
      (!options.size || !i.selectedSize || i.selectedSize.name === options.size.name)
    );
    // FIX-012: Soft stock guard — don't exceed known stock count.
    // Stock may be stale (from localStorage), so this is a UX guard only;
    // the server performs the authoritative check at order placement.
    if (item?.stock > 0 && safeQty > item.stock) {
      showToast.warning(`Only ${item.stock} units available`);
      return;
    }
    setCart(cart.map(i =>
      ((i.id || i._id) === productId &&
        (!options.size || !i.selectedSize || i.selectedSize.name === options.size.name))
        ? { ...i, quantity: safeQty }
        : i
    ));
    // F6 — forward the variant's size so the correct server row is updated.
    if (token) {
      updateBackendCart('update', productId, safeQty, options.size || item?.selectedSize || null);
    }
  }, [cart, removeFromCart, updateBackendCart]);

  const clearCart = useCallback(() => {
    setCart([]);
    showToast.success('Cart cleared successfully');
    
    // Update backend if logged in
    updateBackendCart('clear');
  }, [updateBackendCart]);

  // Memoized cart total — recalculates whenever cart changes
  const getCartTotal = useCallback(() => {
    return cart.reduce((total, item) => total + ((item.price || 0) * item.quantity), 0);
  }, [cart]);

  const getCartCount = useCallback(() => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  }, [cart]);

  // Memoized cart total value for consumers that need it as a value (not function)
  const cartTotal = useMemo(() => getCartTotal(), [getCartTotal]);
  const cartCount = useMemo(() => getCartCount(), [getCartCount]);

  const value = useMemo(() => ({
    cart,
    cartReady: hydrated,
    guestCartEnabled: isGuestCartEnabled(),
    cartTotal,
    cartCount,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount,
    syncCartToBackend
  }), [cart, hydrated, cartTotal, cartCount, addToCart, removeFromCart, updateQuantity, clearCart, getCartTotal, getCartCount, syncCartToBackend]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
