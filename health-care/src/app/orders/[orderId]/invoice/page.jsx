'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import InvoicePage from '@/components/invoice/InvoicePage';
import { fetchInvoiceWithRetry } from '@/utils/invoiceApi';
import '@/components/invoice/invoice-print.css';

/**
 * Invoice Page - Client-side rendered
 * Dynamic route: /orders/[orderId]/invoice
 */
export default function Invoice() {
  const params = useParams();
  const router = useRouter();
  const { orderId } = params;

  const [order, setOrder] = useState(null);
  const [user, setUser] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrder() {
      try {
        const token = localStorage.getItem('Mediport_token');
        if (!token) {
          router.push('/login');
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
        const headers = {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        };

        // The dedicated invoice endpoint is the ONLY source for this page: it
        // merges any admin-edited revision with the order defaults. Never fall
        // back to the raw order endpoint — that would print stale prices and
        // delivery charges after an edit. Transient backend failures are retried.
        const freshHeaders = { ...headers, 'Cache-Control': 'no-cache', Pragma: 'no-cache' };
        const response = await fetchInvoiceWithRetry(apiUrl, orderId, freshHeaders);
        const data = await response.json();

        const orderData = data.order || data.data?.order || (data._id ? data : null);
        if (!orderData) {
          throw new Error('Invoice data could not be read from the server response.');
        }

        // Ensure legacy field mapping
        if (!orderData.orderNumber && orderData.orderId) {
          orderData.orderNumber = orderData.orderId;
        }
        if (!orderData.totalAmount && orderData.total) {
          orderData.totalAmount = orderData.total;
        }
        if (!orderData.deliveryAddress && orderData.shippingAddress) {
          orderData.deliveryAddress = orderData.shippingAddress;
        }

        // Resolve the user payload (populated object vs raw id)
        let userData = orderData.user && typeof orderData.user === 'object' ? orderData.user : null;

        // Enrich with the full profile whenever critical billing/B2B fields are
        // missing (the generic /orders/:id endpoint only returns a few fields).
        const needsProfile =
          !userData ||
          !userData.addresses ||
          !userData.accountType ||
          userData.b2bAccount === undefined ||
          !userData.paymentTerms;
        if (needsProfile) {
          try {
            const userResponse = await fetch(`${apiUrl}/auth/me`, { headers });
            if (userResponse.ok) {
              const userJson = await userResponse.json();
              const meUser = userJson.user || userJson;
              if (meUser && (meUser._id || meUser.id)) {
                userData = { ...(userData || {}), ...meUser };
              }
            }
          } catch {
            // Best-effort — the invoice still renders with whatever is available
          }
        }

        // Last resort: use the logged-in profile as billing info
        if (!userData) {
          try {
            const userResponse = await fetch(`${apiUrl}/auth/me`, { headers });
            if (userResponse.ok) {
              const userJson = await userResponse.json();
              userData = userJson.user || userJson;
            }
          } catch {
            // ignore
          }
        }

        if (cancelled) return;
        setOrder(orderData);
        setUser(userData || {});
        setInvoice(data.invoice || null);
        setCanEdit(Boolean(data.canEdit));
      } catch (err) {
        if (cancelled) return;
        setError(err.message || 'The invoice could not be loaded. Please retry.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    // Deferred to a task so the effect body itself never triggers a state
    // update (React Compiler lint: set-state-in-effect).
    let timer;
    if (orderId) {
      timer = setTimeout(() => {
        if (cancelled) return;
        setOrder(null);
        setInvoice(null);
        setCanEdit(false);
        setError(null);
        setLoading(true);
        fetchOrder();
      }, 0);
    }

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderId, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-brand-teal border-t-transparent mx-auto"></div>
          <p className="text-gray-600">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="max-w-md rounded-lg bg-white p-8 text-center shadow-lg">
          <div className="mb-4 text-6xl">📄</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Invoice could not be loaded</h1>
          <p className="mb-6 text-gray-600">
            {error || 'The invoice could not be loaded. Please retry.'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg bg-brand-teal px-6 py-3 font-semibold text-white transition-colors hover:bg-[var(--color-brand-teal-hover)]"
            >
              Retry
            </button>
            <button
              onClick={() => router.push('/orders')}
              className="rounded-lg bg-brand-navy px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-navy-deep"
            >
              Go to Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="invoice-page-wrapper">
      <InvoicePage order={order} user={user} invoice={invoice} canEdit={canEdit} />
    </div>
  );
}
