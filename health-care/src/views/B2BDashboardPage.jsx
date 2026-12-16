"use client";

import { showToast } from '@/components/ui/Toast';
import { FaMoneyBillWave, FaCreditCard, FaTruck, FaTools, FaFileInvoiceDollar } from 'react-icons/fa';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { API } from '@/constants/api';
import Spinner from '@/components/ui/Spinner';

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color = 'var(--color-brand-teal)' }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-[var(--color-border-primary)] flex items-start gap-4">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-2xl"
        style={{ background: color + '18' }}>
        {icon}
      </div>
      <div>
        <div className="text-xs text-[var(--color-text-secondary)] mb-0.5">{label}</div>
        <div className="text-xl font-semibold text-brand-navy">{value}</div>
        {sub && <div className="text-xs text-[var(--color-text-tertiary)] mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    delivered:   { bg: 'var(--color-status-success-tint)', text: 'var(--color-status-success)', label: 'Delivered' },
    shipped:     { bg: 'var(--color-status-info-tint)', text: 'var(--color-status-info)', label: 'Shipped' },
    processing:  { bg: 'var(--color-status-warning-tint)', text: 'var(--color-status-warning)', label: 'Processing' },
    pending:     { bg: 'var(--color-status-warning-tint)', text: 'var(--color-status-warning)', label: 'Pending' },
    sent:        { bg: 'var(--color-status-info-tint)', text: 'var(--color-status-info)', label: 'Sent' },
    cancelled:   { bg: 'var(--color-status-danger-tint)', text: 'var(--color-status-danger)', label: 'Cancelled' },
    approved:    { bg: 'var(--color-status-success-tint)', text: 'var(--color-status-success)', label: 'Approved' },
    converted:   { bg: '#EDE9FE', text: '#5B21B6', label: 'Converted' },
    rejected:    { bg: 'var(--color-status-danger-tint)', text: 'var(--color-status-danger)', label: 'Rejected' },
    expired:     { bg: 'var(--color-background-tertiary)', text: 'var(--color-text-secondary)', label: 'Expired' },
    'in transit':{ bg: 'var(--color-status-info-tint)', text: 'var(--color-status-info)', label: 'In Transit' },
  };
  const s = map[status?.toLowerCase()] || { bg: 'var(--color-background-tertiary)', text: 'var(--color-text-primary)', label: status || '—' };
  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ background: s.bg, color: s.text }}>
      {s.label}
    </span>
  );
}

// ── Marketing landing page (unauthenticated) ──────────────────────────────────

