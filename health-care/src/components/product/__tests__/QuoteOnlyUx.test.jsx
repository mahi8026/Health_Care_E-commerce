import { render, screen } from '@testing-library/react';
import ProductInfoPanelEnhanced from '../ProductInfoPanelEnhanced';
import StickyAddToCart from '../StickyAddToCart';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), refresh: jest.fn(), prefetch: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

jest.mock('@/context/CartContext', () => ({
  useCart: () => ({ addToCart: jest.fn() }),
}));

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

jest.mock('@/services/funnelTracking', () => ({
  __esModule: true,
  trackQuoteCtaClick: jest.fn(),
  trackWhatsAppClick: jest.fn(),
}));

const quoteOnlyProduct = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Secure Blood Collection Tube',
  slug: 'secure-blood-collection-tube',
  sku: 'SEC-TUBE',
  price: 0,
  stock: 100,
  brand: { name: 'Secure' },
  category: { name: 'Consumables' },
  images: [{ url: 'https://cdn.example.com/tube.webp', isPrimary: true }],
  variants: {},
};

const quoteHref =
  '/quotes/request?source=product&product=507f1f77bcf86cd799439011&qty=1';

function renderPanel(product = quoteOnlyProduct) {
  return render(
    <ProductInfoPanelEnhanced
      product={product}
      quantity={1}
      setQuantity={jest.fn()}
      selectedSize={null}
      onSizeChange={jest.fn()}
    />
  );
}

describe('quote-only product page UX', () => {
  it('makes Request a Quote the primary CTA and avoids 0-price / response-time claims', () => {
    const { container } = renderPanel();

    expect(screen.getAllByText('Price on request').length).toBeGreaterThan(0);
    const quoteLink = screen.getByRole('link', { name: /Request a Quote/i });
    expect(quoteLink).toHaveAttribute('href', quoteHref);
    expect(quoteLink).toHaveAttribute('data-quote-cta', 'product');
    expect(quoteLink.textContent).toMatch(/Request a Quote/);

    expect(screen.getByText('Ask on WhatsApp')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Request a quotation/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Contact for Price/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/usually reply within minutes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Free Delivery/i)).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/৳\s*0\b/);
  });

  it('keeps a priced product on Add to Cart plus the standard quotation CTA', () => {
    const priced = { ...quoteOnlyProduct, price: 1200 };
    renderPanel(priced);

    expect(screen.getByText('৳1,200')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add to Cart/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Request a quotation/i })).toHaveAttribute('href', quoteHref);
    expect(screen.queryByRole('link', { name: /Request a Quote/i })).not.toBeInTheDocument();
  });

  it('replaces the sticky Add to Cart bar with a Request a Quote link for unpriced products', () => {
    const { container } = render(<StickyAddToCart product={quoteOnlyProduct} />);

    const quoteLink = container.querySelector('a[data-quote-cta="product"]');
    expect(quoteLink).not.toBeNull();
    expect(quoteLink).toHaveAttribute('href', quoteHref);
    expect(quoteLink.textContent).toMatch(/Request a Quote/);
    expect(screen.queryByText('Add to Cart')).not.toBeInTheDocument();
    expect(screen.queryByText('Order on WhatsApp')).not.toBeInTheDocument();
    expect(container.textContent).toMatch(/Price on request/);
    expect(container.textContent).not.toMatch(/৳\s*0\b/);
  });
});
