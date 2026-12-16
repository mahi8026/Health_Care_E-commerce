'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AccountPageShell from '@/components/account/AccountPageShell';
import { API, CONTACT } from '@/constants/api';
import { getUtmParams } from '@/utils/attribution';
import GA4Tracker from '@/services/GA4Tracker';
import MetaPixelTracker from '@/services/MetaPixelTracker';
import { trackMarketingEvent } from '@/utils/marketingBeacon';
import { trackRfqStart, trackRfqComplete, deriveRfqEntryPoint } from '@/services/funnelTracking';
import { FaPlus, FaTrashAlt, FaFileInvoiceDollar, FaSearch, FaArrowLeft } from 'react-icons/fa';

const fmtMoney = (n) => `৳${(Number(n) || 0).toLocaleString('en-BD')}`;

const DIVISIONS = [
  'Barishal', 'Chattogram', 'Dhaka', 'Khulna', 'Mymensingh', 'Rajshahi', 'Rangpur', 'Sylhet',
];

const ORGANIZATION_TYPES = [
  { value: 'hospital', label: 'Hospital' },
  { value: 'clinic', label: 'Clinic' },
  { value: 'diagnostic_centre', label: 'Diagnostic Centre' },
  { value: 'laboratory', label: 'Laboratory' },
  { value: 'pharmacy', label: 'Pharmacy' },
  { value: 'institution', label: 'Institution / Research Institute' },
  { value: 'healthcare_professional', label: 'Healthcare Professional' },
  { value: 'other', label: 'Other' },
];

