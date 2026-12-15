/**
 * Unit tests for product metadata generation.
 *
 * Tests the generateMetadata() function from src/app/products/[...id]/page.jsx —
 * the real catch-all product route. Covers:
 *   - Brand-first titles with dedup (brand already in the name → no duplication)
 *   - Canonical slug URLs, OG cards, keywords, robust fallbacks.
 *
 * SEO-01 — titles carry no volatile price data: the price lives in the meta
 * description and the Offer/Product JSON-LD, while the site suffix in the
 * <title> is applied by the root layout template only while the whole line
 * fits. Assertions below therefore expect the bare product title (the same
 * text is mirrored into OG/Twitter).
 */

import { SITE_CONFIG } from '@/config/seo';

// Mock the fetch API
global.fetch = jest.fn();

// Mock the API constant
jest.mock('@/constants/api', () => ({
  API: 'http://localhost:5000/api',
}));

// Mock react-ga4 to prevent import errors
jest.mock('react-ga4', () => ({
  default: {
    initialize: jest.fn(),
    send: jest.fn(),
  },
}));

// Mock Next.js Image component
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props) => <img alt="" {...props} />,
}));

// Mock the ProductDetailPage component
jest.mock('@/views/ProductDetailPage', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

// Mock structured data utilities
jest.mock('@/utils/structuredData', () => ({
  __esModule: true,
  default: jest.fn(() => null),
  generateProductSchema: jest.fn(),
  generateBreadcrumbSchema: jest.fn(),
}));

// Mock FAQSchema component
jest.mock('@/components/seo/FAQSchema', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

let generateMetadata;

describe('Product Metadata Generation', () => {
  beforeAll(async () => {
    const pageModule = await import('@/app/products/[...id]/page');
    generateMetadata = pageModule.generateMetadata;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const seedFetch = (product) => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ product }),
    });
  };

  describe('Title Generation', () => {
    it('uses the brand when already in the name — no duplicate', async () => {
      seedFetch({
        name: 'Siemens ECG Machine',
        price: 150000,
        brand: 'Siemens',
        slug: 'siemens-ecg-machine',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'siemens-ecg-machine' }) });

      expect(metadata.title).toBe('Siemens ECG Machine');
      expect(metadata.title).not.toContain('Siemens Siemens');
      expect(String(metadata.title)).not.toMatch(/Price|৳/); // SEO-01: no volatile price in the title
    });

    it('prepends brand when the name lacks it (brand + type + model pattern)', async () => {
      seedFetch({
        name: 'Digital Blood Pressure Monitor AX150',
        price: 1200,
        brand: 'Jumper',
        slug: 'jumper-digital-bp-monitor-ax150',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'jumper-digital-bp-monitor-ax150' }) });

      expect(metadata.title).toBe('Jumper Digital Blood Pressure Monitor AX150');
      expect(String(metadata.title)).not.toMatch(/Price|৳/);
    });

    it('omits the brand when none is set', async () => {
      seedFetch({
        name: 'Test Product',
        price: 100000,
        slug: 'test-product',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'test-product' }) });

      expect(metadata.title).toBe('Test Product');
      expect(String(metadata.title)).not.toMatch(/Price|৳/);
    });

    it('falls back to "Product" whenethe name is missing', async () => {
      seedFetch({ price: 100000, slug: 'test-product' });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'test-product' }) });

      expect(metadata.title).toBe('Product');
      expect(String(metadata.title)).not.toMatch(/Price|৳/);
    });

    it('returns noindex-only metadata for raw ObjectId URLs', async () => {
      const metadata = await generateMetadata({ params: Promise.resolve({ id: '507f1f77bcf86cd799439011' }) });

      expect(metadata).toEqual({ robots: { index: false, follow: false } });
    });

    it('returns a noindex fallback when the backend errors (cold start)', async () => {
      global.fetch.mockResolvedValueOnce({ ok: false });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'nonexistent' }) });

      expect(metadata.title).toBe('Product Details | MediportBD');
      expect(metadata.description).toBe('Medical equipment product details.');
      expect(metadata.robots).toEqual({ index: false, follow: false });
    });
  });

  describe('Canonical & Open Graph', () => {
    it('canonicalizes to the clean slug URL', async () => {
      seedFetch({
        name: 'Mindray Patient Monitor',
        price: 250000,
        brand: 'Mindray',
        slug: 'mindray-patient-monitor',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'mindray-patient-monitor' }) });

      expect(metadata.alternates.canonical).toBe(`${SITE_CONFIG.url}/products/mindray-patient-monitor`);
    });

    it('mirrors the title in OG and uses the branded OG card URL', async () => {
      seedFetch({
        name: 'Mindray Patient Monitor',
        price: 250000,
        brand: 'Mindray',
        category: 'Diagnostic Equipment',
        slug: 'mindray-patient-monitor',
        images: [{ url: 'https://res.cloudinary.com/test/image.jpg' }],
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'mindray-patient-monitor' }) });

      expect(metadata.openGraph.title).toBe('Mindray Patient Monitor');
      expect(String(metadata.openGraph.title)).not.toMatch(/Price|৳/);
      expect(metadata.openGraph.url).toBe(`${SITE_CONFIG.url}/products/mindray-patient-monitor`);
      expect(metadata.openGraph.images[0].url).toContain('/og?');
      expect(metadata.openGraph.images[0].width).toBe(1200);
      expect(metadata.twitter.card).toBe('summary_large_image');
    });
  });

  describe('Keywords & Description', () => {
    it('builds the rich SEO description and keywords from product fields', async () => {
      seedFetch({
        name: 'Mindray Patient Monitor',
        price: 250000,
        brand: 'Mindray',
        category: 'Diagnostic Equipment',
        sku: 'MON-001',
        slug: 'mindray-patient-monitor',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'mindray-patient-monitor' }) });

      expect(metadata.description).toContain('Buy Mindray Patient Monitor online in Bangladesh.');
      expect(metadata.description).toContain('Brand: Mindray.');
      expect(metadata.description).toContain('Category: Diagnostic Equipment.');
      expect(metadata.description).toContain('250,000');
      expect(metadata.description.length).toBeLessThanOrEqual(155);
      expect(metadata.keywords).toContain('Mindray Patient Monitor price Bangladesh');
      expect(metadata.keywords).toContain('Mindray Bangladesh');
    });

    it('uses "Contact for Price" when price is missing or zero', async () => {
      seedFetch({
        name: 'Custom Medical Device',
        brand: 'MedTech',
        category: 'Hospital Machines',
        slug: 'custom-device',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'custom-device' }) });

      expect(metadata.description).toContain('Price: Contact for Price.');
    });
  });

  describe('SEO overrides (seoTitle & metaDescription)', () => {
    it('uses a custom seoTitle that already ends with the site suffix verbatim', async () => {
      const customTitle = 'Romsons Epidural Catheter Kit (EPI Kit) | MediportBD';
      seedFetch({
        name: 'Romsons Epidural Catheter Kit (EPI KIT) GS-2026',
        price: 1450,
        brand: 'Romsons',
        slug: 'romsons-epidural-kit',
        seoTitle: customTitle,
        metaDescription: 'Custom meta description for the epidural kit.',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'romsons-epidural-kit' }) });

      expect(metadata.title).toEqual({ absolute: customTitle });
      expect(metadata.openGraph.title).toBe(customTitle);
      expect(metadata.twitter.title).toBe(customTitle);
      expect(metadata.description).toBe('Custom meta description for the epidural kit.');
    });

    it('lets the layout append the suffix for a short custom seoTitle without one', async () => {
      seedFetch({
        name: 'JMS Infusion Set',
        price: 180,
        brand: 'JMS',
        slug: 'jms-infusion-set',
        seoTitle: 'JMS Infusion Set – IV Set Price in BD',
        metaDescription: '  Custom   meta   with extra whitespace.  ',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'jms-infusion-set' }) });

      expect(metadata.title).toBe('JMS Infusion Set – IV Set Price in BD');
      expect(metadata.openGraph.title).toBe('JMS Infusion Set – IV Set Price in BD');
      expect(metadata.description).toBe('Custom meta with extra whitespace.');
    });

    it('uses an absolute title for a long custom seoTitle without suffix', async () => {
      const longTitle = 'A Very Long Custom Product SEO Title That Exceeds Sixty Characters Easily';
      seedFetch({
        name: 'Some Product',
        price: 100,
        brand: 'SomeBrand',
        slug: 'some-product',
        seoTitle: longTitle,
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'some-product' }) });

      expect(metadata.title).toEqual({ absolute: longTitle });
      expect(metadata.openGraph.title).toBe(longTitle);
    });

    it('falls back to auto-generated title and description when overrides are blank', async () => {
      seedFetch({
        name: 'Siemens ECG Machine',
        price: 150000,
        brand: 'Siemens',
        category: 'Diagnostic Equipment',
        slug: 'siemens-ecg-machine',
        seoTitle: '   ',
        metaDescription: '',
      });

      const metadata = await generateMetadata({ params: Promise.resolve({ id: 'siemens-ecg-machine' }) });

      expect(metadata.title).toBe('Siemens ECG Machine');
      expect(metadata.description).toContain('150,000');
    });
  });
});