function B2BLanding() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [whatsappLink, setWhatsappLink] = useState('');
  const [error, setError] = useState('');

  // Real data from API
  const [settings, setSettings] = useState(null);
  const [siteStats, setSiteStats] = useState(null);

  useEffect(() => {
    const safe = async (url) => {
      try {
        const r = await fetch(url);
        return r.ok ? r.json() : null;
      } catch { return null; }
    };

    Promise.all([
      safe(`${API}/settings`),
      safe(`${API}/stats`),
    ]).then(([settingsData, statsData]) => {
      if (settingsData?.data) setSettings(settingsData.data);
      if (statsData?.data) setSiteStats(statsData.data);
    });
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim() || !form.message.trim()) {
      setError('Please add your name, organization and what you need.');
      return;
    }
    setError('');
    const phone = (settings?.contactPhone || '+8801646886795').replace(/\D/g, '');
    const message = [
      'Hello MediportBD, I have a B2B supply enquiry.',
      `Name: ${form.name.trim()}`,
      `Organization: ${form.company.trim()}`,
      form.phone.trim() ? `Phone: ${form.phone.trim()}` : '',
      form.email.trim() ? `Email: ${form.email.trim()}` : '',
      `Requirement: ${form.message.trim()}`,
    ].filter(Boolean).join('\n');
    setWhatsappLink(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);
    setSubmitted(true);
  };

  // The configured threshold applies to the Dhaka metro offer only. It is not
  // presented as a nationwide free-delivery promise.
  const deliveryThreshold = settings?.freeDeliveryThreshold
    ? `৳${Number(settings.freeDeliveryThreshold).toLocaleString()}`
    : '৳50,000';
  const contactPhone = settings?.contactPhone ?? '+880 1646-886795';
  const contactEmail = settings?.contactEmail ?? 'info@mediportbd.com';
  const totalProducts = siteStats?.totalProducts
    ? `${siteStats.totalProducts.toLocaleString()}+`
    : '600+'; // verified floor (catalogue holds 621) — never render an invented count

  const benefits = [
    { icon: <FaMoneyBillWave className="text-2xl" />, title: 'Selected reagent offers', desc: 'Eligible selected reagent products may have 8–22% discounts. Check the product listing or ask us to confirm current eligibility.' },
    { icon: <FaCreditCard className="text-2xl" />, title: 'Account terms by approval', desc: 'Payment terms, if approved, are confirmed for the account and order in writing.' },
    { icon: <FaTruck className="text-2xl" />, title: 'Delivery options', desc: `Delivery availability and charges depend on the order and destination. The configured free-delivery threshold applies within Dhaka metro only (currently ${deliveryThreshold}); confirm eligibility in your quotation.` },
    { icon: <FaTools className="text-2xl" />, title: 'Product-specific checks', desc: 'Share the exact product, model, size or analyzer details. We will confirm what information is available for that item before you order.' },
    { icon: <FaFileInvoiceDollar className="text-2xl" />, title: 'Written quotations', desc: 'Request an itemized quotation for eligible products, quantities and delivery details.' },
  ];

  return (
    <div className="bg-white">
      {/* Hero */}
      <div className="bg-brand-navy text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-brand-teal/20 text-success-light text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
                <span className="w-2 h-2 bg-success-light rounded-full animate-pulse"/>
                B2B Portal — Bangladesh&apos;s #1 Medical Supplier
              </div>
              <h1 className="text-2xl md:text-3xl font-semibold leading-tight mb-3">
                Medical Equipment<br/>
                <span className="text-brand-teal">for Healthcare Professionals</span>
              </h1>
              <p className="text-sm text-[var(--color-text-tertiary)] leading-relaxed mb-5">
                Browse medical equipment, laboratory reagents and clinical supplies for your organization. Ask about eligible reagent offers, product availability and account terms.
              </p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => document.getElementById('b2b-form')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-6 py-3 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white rounded-xl text-sm font-semibold transition-colors">
                  Ask about B2B supply
                </button>
                <button onClick={() => router.push('/register/b2b')}
                  className="px-6 py-3 border border-slate-700 hover:border-[var(--color-border-secondary)] text-[var(--color-text-tertiary)] rounded-xl text-sm font-semibold transition-colors">
                  Register for a B2B account
                </button>
                <button onClick={() => router.push('/products')}
                  className="px-6 py-3 border border-slate-700 hover:border-[var(--color-border-secondary)] text-[var(--color-text-tertiary)] rounded-xl text-sm font-semibold transition-colors">
                  Browse Catalog
                </button>
              </div>
              <div className="mt-5 flex items-center gap-4 text-xs text-[var(--color-text-secondary)]">
                <span>Product-specific details shown on listings</span>
                <span>{totalProducts} Products</span>
              </div>
            </div>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { n: totalProducts,   l: 'Products' },
                { n: '8–22%', l: 'Selected reagent offers' },
                { n: 'By quote', l: 'B2B pricing' },
                { n: 'Per account', l: 'Payment terms' },
              ].map(({ n, l }) => (
                <div key={l} className="bg-brand-navy rounded-2xl p-6 text-center border border-brand-navy-deep">
                  <div className="text-2xl font-semibold text-brand-teal mb-1">{n}</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Benefits */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="text-center mb-12">
          <h2 className="text-xl md:text-2xl font-semibold text-brand-navy mb-2">Why Choose Mediport B2B?</h2>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-xl mx-auto">Browse the catalogue, ask about eligible offers and confirm order details before purchasing.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {benefits.map(({ icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl border border-[var(--color-border-primary)] hover:shadow-md hover:border-brand-teal/30 transition-all">
              <div className="text-3xl mb-3">{icon}</div>
              <h3 className="text-base font-semibold text-brand-navy mb-2">{title}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Selected reagent offers */}
      <div className="bg-page py-8">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-12">
            <h2 className="text-xl md:text-2xl font-semibold text-brand-navy mb-2">Offers on selected reagent products</h2>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl mx-auto">
              Discounts of 8–22% are available on some selected reagent brands and products. Eligibility varies by SKU; check the current listing or ask us to confirm the offer and final price. This is not a sitewide discount.
            </p>
          </div>
          <div className="flex justify-center">
            <button onClick={() => router.push('/reagent-store')}
              className="px-6 py-3 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white rounded-xl text-sm font-semibold transition-colors">
              Browse laboratory reagents
            </button>
          </div>
        </div>
      </div>

      {/* Application form */}
      <div id="b2b-form" className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-brand-navy mb-3">Ask about B2B supply</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6 leading-relaxed">
              Share your organization and product requirements. This enquiry opens a WhatsApp message for you to review and send; it does not create an account or submit a formal quotation request.
            </p>
            <div className="space-y-4 text-sm text-[var(--color-text-primary)]">
              {['Ask about discounts on eligible reagent products', 'Request current product availability and pricing', 'Discuss account terms if applicable', 'Use B2B registration to apply for an account'].map(s => (
                <div key={s} className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-[var(--color-status-success-tint)] rounded-full flex items-center justify-center flex-shrink-0">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-teal)" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  {s}
                </div>
              ))}
            </div>
            <div className="mt-6 p-4 bg-brand-navy rounded-2xl text-white">
              <div className="text-sm font-semibold mb-1">Prefer to contact us directly?</div>
              <div className="text-xs text-[var(--color-text-tertiary)] mb-3">Contact our team about product availability, pricing or delivery options.</div>
              <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="text-brand-teal font-semibold text-sm">{contactPhone}</a>
              <div className="mt-1">
                <a href={`mailto:${contactEmail}`} className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-tertiary)]">{contactEmail}</a>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[var(--color-border-primary)] p-6 shadow-sm">
            {submitted ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 bg-[var(--color-status-success-tint)] rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand-teal)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h3 className="text-lg font-semibold text-brand-navy mb-2">Your WhatsApp message is ready</h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">Review the message in WhatsApp and tap Send to contact us. Nothing has been submitted to MediportBD yet.</p>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-5 py-3 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Open WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-base font-semibold text-brand-navy mb-1">Prepare a B2B WhatsApp enquiry</h3>
                <p className="text-xs text-[var(--color-text-secondary)]">This prepares a message for you to review and send. It is not a formal quotation request or newsletter signup.</p>
                {error && (
                  <div className="p-3 bg-[var(--color-status-danger-tint)] text-[var(--color-status-danger)] rounded-lg text-xs">{error}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1">Full Name <span className="text-[var(--color-status-danger)]">*</span></label>
                    <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="Your Full Name"
                      className="w-full px-3 py-2.5 border border-[var(--color-border-primary)] rounded-xl text-base focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"/>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1">Company / Hospital <span className="text-[var(--color-status-danger)]">*</span></label>
                    <input type="text" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                      placeholder="Dhaka Medical Center"
                      className="w-full px-3 py-2.5 border border-[var(--color-border-primary)] rounded-xl text-base focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"/>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1">Email Address (optional)</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="name@organization.com"
                    className="w-full px-3 py-2.5 border border-[var(--color-border-primary)] rounded-xl text-base focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"/>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1">Phone Number</label>
                  <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="+880 1700-000000"
                    className="w-full px-3 py-2.5 border border-[var(--color-border-primary)] rounded-xl text-base focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10"/>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1">Products or support you need <span className="text-[var(--color-status-danger)]">*</span></label>
                  <textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    rows={3} placeholder="Product names/links, quantities, model or analyzer details, delivery district..."
                    className="w-full px-3 py-2.5 border border-[var(--color-border-primary)] rounded-xl text-base focus:outline-none focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/10 resize-none"/>
                </div>
                <button type="submit"
                  className="w-full h-12 bg-brand-navy hover:bg-[var(--color-brand-navy-hover)] text-white rounded-xl text-sm font-semibold transition-colors">
                  Continue to WhatsApp
                </button>
                <p className="text-xs text-[var(--color-text-tertiary)] text-center">
                  Sending the WhatsApp message is your choice. No details are submitted through this form.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Authenticated B2B Dashboard ───────────────────────────────────────────────

function B2BDashboard({ data, onRefresh }) {
  const router = useRouter();
  const orders = data.recentOrders || [];
  const quotes = data.recentQuotes || [];

  const handleDownloadInvoice = (orderId) => {
    window.open(`/orders/${orderId}/invoice`, '_blank');
  };

  const creditPct = data.creditLimit > 0
    ? Math.min(100, Math.round((data.creditUsed / data.creditLimit) * 100))
    : 0;

  return (
    <div className="min-h-screen bg-page">
      {/* Top bar */}
      <div className="bg-brand-navy text-white px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--color-text-secondary)] mb-0.5">B2B Portal</div>
            <h1 className="text-lg font-semibold">
              Welcome back, {data.name}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs bg-brand-teal/20 text-success-light px-3 py-1.5 rounded-full font-semibold">
              <span className="w-1.5 h-1.5 bg-success-light rounded-full"/>
              {data.tier} Tier · {data.discount}% off
            </span>
            <button onClick={() => router.push('/products')}
              className="px-4 py-2 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white rounded-xl text-xs font-semibold transition-colors">
              Shop Now
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 space-y-4">

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon="💰" label="Total Spend" value={`৳${(data.totalSpend || 0).toLocaleString()}`} color="var(--color-brand-teal)"/>
          <StatCard icon="📦" label="Active Orders" value={data.activeOrders || 0} sub="in progress" color="var(--color-status-info)"/>
          <StatCard icon="🚚" label="In Delivery" value={data.ordersInDelivery || 0} sub="on the way" color="var(--color-status-warning)"/>
          <StatCard icon="🏷️" label="Your Discount" value={`${data.discount || 0}%`} sub={`${data.tier} tier`} color="#8B5CF6"/>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">

          {/* Left column */}
          <div className="space-y-4">

            {/* Quick actions */}
            <div className="bg-white rounded-2xl border border-[var(--color-border-primary)] p-5">
              <h2 className="text-base font-semibold text-brand-navy mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
{ icon: '🛒', label: 'New Order', onClick: () => router.push('/products') },
                  { icon: '📋', label: 'Request Quote', onClick: () => router.push('/quotes/request') },
                  { icon: '📦', label: 'Track Orders', onClick: () => router.push('/orders') },
                  { icon: '↩', label: 'Returns', onClick: () => router.push('/returns/my-returns') },
                ].map(({ icon, label, onClick }) => (
                  <button key={label} onClick={onClick}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-[var(--color-border-primary)] hover:border-brand-teal/40 hover:bg-[var(--color-status-success-tint)] transition-all">
                    <span className="text-3xl">{icon}</span>
                    <span className="text-xs font-semibold text-[var(--color-text-primary)]">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Recent orders */}
            <div className="bg-white rounded-2xl border border-[var(--color-border-primary)] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-brand-navy">Recent Orders</h2>
                <button onClick={() => router.push('/orders')}
                  className="text-xs text-brand-teal font-semibold hover:underline">
                  View all →
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="text-center py-8 text-sm text-[var(--color-text-tertiary)]">
                  No orders yet. <button onClick={() => router.push('/products')} className="text-brand-teal font-semibold hover:underline">Start shopping</button>
                </div>
              ) : (
                <div className="space-y-2">
                  {orders.slice(0, 5).map((order) => {
                    const id = order._id || order.id;
                    const displayId = order.orderNumber || `ORD-${String(id).slice(-5).toUpperCase()}`;
                    const date = order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-BD', { day: 'numeric', month: 'short', year: 'numeric' }) : order.date || '—';
                    const itemCount = order.items?.length || order.itemCount || 0;
                    const total = order.totalAmount || order.total || 0;
                    return (
                      <div key={id} className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border-primary)] hover:bg-surface-subtle transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-[var(--color-status-info-tint)] rounded-lg flex items-center justify-center text-base">📦</div>
                          <div>
                            <div className="text-sm font-semibold text-brand-navy">{displayId}</div>
                            <div className="text-xs text-[var(--color-text-tertiary)]">{date} · {itemCount} item{itemCount !== 1 ? 's' : ''}</div>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-3">
                          <div>
                            <div className="text-sm font-semibold text-brand-navy">৳{total.toLocaleString()}</div>
                            <StatusBadge status={order.status}/>
                          </div>
                          <button onClick={() => handleDownloadInvoice(id)}
                            className="text-xs text-brand-teal hover:underline font-medium hidden md:block">
                            Invoice
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

{/* Recent quotations */}
            <div className="bg-white rounded-2xl border border-[var(--color-border-primary)] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-brand-navy">Recent Quotations</h2>
                <button onClick={() => router.push('/quotes/request')}
                  className="text-xs text-brand-teal font-semibold hover:underline">
                  Request quote →
                </button>
              </div>
              {quotes.length === 0 ? (
                <div className="text-center py-8 text-sm text-[var(--color-text-tertiary)]">
                  No quotations yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {quotes.slice(0, 4).map((q) => {
                    const id = q._id || q.id;
                    const displayId = q.quoteNumber || q.quoteId || `QUO-${String(id).slice(-5).toUpperCase()}`;
                    const date = q.createdAt ? new Date(q.createdAt).toLocaleDateString('en-BD', { day: 'numeric', month: 'short' }) : q.date || '—';
                    const total = q.finalAmount ?? q.totalAmount ?? q.total ?? 0;
                    const status = q.status?.toLowerCase();
                    const isExpired = status === 'expired';
                    return (
                      <button key={id} onClick={() => router.push(`/account/quotes/${id}`)}
                        className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--color-border-primary)] hover:border-brand-teal/40 hover:bg-[var(--color-status-success-tint)] transition-all">
                        <div className="text-left">
                          <div className="text-sm font-semibold text-brand-navy">{displayId}</div>
                          <div className="text-xs text-[var(--color-text-tertiary)]">{date} · {q.items?.length || 0} item{q.items?.length === 1 ? '' : 's'}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold text-brand-navy">৳{total.toLocaleString()}</div>
                          {isExpired
                            ? <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--color-background-tertiary)] text-[var(--color-text-secondary)]">Expired</span>
                            : <StatusBadge status={status}/>
                          }
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">

            {/* Account manager */}
            <div className="bg-white rounded-2xl border border-[var(--color-border-primary)] p-5">
              <h2 className="text-sm font-semibold text-brand-navy mb-4">Your Account Manager</h2>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-brand-teal flex items-center justify-center text-white text-lg font-semibold flex-shrink-0">
                  B
                </div>
                <div>
                  <div className="text-sm font-semibold text-brand-navy">B2B Support Team</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">Senior B2B Executive</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="w-2 h-2 bg-success-bright rounded-full"/>
                    <span className="text-xs text-success-bright font-medium">Available</span>
                  </div>
                </div>
              </div>
              <div className="space-y-2 text-xs mb-4">
                <div className="flex items-center gap-2 text-[var(--color-text-primary)]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-secondary)" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .84h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                  +880 1646-886795
                </div>
                <div className="flex items-center gap-2 text-[var(--color-text-primary)]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-secondary)" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  mediportbdoficial@gmail.com
                </div>
              </div>
              <a href="mailto:mediportbdoficial@gmail.com"
                className="block w-full py-2.5 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white rounded-xl text-xs font-semibold text-center transition-colors">
                Contact Manager
              </a>
            </div>

            {/* Credit status */}
            <div className="bg-white rounded-2xl border border-[var(--color-border-primary)] p-5">
              <h2 className="text-sm font-semibold text-brand-navy mb-4">Credit Status</h2>
              {data.creditLimit > 0 ? (
                <>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-[var(--color-text-secondary)]">Used</span>
                    <span className="font-semibold text-brand-navy">৳{(data.creditUsed || 0).toLocaleString()}</span>
                  </div>
                  <div className="h-2.5 bg-[var(--color-background-muted)] rounded-full overflow-hidden mb-2">
                    <div className="h-full rounded-full transition-all"
                      style={{ width: `${creditPct}%`, background: creditPct > 80 ? 'var(--color-status-danger)' : 'var(--color-brand-teal)' }}/>
                  </div>
                  <div className="flex justify-between text-xs mb-4">
                    <span className="text-[var(--color-text-secondary)]">Available</span>
                    <span className="font-semibold text-brand-teal">৳{((data.creditLimit || 0) - (data.creditUsed || 0)).toLocaleString()}</span>
                  </div>
                  <div className="pt-3 border-t border-[var(--color-border-primary)]">
                    <div className="text-xs text-[var(--color-text-tertiary)]">Credit Limit</div>
                    <div className="text-lg font-semibold text-brand-navy">৳{(data.creditLimit || 0).toLocaleString()}</div>
                  </div>
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="text-sm text-[var(--color-text-tertiary)] mb-3">No credit line yet</div>
                  <a href="mailto:mediportbdoficial@gmail.com"
                    className="text-xs text-brand-teal font-semibold hover:underline">
                        Request payment terms →
                  </a>
                </div>
              )}
            </div>

            {/* Loyalty points */}
            {data.loyaltyPoints > 0 && (
              <div className="bg-gradient-to-br from-brand-navy to-brand-navy-deep rounded-2xl p-5 text-white">
                <div className="text-xs text-[var(--color-text-secondary)] mb-1">Loyalty Points</div>
                <div className="text-2xl font-semibold text-brand-teal">{data.loyaltyPoints.toLocaleString()}</div>
                <div className="text-xs text-[var(--color-text-tertiary)] mt-1">Redeem on your next order</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function B2BDashboardPage() {
  const { user, isAuthenticated, isB2BCustomer } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const authed = isAuthenticated();

  useEffect(() => {
    if (!authed || !user) return;

    const fetchB2BData = async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const token = localStorage.getItem('Mediport_token');
        const headers = { Authorization: `Bearer ${token}` };

const [ordersRes, quotesRes, profileRes] = await Promise.all([
          fetch(`${API}/orders?limit=10`, { headers }),
          fetch(`${API}/quotes?limit=5`, { headers }),
          fetch(`${API}/auth/me`, { headers }),
        ]);

        const [ordersData, quotesData, profileData] = await Promise.all([
          ordersRes.json(),
          quotesRes.json(),
          profileRes.json(),
        ]);

        const profile = profileData.data || profileData.user || {};
        const orders = ordersData.data?.orders || ordersData.orders || [];
        const quotes = quotesData.data || quotesData.data?.quotes || quotesData.quotes || [];

        setDashboardData({
          name: profile.companyName || profile.name || user.name || 'Your Account',
          accountId: profile.accountId || `B2B-${String(profile._id || '').slice(-5).toUpperCase()}`,
          tier: profile.tier || 'Standard',
          discount: profile.discountPct || 8,
          totalSpend: ordersData.data?.totalSpend || 0,
          activeOrders: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length,
          ordersInDelivery: orders.filter(o => ['shipped', 'out_for_delivery'].includes(o.status)).length,
          creditUsed: profile.creditUsed || 0,
          creditLimit: profile.creditLimit || 0,
          loyaltyPoints: profile.loyaltyPoints || 0,
          recentOrders: orders,
          recentQuotes: quotes,
        });
      } catch (err) {
        setFetchError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchB2BData();
  }, [authed, user]);

  // Not logged in → show marketing landing page
  if (!authed) return <B2BLanding />;

  // Check if user is actually a B2B customer
  // Backend sets role='b2b_customer', accountType='B2B', b2bAccount=true, b2bApprovalStatus='approved'
  const isB2BUser = isB2BCustomer()
    || user?.b2bAccount
    || user?.accountType === 'B2B'
    || user?.accountType === 'b2b'
    || user?.role === 'b2b'
    || user?.role === 'b2b_customer'
    || user?.tier
    || user?.b2bApprovalStatus === 'approved';
  
  // Regular B2C customer trying to access B2B portal → show landing page with message
  if (authed && !isB2BUser) {
    return (
      <div className="min-h-screen bg-white">
        <div className="bg-brand-navy text-white px-4 md:px-8 py-4">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-lg font-semibold">B2B Portal</h1>
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-4 py-10 text-center">
          <div className="text-6xl mb-6">🏢</div>
          <h2 className="text-xl font-semibold text-brand-navy mb-3">
            B2B Portal Access Required
          </h2>
          <p className="text-base text-[var(--color-text-secondary)] leading-relaxed mb-6">
            This section is exclusively for B2B customers (hospitals, clinics, diagnostic centers). 
            If you&apos;re interested in bulk orders and special pricing, please apply for a B2B account.
          </p>
          <div className="bg-[var(--color-status-success-tint)] border border-brand-teal/20 rounded-2xl p-5 mb-6">
            <h3 className="text-base font-semibold text-brand-navy mb-3">B2B Benefits:</h3>
            <div className="grid md:grid-cols-2 gap-3 text-left text-sm text-[var(--color-text-primary)]">
              {['Volume pricing on request', 'Terms agreed per account', 'Dedicated account manager', 'Delivery and setup confirmed in writing'].map(benefit => (
                <div key={benefit} className="flex items-center gap-2">
                  <span className="text-brand-teal">✓</span>
                  {benefit}
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button 
              onClick={() => document.getElementById('b2b-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-6 py-3 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white rounded-xl text-sm font-semibold transition-colors"
            >
              Apply for B2B Account
            </button>
            <button 
              onClick={() => window.location.href = '/products'}
              className="px-6 py-3 border border-[var(--color-border-primary)] hover:border-brand-teal/40 text-[var(--color-text-primary)] rounded-xl text-sm font-semibold transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
        <B2BLanding />
      </div>
    );
  }

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="text-center">
          <Spinner size="xl" variant="medical" />
          <p className="text-sm text-[var(--color-text-secondary)] mt-4">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  // Error
  if (fetchError) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="text-4xl mb-3">⚠️</div>
          <h2 className="text-lg font-semibold text-brand-navy mb-2">Failed to load dashboard</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">{fetchError}</p>
          <button onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-brand-navy text-white rounded-xl text-sm font-semibold hover:bg-[var(--color-brand-navy-hover)] transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Logged in but data not yet loaded (first render)
  const data = dashboardData || {
    name: user?.name || 'Your Account',
    accountId: '—', tier: 'Standard', discount: 8,
    totalSpend: 0, activeOrders: 0, ordersInDelivery: 0,
    creditUsed: 0, creditLimit: 0, loyaltyPoints: 0,
    recentOrders: [], recentQuotes: [],
  };

  return <B2BDashboard data={data} />;
}

