"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useT } from '@/hooks/useT';
import api from '@/utils/api';
import GA4Tracker from '@/services/GA4Tracker';
import { calculateCartItemPrice, isEligibleForB2BPricing } from '@/utils/pricing';
import CheckoutSteps from '@/components/checkout/CheckoutSteps';
import DeliveryAddress from '@/components/checkout/DeliveryAddress';
import DeliveryOptions, { getDeliveryEta } from '@/components/checkout/DeliveryOptions';
import PaymentMethods from '@/components/checkout/PaymentMethods';
import OrderSummary, { getDeliveryFee } from '@/components/checkout/OrderSummary';
import OrderConfirmation from '@/components/checkout/OrderConfirmation';
import PaymentModal from '@/components/payment/PaymentModal';
import Spinner, { ButtonLoader } from '@/components/ui/Spinner';
import { FaArrowLeft } from 'react-icons/fa';
import CheckoutAuthGate from '@/components/checkout/CheckoutAuthGate';
import { trackGuestCartForEmail } from '@/utils/guestCartTracking';
import { getDivisionForDistrict } from '@/utils/bdLocations';

export default function CheckoutPage({ onBackToCart }) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(2);
  const [selectedDelivery, setSelectedDelivery] = useState('standard');
  const [selectedPayment, setSelectedPayment] = useState('cod');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState(null);
  const [showAuthGate, setShowAuthGate] = useState(false);
  
  // ✅ Security Fix #4: Generate idempotency key to prevent double charging
  const [idempotencyKey] = useState(() => {
    // Generate once per checkout session (survives re-renders)
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `checkout-${timestamp}-${random}`;
  });
  
  const [deliveryAddress, setDeliveryAddress] = useState({
    fullName: '',
    email: '',
    phone: '',
    street: '',
    division: 'Dhaka',
    district: 'Dhaka',
    thana: '',
    postcode: '',
    instructions: '',
  });
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [redeemedPoints, setRedeemedPoints] = useState(0);

  const { cart, clearCart, getCartTotal } = useCart();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const t = useT();

  // Restore saved delivery address from sessionStorage (survives auth redirect)
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('Mediport_checkout_address');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.division) parsed.division = getDivisionForDistrict(parsed.district);
        // Merge so fields added after the session snapshot keep their defaults.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDeliveryAddress((prev) => ({ ...prev, ...parsed }));
        sessionStorage.removeItem('Mediport_checkout_address');
      }
    } catch {
      // ignore
    }
  }, []);

  // Pre-fill delivery address from user profile
  useEffect(() => {
    if (user) {
      const saved = user.addresses?.[0];
      const savedDistrict = saved?.district || saved?.city || 'Dhaka';
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDeliveryAddress(prev => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        phone: prev.phone || user.phone || '',
        ...(saved && {
          street: prev.street || saved.street || saved.address || '',
          division: prev.division && prev.division !== 'Dhaka'
            ? prev.division
            : getDivisionForDistrict(savedDistrict),
          district: prev.district !== 'Dhaka' ? prev.district : savedDistrict,
          thana: prev.thana || saved.thana || saved.area || '',
          postcode: prev.postcode || saved.postcode || saved.postalCode || '',
        }),
      }));
    }
  }, [user]);

  // Fire begin_checkout once, after the persisted cart has hydrated. The
  // previous mount-only effect ran while the cart was still empty, so checkout
  // starts were never recorded even when the page was reached with items.
  const beginCheckoutTrackedRef = useRef(false);
  useEffect(() => {
    if (beginCheckoutTrackedRef.current || cart.length === 0) return;
    beginCheckoutTrackedRef.current = true;
    GA4Tracker.trackBeginCheckout(cart, getCartTotal());
  }, [cart, getCartTotal]);

  const deliveryFee = useMemo(
    () => getDeliveryFee(deliveryAddress?.district || ''),
    [deliveryAddress?.district]
  );

  // Calculate B2B pricing for cart items
  const { b2bSavings, itemsWithB2BPricing } = useMemo(() => {
    const isB2BEligible = isEligibleForB2BPricing(user);
    if (!isB2BEligible) {
      return {
        b2bSavings: 0,
        itemsWithB2BPricing: cart.map(item => ({
          ...item,
          finalPrice: item.price,
          isB2BPrice: false,
        })),
      };
    }

    let totalSavings = 0;
    const pricedItems = cart.map((item) => {
      const b2bPricing = calculateCartItemPrice(item, user, item.category);
      totalSavings += b2bPricing.savings;
      
      return {
        ...item,
        finalPrice: b2bPricing.unitPrice,
        isB2BPrice: b2bPricing.isB2BPrice,
        b2bSavings: b2bPricing.savings,
      };
    });

    return {
      b2bSavings: totalSavings,
      itemsWithB2BPricing: pricedItems,
    };
  }, [cart, user]);

  const orderTotal = useMemo(() => {
    // Use B2B-adjusted prices for subtotal
    const sub = itemsWithB2BPricing.reduce((sum, item) => sum + item.finalPrice * item.quantity, 0);
    const discount = appliedCoupon?.discountAmount || 0;
    // Convert points to taka: 100 points = ৳10, so multiply by 0.1
    const pointsDiscount = (redeemedPoints || 0) * 0.1;
    return Math.round((sub - discount - pointsDiscount + deliveryFee) * 100) / 100;
  }, [itemsWithB2BPricing, appliedCoupon, redeemedPoints, deliveryFee]);

  // ── Guest cart recovery: persist a snapshot once the guest's email is known ──
  // Guests have no server-side cart, so without this the recovery sweep has
  // nothing to email. Signed-in carts are already tracked by the backend.
  useEffect(() => {
    if (authLoading || isAuthenticated()) return;

    const email = (deliveryAddress?.email || '').trim();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) return;

    // Debounce — the guest is still filling in the address form.
    const timer = setTimeout(() => {
      trackGuestCartForEmail(email, cart);
    }, 1500);

    return () => clearTimeout(timer);
  }, [authLoading, isAuthenticated, deliveryAddress?.email, cart]);

  const handlePlaceOrder = useCallback(async () => {
    // WAVE-GUEST: soft auth gate — signed-in users place directly; guests get
    // the auth gate with a "Continue as guest" option (guest checkout enabled).
    if (!isAuthenticated()) {
      // Save address so it survives the auth flow
      try {
        sessionStorage.setItem('Mediport_checkout_address', JSON.stringify(deliveryAddress));
      } catch {
        // ignore
      }
      setShowAuthGate(true);
      return;
    }

    // Validate cart items have valid product IDs
    const invalidItems = cart.filter(item => {
      const productId = item.id || item._id;
      return !productId || !productId.match(/^[0-9a-fA-F]{24}$/);
    });

    if (invalidItems.length > 0) {
      setError(`Invalid product${invalidItems.length > 1 ? 's' : ''} in cart. Please remove and add again: ${invalidItems.map(i => i.name).join(', ')}`);
      return;
    }

    // ── Front-end validation before hitting the API ──────────────────────────
    const BD_PHONE = /^(\+880|880|0)?1[3-9]\d{8}$/;
    const fieldErrors = [];
    if (!deliveryAddress.fullName?.trim() || deliveryAddress.fullName.trim().length < 2)
      fieldErrors.push('Full name must be at least 2 characters');
    if (!deliveryAddress.phone?.trim() || !BD_PHONE.test(deliveryAddress.phone.replace(/[\s\-+]/g, '')))
      fieldErrors.push('Please enter a valid Bangladesh phone number (01XXXXXXXXX)');
    if (!deliveryAddress.street?.trim() || deliveryAddress.street.trim().length < 5)
      fieldErrors.push('Please enter a full street address');
    if (!deliveryAddress.district?.trim())
      fieldErrors.push('District is required');
    if (!deliveryAddress.thana?.trim() || deliveryAddress.thana.trim().length < 2)
      fieldErrors.push('Please enter thana / upazila');
    if (!/^\d{4}$/.test(deliveryAddress.postcode || ''))
      fieldErrors.push('Postcode must be 4 digits');

    if (fieldErrors.length > 0) {
      setError(fieldErrors.map((msg, i) => ({ field: `field-${i}`, message: msg })));
      // Scroll to error
      document.querySelector('[role="alert"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // ─────────────────────────────────────────────────────────────────────────

    setLoading(true);
    setError(null);

    // Log cart data for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log('[Checkout] Placing order with cart:', {
        itemCount: cart.length,
        items: cart.map(item => ({
          id: item.id || item._id,
          name: item.name,
          quantity: item.quantity,
          price: item.price
        })),
        user: user?.id || user?._id,
        paymentMethod: selectedPayment
      });
    }

    try {
      const orderData = {
        items: itemsWithB2BPricing.map((item) => ({
          product: item.id || item._id,
          qty: item.quantity,
          quantity: item.quantity,
          price: item.finalPrice || item.price || 0, // Use B2B price if available
          isB2BPrice: item.isB2BPrice || false,
          b2bSavings: item.b2bSavings || 0,
          // F1 — required by pricingService.quoteProduct() for sized products;
          // omitting it made every sized SKU un-orderable ("Size selection required").
          selectedSize: item.selectedSize?.name
            ? { name: item.selectedSize.name }
            : null,
        })),
        deliveryType: selectedDelivery,
        deliveryMethod: selectedDelivery,
        paymentMethod: selectedPayment,
        deliveryAddress: {
          name: deliveryAddress.fullName,
          phone: deliveryAddress.phone,
          // WAVE-GUEST/CLAIM: guests receive confirmations at this address and
          // use it later to claim the order after creating an account.
          ...(deliveryAddress.email ? { email: deliveryAddress.email.trim() } : {}),
          street: deliveryAddress.street,
          thana: deliveryAddress.thana,
          district: deliveryAddress.district,
          postcode: deliveryAddress.postcode,
          instructions: deliveryAddress.instructions,
        },
        // B2B discount metadata
        b2bDiscount: b2bSavings || 0,
        isB2BOrder: isEligibleForB2BPricing(user),
        // ✅ Security Fix #4: Include idempotency key to prevent duplicate orders
        idempotencyKey,
        ...(appliedCoupon && { promoCode: appliedCoupon.code }),
        // FIX-002: Send loyalty points redemption to backend so points are
        // actually deducted and the discount is applied server-side
        ...(redeemedPoints > 0 && { loyaltyPointsToRedeem: redeemedPoints }),
      };

      const response = await api.createOrder(orderData);
      
      const orderObj = response.data?.order || response.order || response.data || {};
      
      // ✅ Handle duplicate order response
      if (response.data?.isDuplicate) {
        if (process.env.NODE_ENV === 'development') console.warn('[Checkout] Duplicate order detected, using existing order');
      }
      
      const orderNumber =
        orderObj.orderNumber || orderObj.orderId || `ORD-${orderObj._id}`;
      const mongoId = orderObj._id || orderObj.id;

      setCreatedOrderId(mongoId);
      setOrderId(orderNumber);

      // COD doesn't need payment modal - directly confirm order
      if (selectedPayment === 'cod') {
        GA4Tracker.trackPurchase({
          orderId: orderNumber,
          total: orderTotal,
          deliveryFee,
          items: cart.map((item) => ({
            product: item.id,
            name: item.name,
            price: item.price || 0,
            quantity: item.quantity,
          })),
          paymentMethod: 'cod',
        });
        setIsConfirmed(true);
        clearCart();
      } else if (['bkash', 'nagad', 'b2b_credit', 'bank_transfer'].includes(selectedPayment)) {
        // FIX-003: bank_transfer must open the payment modal so the user can
        // submit their transaction reference number — previously it fell into
        // the else branch and confirmed the order without any payment details.
        setShowPaymentModal(true);
      } else {
        GA4Tracker.trackPurchase({
          orderId: orderNumber,
          total: orderTotal,
          deliveryFee,
          items: cart.map((item) => ({
            product: item.id,
            name: item.name,
            price: item.price || 0,
            quantity: item.quantity,
          })),
          paymentMethod: selectedPayment,
        });
        setIsConfirmed(true);
        clearCart();
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('[Checkout] Order failed:', err.message, err.data || err);
        if (err.data?.errors) {
          console.error('[Checkout] Validation errors:', err.data.errors);
        }
      }
      
      // Provide more helpful error messages based on error type
      let errorMessage = 'Could not place order. Please try again.';
      
      if (err.status === 0 || err.message?.includes('Aborted') || err.message?.includes('timeout')) {
        errorMessage = 'Request timed out. The server may be waking up from sleep mode. Please wait 30 seconds and try again.';
      } else if (err.status === 503) {
        errorMessage = 'Server is temporarily unavailable. Please wait 30 seconds and try again.';
      } else if (err.status === 500 || err.message?.includes('500')) {
        errorMessage = 'Server error occurred. One or more products in your cart may no longer be available. Please refresh the page and try again.';
      } else if (err.status === 404) {
        errorMessage = 'One or more products in your cart are no longer available. Please remove them and try again.';
      } else if (err.status === 400) {
        errorMessage = err.data?.message || err.message || 'Invalid order data. Please check all fields.';
      } else if (err.message?.includes('network') || err.message?.includes('fetch') || err.message?.includes('Failed to fetch')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(err.data?.errors?.length ? err.data.errors : errorMessage);
    } finally {
      setLoading(false);
    }
  }, [
    cart,
    clearCart,
    orderTotal,
    deliveryFee,
    isAuthenticated,
    selectedDelivery,
    selectedPayment,
    deliveryAddress,
    appliedCoupon,
    b2bSavings,
    idempotencyKey,
    itemsWithB2BPricing,
    user,
    redeemedPoints, // FIX-002: required so handlePlaceOrder sees latest redeemed points
  ]);

  const handlePaymentSuccess = useCallback(() => {
    GA4Tracker.trackPurchase({
      orderId,
      total: orderTotal,
      deliveryFee,
      items: cart.map((item) => ({
        product: item.id,
        name: item.name,
        price: item.price || 0,
        quantity: item.quantity,
      })),
      paymentMethod: selectedPayment,
    });
    setIsConfirmed(true);
    clearCart();
    setShowPaymentModal(false);
  }, [cart, clearCart, orderId, orderTotal, deliveryFee, selectedPayment]);

  // Show auth gate overlay when user tries to place order without being logged in
  // WAVE-GUEST: the gate offers login/register plus "Continue as guest"
  if (showAuthGate && !isAuthenticated()) {
    return (
      <CheckoutAuthGate
        onSuccess={() => setShowAuthGate(false)}
        onBack={() => setShowAuthGate(false)}
        onGuest={() => setShowAuthGate(false)}
      />
    );
  }

  if (cart.length === 0 && !isConfirmed) {
    return (
      <div className="min-h-[60vh] bg-[var(--color-background-tertiary)] flex items-center justify-center px-4 py-12">
        <div className="text-center max-w-sm bg-white rounded-2xl border border-[var(--color-border-primary)] p-6">
          <div className="text-4xl mb-3">🛒</div>
          <h2 className="text-lg font-semibold text-brand-navy mb-2">{t('cart.empty')}</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-5">{t('cart.emptyDesc')}</p>
          <Link
            href="/products"
            className="inline-block w-full py-2.5 rounded-xl bg-brand-teal text-white text-sm font-semibold hover:bg-[var(--color-brand-teal-hover)]"
          >
            {t('product.browseProducts')}
          </Link>
        </div>
      </div>
    );
  }

  const cartItems = cart.map((item) => {
    const img = item.images?.[0];
    const imageUrl = typeof img === 'string' ? img : img?.url;
    return {
      id: item.id,
      name: item.name,
      brand: item.brand,
      quantity: item.quantity,
      price: item.price || 0,
      images: item.images,
      imageUrl: imageUrl?.startsWith('http') ? imageUrl : null,
      categoryId: item.categoryId,
    };
  });

  // WAVE-GUEST: checkout is browsable without an account — the auth gate
  // (with a guest option) appears only when placing the order. Signed-in
  // users still get saved addresses, coupons and loyalty points.
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background-tertiary)] pb-40 lg:pb-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-brand-teal mb-2"
            >
              <FaArrowLeft size={11} />
              {t('checkout.backToCart')}
            </Link>
            <h1 className="text-xl md:text-2xl font-semibold text-text-primary m-0">
              {t('checkout.title')}
            </h1>
          </div>
        </div>

        {!isConfirmed ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 lg:gap-5 items-start">
            <div className="space-y-4 min-w-0">
              <CheckoutSteps currentStep={currentStep} itemCount={cart.length} />

              {error && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-[var(--color-status-danger-tint)] border border-danger/30 text-danger-ink text-sm space-y-1"
                >
                  {Array.isArray(error) ? (
                    error.map((e) => (
                      <div key={e.field}>
                        <span className="font-semibold">{e.field}:</span> {e.message}
                      </div>
                    ))
                  ) : (
                    <div>{error}</div>
                  )}
                </div>
              )}

              <DeliveryAddress
                value={deliveryAddress}
                onChange={setDeliveryAddress}
                savedAddress={user?.addresses?.[0]}
              />

              <DeliveryOptions district={deliveryAddress?.district || ''} />

              <PaymentMethods
                selected={selectedPayment}
                onSelect={(method) => {
                  setSelectedPayment(method);
                  GA4Tracker.trackPaymentMethodSelected(method, {
                    value: orderTotal,
                    items: cart,
                    shippingTier: selectedDelivery,
                  });
                  setCurrentStep(3);
                }}
                orderTotal={orderTotal}
              />

              <div className="hidden lg:flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => (onBackToCart ? onBackToCart() : router.push('/cart'))}
                  className="px-4 py-2 rounded-xl border border-[var(--color-border-primary)] bg-white text-sm font-semibold text-brand-navy hover:bg-[var(--color-background-secondary)]"
                >
                  {t('checkout.backToCart')}
                </button>
              </div>
            </div>

            <aside>
              <OrderSummary
                items={cartItems}
                deliveryMethod={selectedDelivery}
                district={deliveryAddress?.district || ''}
                appliedCoupon={appliedCoupon}
                onCouponApply={setAppliedCoupon}
                userId={user?.id || user?._id}
                total={orderTotal}
                onPlaceOrder={handlePlaceOrder}
                loading={loading}
                showPlaceOrder
                loyaltyPoints={user?.loyaltyPoints || 0}
                redeemedPoints={redeemedPoints}
                onRedeemPoints={isAuthenticated() ? setRedeemedPoints : undefined}
              />
            </aside>
          </div>
        ) : (
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-[var(--color-border-primary)] p-5 sm:p-6">
            <OrderConfirmation
              orderId={orderId || 'ORD-XXXX'}
              mongoId={createdOrderId}
              estimatedDelivery={getDeliveryEta(deliveryAddress?.district || '')}
              paymentMethod={selectedPayment}
              guestEmail={deliveryAddress?.email || ''}
            />
          </div>
        )}
      </div>

      {!isConfirmed && (
        <div
          className="lg:hidden fixed bottom-0 left-0 right-0 z-sticky bg-white border-t border-[var(--color-border-primary)] px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-xs text-[var(--color-text-secondary)]">{t('checkout.total')}</span>
            <span className="text-lg font-semibold text-brand-navy">৳{orderTotal.toLocaleString()}</span>
          </div>
          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <ButtonLoader />
                {t('checkout.processing')}
              </>
            ) : (
              `${t('checkout.placeOrder')} · ৳${orderTotal.toLocaleString()}`
            )}
          </button>
        </div>
      )}

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        amount={orderTotal}
        orderId={createdOrderId}
        selectedMethod={selectedPayment}
        onSuccess={handlePaymentSuccess}
        onError={(err) => setError(err?.message || 'Payment failed')}
      />
    </div>
  );
}
