/**
 * Public guest RFQ flow tests.
 *
 * Guards the login-wall fix: guests can submit /quotes/request without an
 * account via POST /api/rfq (no Authorization header), while signed-in users
 * keep the existing /api/quotes + account workflow.
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockRouter = { push: mockPush, replace: mockReplace, back: jest.fn(), refresh: jest.fn() };
const mockSearchGet = jest.fn(() => null);

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => ({ get: mockSearchGet }),
  usePathname: () => '/quotes/request',
}));

jest.mock('@/components/account/AccountPageShell', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ children }) => React.createElement('div', null, children),
  };
});

jest.mock('@/services/GA4Tracker', () => ({
  __esModule: true,
  default: { trackEvent: jest.fn() },
}));

jest.mock('@/services/MetaPixelTracker', () => ({
  __esModule: true,
  default: { trackCustomEvent: jest.fn() },
}));

jest.mock('@/utils/marketingBeacon', () => ({
  __esModule: true,
  trackMarketingEvent: jest.fn(),
}));

jest.mock('@/utils/attribution', () => ({
  __esModule: true,
  getUtmParams: () => ({ utm_source: 'google', utm_medium: 'cpc' }),
}));

const mockUseAuth = jest.fn();
jest.mock('@/context/AuthContext', () => ({
  __esModule: true,
  useAuth: () => mockUseAuth(),
}));

import QuoteRequestPage from '@/views/account/QuoteRequestPage';
import QuoteRequestEntry from '@/views/account/QuoteRequestEntry';

const product = { _id: '507f1f77bcf86cd799439011', name: 'ECG Machine', sku: 'ECG-001', price: 5000, brand: 'Mindray' };

const fillGuestContact = () => {
  fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Synthetic Requester' } });
  fireEvent.change(screen.getByLabelText(/Organization \/ institution/i), { target: { value: 'Sunrise Diagnostic Centre' } });
  fireEvent.change(screen.getByLabelText(/Organization type/i), { target: { value: 'diagnostic_centre' } });
  fireEvent.change(screen.getByLabelText(/^Phone/i), { target: { value: '01712345678' } });
  fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'requester@sunrise.example.com' } });
  fireEvent.change(screen.getByLabelText(/^District/i), { target: { value: 'Dhaka' } });
  fireEvent.change(screen.getByLabelText(/^Division/i), { target: { value: 'Dhaka' } });
};

let fetchMock;

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  window.history.pushState({}, '', '/quotes/request');
  mockSearchGet.mockReturnValue(null);
  fetchMock = jest.fn((url, options = {}) => {
    const u = String(url);
    if (u.includes('/products?')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: [product] }) });
    }
    if (u.endsWith('/api/rfq')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ success: true, data: { reference: 'LD-2026-0007' } }),
      });
    }
    return Promise.resolve({ ok: false, json: () => Promise.resolve({ message: 'unexpected call' }) });
  });
  global.fetch = fetchMock;
});

afterEach(() => {
  delete global.fetch;
});

describe('guest RFQ form (no login wall)', () => {
  it('submits guest RFQ to /api/rfq without Authorization and shows the lead reference', async () => {
    render(<QuoteRequestPage guestMode />);

    expect(screen.getByText(/Your contact details/i)).toBeInTheDocument();
    expect(screen.getByText(/No account needed/i)).toBeInTheDocument();

    // Add a catalogue line (search debounce is 250ms).
    fireEvent.change(screen.getByPlaceholderText(/Search by product name or SKU/i), {
      target: { value: 'ECG' },
    });
    const productName = await screen.findByText('ECG Machine', {}, { timeout: 2000 });
    fireEvent.click(productName.closest('button'));

    fillGuestContact();
    fireEvent.change(screen.getByPlaceholderText(/Delivery location/i), {
      target: { value: 'For a new diagnostic room' },
    });

    const submit = screen.getByRole('button', { name: /Submit Request/i });
    await waitFor(() => expect(submit).not.toBeDisabled());
    fireEvent.submit(submit.closest('form'));

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('/api/rfq'))).toBe(true)
    );

    const rfqCall = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/api/rfq'));
    expect(rfqCall[1].method).toBe('POST');
    expect(rfqCall[1].headers.Authorization).toBeUndefined();
    const body = JSON.parse(rfqCall[1].body);
    expect(body).toEqual(expect.objectContaining({
      contact_name: 'Synthetic Requester',
      organization: 'Sunrise Diagnostic Centre',
      organization_type: 'diagnostic_centre',
      phone: '01712345678',
      email: 'requester@sunrise.example.com',
      district: 'Dhaka',
      division: 'Dhaka',
      items: [{ product: product._id, qty: 1 }],
      paymentTerms: 30,
      notes: 'For a new diagnostic room',
    }));
    expect(body.attribution).toMatchObject({
      utm_source: 'google',
      utm_medium: 'cpc',
      landing_page: '/quotes/request',
    });
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/api/quotes'))).toBe(false);

    expect(await screen.findByText('Request received')).toBeInTheDocument();
    expect(screen.getByText('LD-2026-0007')).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('prefills any quote-only product from the product query and never shows a 0 price', async () => {
    const quoteOnly = {
      _id: '507f1f77bcf86cd799439099',
      name: 'Quote Only Analyzer',
      sku: 'QO-001',
      price: 0,
      brand: 'Mindray',
    };
    mockSearchGet.mockImplementation((key) =>
      key === 'product' ? quoteOnly._id : key === 'qty' ? '5' : null
    );
    fetchMock.mockImplementation((url) => {
      const u = String(url);
      if (u.includes(`/products/${quoteOnly._id}`)) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true, data: quoteOnly }) });
      }
      if (u.includes('/products?')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: [] }) });
      }
      return Promise.resolve({ ok: false, json: () => Promise.resolve({ message: 'unexpected call' }) });
    });

    render(<QuoteRequestPage guestMode />);

    expect(await screen.findByText('Quote Only Analyzer')).toBeInTheDocument();
    expect(screen.getByText(/QO-001/)).toBeInTheDocument();
    expect(screen.getByDisplayValue('5')).toBeInTheDocument();
    expect(screen.getAllByText('Price on request').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/৳\s*0\b/);
  });

  it('shows a validation message and does not call the API when contact details are missing', async () => {
    render(<QuoteRequestPage guestMode />);
    fireEvent.change(screen.getByPlaceholderText(/Delivery location/i), {
      target: { value: 'Need a quotation' },
    });
    const submit = screen.getByRole('button', { name: /Submit Request/i });
    await waitFor(() => expect(submit).not.toBeDisabled());
    fireEvent.submit(submit.closest('form'));

    expect(await screen.findByText(/Please enter your full name/i)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('/api/rfq'))).toBe(false);
  });
});

describe('QuoteRequestEntry auth switch', () => {
  it('renders the guest form when signed out', async () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: () => false });
    render(<QuoteRequestEntry />);
    expect(await screen.findByText(/Your contact details/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Submit Quotation Request/i })).not.toBeInTheDocument();
  });

  it('keeps the signed-in quotation form when authenticated', async () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: () => true });
    render(<QuoteRequestEntry />);
    expect(await screen.findByRole('button', { name: /Submit Quotation Request/i })).toBeInTheDocument();
    expect(screen.queryByText(/Your contact details/i)).not.toBeInTheDocument();
  });
});
