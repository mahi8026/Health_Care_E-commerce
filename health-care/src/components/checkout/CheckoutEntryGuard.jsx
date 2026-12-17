"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { isGuestCartEnabled } from '@/utils/guestCart';
import { buildLoginRedirect } from '@/utils/safeRedirect';
import Spinner from '@/components/ui/Spinner';

/**
 * P3 checkout entry guard.
 *
 * Guest add-to-cart does NOT authorise guest checkout. When the guest-cart
 * feature flag is enabled, an unauthenticated visitor who reaches /checkout is
 * sent to the existing login/register flow with a validated return path. The
 * cart stays on the device and is merged after authentication.
 *
 * With the flag off (production default), this component is a pass-through and
 * existing behaviour is unchanged.
 */
export default function CheckoutEntryGuard({ children }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { cart, cartReady } = useCart();
  const guestCartEnabled = isGuestCartEnabled();

  useEffect(() => {
    if (!guestCartEnabled || loading || !cartReady || user) return;
    if (!cart || cart.length === 0) {
      router.replace('/cart');
      return;
    }
    router.replace(buildLoginRedirect('/checkout', 'checkout'));
  }, [guestCartEnabled, loading, cartReady, user, cart, router]);

  if (!guestCartEnabled) return children;

  if (loading || !cartReady || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return children;
}