const PHONE_PATTERN = /^[0-9+\-().\s]{6,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function QuoteRequestPage({ guestMode = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [lines, setLines] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState(30);
  const [notes, setNotes] = useState('');
  const [guestContact, setGuestContact] = useState({
    name: '',
    organization: '',
    organizationType: '',
    phone: '',
    email: '',
    district: '',
    division: '',
  });
  const [guestReference, setGuestReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(false);

  const prefillProduct = searchParams.get('product');
  const prefillQty = parseInt(searchParams.get('qty') || '1', 10);

  // Prefill the product line from a product-detail "Request a Quote" link.
  // Fetch the exact product by id/slug so links work for the whole catalogue,
  // not only the first page of listings.
  useEffect(() => {
    if (!prefillProduct) return undefined;
    let cancelled = false;
    fetch(`${API}/products/${encodeURIComponent(prefillProduct)}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (cancelled) return;
        const payload = data?.data ?? data?.product ?? null;
        const match = Array.isArray(payload)
          ? (payload.find(p => String(p?._id || p?.id) === String(prefillProduct)) || payload[0])
          : payload;
        if (!match || !match._id) return;
        setLines(prev => {
          if (prev.some(l => l.product === String(match._id))) return prev;
          return [...prev, {
            product: String(match._id),
            name: match.name,
            sku: match.sku || '',
            brand: typeof match.brand === 'object' ? match.brand?.name : match.brand || '',
            qty: Math.max(1, prefillQty || 1),
            estPrice: Number(match.price) || 0,
          }];
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [prefillProduct, prefillQty]);

  // Phase 4.1 — RFQ funnel: fires once when the quotation form is opened.
  // Non-sensitive params only (entry point + page location + UTM).
  useEffect(() => {
    trackRfqStart({ entryPoint: deriveRfqEntryPoint() });
  }, []);

  // Server-side catalogue search (debounced) so all active products are findable.
  useEffect(() => {
    const term = search.trim();
    if (!term) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoadingProducts(true);
      fetch(`${API}/products?search=${encodeURIComponent(term)}&limit=10&page=1`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (cancelled) return;
          const list = data?.data || data?.products || [];
          setSearchResults(Array.isArray(list) ? list.slice(0, 10) : []);
        })
        .catch(() => { if (!cancelled) setSearchResults([]); })
        .finally(() => { if (!cancelled) setLoadingProducts(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search]);

  const addLine = (product) => {
    setLines(prev => {
      const existing = prev.find(l => l.product === String(product._id));
      if (existing) {
        return prev.map(l => l.product === existing.product ? { ...l, qty: l.qty + 1 } : l);
      }
      return [...prev, {
        product: String(product._id),
        name: product.name,
        sku: product.sku || '',
        brand: typeof product.brand === 'object' ? product.brand?.name : product.brand || '',
        qty: 1,
        estPrice: Number(product.price) || 0,
      }];
    });
    setSearch('');
    setSearchResults([]);
    setLoadingProducts(false);
  };

  const updateLine = (idx, patch) => {
    setLines(prev => prev.map((l, i) => i === idx ? { ...l, ...patch } : l));
  };

  const removeLine = (idx) => {
    setLines(prev => prev.filter((_, i) => i !== idx));
  };

  const totals = useMemo(() => {
    const pricedLines = lines.filter(l => Number(l.estPrice) > 0);
    const estimatedSubtotal = pricedLines.reduce((sum, l) => sum + (Number(l.estPrice) * l.qty), 0);
    return {
      estimatedSubtotal,
      hasPricedLines: pricedLines.length > 0,
      hasQuoteOnlyLines: pricedLines.length < lines.length,
    };
  }, [lines]);

  const flash = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(''), 4000);
  };

  const validateGuestContact = () => {
    const errors = [];
    if (guestContact.name.trim().length < 2) errors.push('Please enter your full name.');
    if (guestContact.organization.trim().length < 2) errors.push('Please enter your organization or institution name.');
    if (!guestContact.organizationType) errors.push('Please select your organization type.');
    if (!PHONE_PATTERN.test(guestContact.phone.trim())) errors.push('Please enter a valid phone number.');
    if (guestContact.email.trim() && !EMAIL_PATTERN.test(guestContact.email.trim())) errors.push('Please enter a valid email address.');
    if (guestContact.district.trim().length < 2) errors.push('Please enter your district.');
    if (!guestContact.division) errors.push('Please select your division.');
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!lines.length && !notes.trim()) {
      flash('Add at least one product, or describe what you need in the notes below', 'error');
      return;
    }
    if (guestMode) {
      const contactErrors = validateGuestContact();
      if (contactErrors.length) {
        flash(contactErrors[0], 'error');
        return;
      }
    }
    setSubmitting(true);
    setMessage('');
    try {
      const token = localStorage.getItem('Mediport_token');
      const utm = getUtmParams(); // existing Phase 4.1 helper — 4 allowlisted keys, no PII
      const attribution = {
        utm_source: utm.utm_source || undefined,
        utm_medium: utm.utm_medium || undefined,
        utm_campaign: utm.utm_campaign || undefined,
        utm_content: utm.utm_content || undefined,
        landing_page: typeof window !== 'undefined' ? window.location.pathname : undefined,
      };
      const endpoint = guestMode ? `${API}/rfq` : `${API}/quotes`;
      const payload = guestMode
        ? {
            contact_name: guestContact.name.trim(),
            organization: guestContact.organization.trim(),
            organization_type: guestContact.organizationType,
            phone: guestContact.phone.trim(),
            email: guestContact.email.trim() || undefined,
            district: guestContact.district.trim(),
            division: guestContact.division,
            items: lines.map(l => ({ product: l.product, qty: l.qty })),
            paymentTerms,
            notes: notes.trim() || undefined,
            attribution,
          }
        : {
            items: lines.map(l => ({ product: l.product, qty: l.qty })),
            paymentTerms,
            notes: notes.trim() || undefined,
            // Phase 4.2-D — approved attribution payload only: the four
            // allowlisted UTM keys via the existing Phase 4.1 helper (sanitised,
            // ≤64 chars, session first-touch) + landing_page. Campaign tags only
            // — no PII (name/email/phone/address/token) is ever sent, and
            // utm_term / gclid are not part of the contract so they are absent.
            attribution,
          };
      const headers = { 'Content-Type': 'application/json' };
      if (!guestMode && token) headers.Authorization = `Bearer ${token}`;

      const r = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message || 'Failed to submit quotation request');

      const reference = guestMode
        ? (data.data?.reference || data.data?.lead_id || '')
        : (data.data?.quoteNumber || '');

      // RFQ is the primary B2B conversion and was previously untracked (audit P-02).
      // Fires only here - after the server confirmed the quote/lead was created - so it
      // never fires on load, button click, validation error, API error or cancel.
      // Mirrors the WhatsAppOrderButton convention (GA4 + Meta Pixel + first-party
      // beacon). Non-sensitive parameters only: no name, email, phone or address.
      try {
        const quoteParams = {
          quote_number: reference || undefined,
          item_count: lines.length,
          payment_terms: paymentTerms,
          source: 'quote_request_form',
          currency: 'BDT',
        };
        GA4Tracker.trackEvent('quote_request_submitted', quoteParams);
        MetaPixelTracker.trackCustomEvent('QuoteRequestSubmitted', {
          content_ids: lines.map((l) => l.product),
          content_type: 'product',
          currency: 'BDT',
        });
        trackMarketingEvent('quote_request_submitted', quoteParams);

        // Phase 4.1 — canonical rfq_complete funnel event, fired from the
        // same post-confirmation point as the legacy event above so the two
        // always agree. Product ids + counts only — no PII.
        trackRfqComplete({
          items: lines.map((l) => l.product),
          itemCount: lines.length,
          // Phase 4.1+ — distinguish catalogue-line RFQs from free-text
          // requirement RFQs so both conversion paths are measurable.
          hasItems: lines.length > 0,
          segment: 'b2b',
          quoteNumber: reference || undefined,
        });
      } catch (err) {
        // Analytics must never block a successful RFQ submission.
        if (process.env.NODE_ENV !== 'production') console.error('RFQ analytics error:', err);
      }

      if (guestMode) {
        setGuestReference(reference);
        return;
      }

      flash(`Quotation ${reference} submitted! Our team will review your requirement and contact you.`);
      router.push('/account/quotes');
    } catch (err) {
      flash(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AccountPageShell
      title="Request a Quotation"
      description={guestMode
        ? 'Share your requirement and contact details. No account is needed; our team will review the request and follow up with a written quotation.'
        : 'Build your bulk requirement and submit it to our team for review and a written quotation.'}
      backHref={guestMode ? '/' : '/account/quotes'}
      backLabel={guestMode ? 'Back to Home' : 'Back to My Quotations'}
      requireAuth={!guestMode}
    >
      {guestReference ? (
        <div className="bg-white rounded-xl border border-[var(--color-border-primary)] p-6 text-center">
          <div className="w-14 h-14 bg-[var(--color-status-success-tint)] rounded-full flex items-center justify-center mx-auto mb-3">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-teal)" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-brand-navy mb-2">Request received</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-2">
            Your reference is <span className="font-semibold text-brand-navy">{guestReference}</span>.
          </p>
          <p className="text-sm text-[var(--color-text-secondary)] mb-5">
            Our team will review your requirement and contact you using the details you provided.
            This is not a confirmed order or quotation.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(`Hello MediportBD, I submitted RFQ ${guestReference}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-lg bg-brand-teal text-white text-sm font-semibold hover:bg-[var(--color-brand-teal-hover)] transition-colors"
            >
              Chat on WhatsApp
            </a>
            <Link
              href="/products"
              className="px-5 py-2.5 rounded-lg border border-[var(--color-border-primary)] text-sm font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-background-tertiary)] transition-colors"
            >
              Browse Products
            </Link>
          </div>
        </div>
      ) : (
        <>
      {message && (
        <div className={`mb-4 px-4 py-3 rounded-lg text-sm font-medium ${
          message.type === 'success'
            ? 'bg-[var(--color-status-success-tint)] text-[var(--color-status-success)]'
            : 'bg-[var(--color-status-danger-tint)] text-[var(--color-status-danger)]'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Product search */}
        <div className="bg-white rounded-xl border border-[var(--color-border-primary)] p-4 sm:p-5 mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-navy mb-3">
            <FaSearch className="text-brand-teal" />
            Add Products
          </div>
          <div className="relative">
            <input
              value={search}
              onChange={e => {
                const value = e.target.value;
                setSearch(value);
                setSearchResults([]);
                setLoadingProducts(value.trim().length > 0);
              }}
              placeholder="Search by product name or SKU…"
              className="w-full px-4 py-3 pl-10 border-[0.5px] border-[var(--color-border-secondary)] rounded-xl text-sm bg-white focus:outline-none focus:border-brand-teal"
            />
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-tertiary)]" />
          </div>

          {searchResults.length > 0 && (
            <div className="mt-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-xl overflow-hidden max-h-64 overflow-y-auto">
              {searchResults.map(p => (
                <button
                  type="button"
                  key={p._id}
                  onClick={() => addLine(p)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--color-background-tertiary)] border-b-[0.5px] border-[var(--color-border-tertiary)] last:border-0 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--color-text-primary)] truncate">{p.name}</div>
                    <div className="text-xs text-[var(--color-text-tertiary)]">{p.sku || ''}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs font-semibold text-brand-navy">
                      {Number(p.price) > 0 ? fmtMoney(p.price) : 'Price on request'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-brand-teal font-semibold">
                      <FaPlus /> Add
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
          {search && !loadingProducts && searchResults.length === 0 && (
            <div className="mt-2 text-xs text-[var(--color-text-tertiary)]">No products match “{search}”</div>
          )}
        </div>

        {/* Selected items */}
        <div className="bg-white rounded-xl border border-[var(--color-border-primary)] p-4 sm:p-5 mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-navy mb-3">
            <FaFileInvoiceDollar className="text-brand-teal" />
            Items Requested ({lines.length})
          </div>

          {lines.length === 0 ? (
            <div className="py-6 text-center text-sm text-[var(--color-text-secondary)]">
              No items yet. Search and add products above — or simply describe what you need in the notes below and our team will match the right products for you.
            </div>
          ) : (
            <div className="space-y-3">
              {lines.map((line, idx) => (
                <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 bg-[var(--color-background-secondary)] rounded-lg">
                  <div className="flex-1 min-w-[160px]">
                    <div className="text-sm font-medium text-[var(--color-text-primary)]">{line.name}</div>
                    <div className="text-xs text-[var(--color-text-tertiary)]">{line.sku || ''}{line.brand ? ` · ${line.brand}` : ''}</div>
                    <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      {Number(line.estPrice) > 0 ? `Est. ${fmtMoney(line.estPrice)} / unit` : 'Price on request'}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                    Qty
                    <input
                      type="number"
                      min="1"
                      value={line.qty}
                      onChange={e => updateLine(idx, { qty: Math.max(1, parseInt(e.target.value) || 1) })}
                      className="w-20 px-2 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                    />
                  </label>
                  <div className="text-sm font-semibold text-brand-navy w-24 text-right">
                    {Number(line.estPrice) > 0 ? fmtMoney(line.estPrice * line.qty) : 'On request'}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    aria-label={`Remove ${line.name}`}
                    className="p-2 text-[var(--color-status-danger)] hover:bg-[var(--color-status-danger-tint)] rounded-lg"
                  >
                    <FaTrashAlt />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Guest contact details */}
        {guestMode && (
          <div className="bg-white rounded-xl border border-[var(--color-border-primary)] p-4 sm:p-5 mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-navy mb-1">
              Your contact details
            </div>
            <p className="text-xs text-[var(--color-text-tertiary)] mb-4">
              No account needed. We use these details only to respond to this request.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rfq-name" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Full name *</label>
                <input
                  id="rfq-name"
                  type="text"
                  value={guestContact.name}
                  onChange={e => setGuestContact(c => ({ ...c, name: e.target.value }))}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                />
              </div>
              <div>
                <label htmlFor="rfq-organization" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Organization / institution *</label>
                <input
                  id="rfq-organization"
                  type="text"
                  value={guestContact.organization}
                  onChange={e => setGuestContact(c => ({ ...c, organization: e.target.value }))}
                  placeholder="Hospital, clinic, laboratory or pharmacy name"
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                />
              </div>
              <div>
                <label htmlFor="rfq-org-type" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Organization type *</label>
                <select
                  id="rfq-org-type"
                  value={guestContact.organizationType}
                  onChange={e => setGuestContact(c => ({ ...c, organizationType: e.target.value }))}
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                >
                  <option value="">Select type</option>
                  {ORGANIZATION_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rfq-phone" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Phone *</label>
                <input
                  id="rfq-phone"
                  type="tel"
                  value={guestContact.phone}
                  onChange={e => setGuestContact(c => ({ ...c, phone: e.target.value }))}
                  placeholder="01XXXXXXXXX or +880..."
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                />
              </div>
              <div>
                <label htmlFor="rfq-email" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Email (optional)</label>
                <input
                  id="rfq-email"
                  type="email"
                  value={guestContact.email}
                  onChange={e => setGuestContact(c => ({ ...c, email: e.target.value }))}
                  placeholder="name@organization.com"
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                />
              </div>
              <div>
                <label htmlFor="rfq-district" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">District *</label>
                <input
                  id="rfq-district"
                  type="text"
                  value={guestContact.district}
                  onChange={e => setGuestContact(c => ({ ...c, district: e.target.value }))}
                  placeholder="e.g. Dhaka"
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                />
              </div>
              <div>
                <label htmlFor="rfq-division" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Division *</label>
                <select
                  id="rfq-division"
                  value={guestContact.division}
                  onChange={e => setGuestContact(c => ({ ...c, division: e.target.value }))}
                  className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
                >
                  <option value="">Select division</option>
                  {DIVISIONS.map(division => (
                    <option key={division} value={division}>{division}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Options */}
        <div className="bg-white rounded-xl border border-[var(--color-border-primary)] p-4 sm:p-5 mb-4 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-brand-navy mb-2">Payment Terms</label>
            <div className="flex gap-2 flex-wrap">
              {[30, 60, 90].map(t => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setPaymentTerms(t)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                    paymentTerms === t
                      ? 'bg-brand-navy text-white border-brand-navy'
                      : 'bg-white text-[var(--color-text-secondary)] border-[var(--color-border-primary)] hover:border-brand-teal/40'
                  }`}
                >
                  Net {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-navy mb-2">Notes for our team</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Delivery location, preferred brands, installation needs, or any special requirements…"
              className="w-full px-3 py-2 border-[0.5px] border-[var(--color-border-secondary)] rounded-lg text-sm bg-white focus:outline-none focus:border-brand-teal"
            />
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl border border-[var(--color-border-primary)] p-4 sm:p-5 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-text-secondary)]">Estimated subtotal</span>
            <span className="font-semibold text-brand-navy">
              {!lines.length
                ? fmtMoney(0)
                : !totals.hasPricedLines
                  ? 'Price on request'
                  : `${fmtMoney(totals.estimatedSubtotal)}${totals.hasQuoteOnlyLines ? ' + quote-only items' : ''}`}
            </span>
          </div>
          <p className="text-xs text-[var(--color-text-tertiary)] mt-2">
            Final pricing, discounts and payment terms will be confirmed in your quotation.
            {totals.hasPricedLines ? ' Estimates use current list prices for priced items only.' : ''}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href={guestMode ? '/' : '/account/quotes'}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 border border-[var(--color-border-primary)] rounded-xl text-sm font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-background-tertiary)]"
          >
            <FaArrowLeft /> Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || (!lines.length && !notes.trim())}
            className="flex-1 min-h-[48px] px-4 py-3 bg-brand-navy hover:bg-[var(--color-brand-navy-hover)] text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : guestMode ? 'Submit Request' : 'Submit Quotation Request'}
          </button>
        </div>
      </form>
        </>
      )}
    </AccountPageShell>
  );
}