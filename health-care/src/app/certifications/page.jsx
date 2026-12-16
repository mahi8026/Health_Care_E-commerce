import Link from 'next/link';
import { SITE_CONFIG } from '@/config/seo';
import StructuredData from '@/utils/structuredData';

// ---------------------------------------------------------------------------
// Credentials — populated from env vars so real registration numbers can be
// dropped in without a code change. Never fabricate registration numbers;
// unverified fields render as "Available on request".
// ---------------------------------------------------------------------------
const REGISTRATION_NUMBER = process.env.NEXT_PUBLIC_DGDA_REGISTRATION_NUMBER || '';
const TRADE_LICENSE = process.env.NEXT_PUBLIC_TRADE_LICENSE || '';
const BIN_NUMBER = process.env.NEXT_PUBLIC_BIN_NUMBER || '';
const ISO_CERT = process.env.NEXT_PUBLIC_ISO_CERT_NUMBER || '';

export const metadata = {
  title: 'Certifications & Regulatory Registration',
  description:
    'Learn what product-specific registration, certification and business documents may be available from MediportBD. Details vary by item and supplier.',
  keywords: 'MediportBD certifications, DGDA registration Bangladesh, ISO 13485 Bangladesh, medical equipment supplier license BD, BIN number Dhaka',
  alternates: { canonical: `${SITE_CONFIG.url}/certifications` },
  openGraph: {
    title: 'Certifications & Regulatory Registration',
    description:
      'Ask about registration and certification information for a specific product, along with business documents available for institutional procurement.',
    url: `${SITE_CONFIG.url}/certifications`,
    images: [{ url: `https://www.mediportbd.com/og-default.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Certifications & Regulatory Registration',
    description: 'Product registration and certification details vary by item. Contact MediportBD with a product SKU to ask what documents are available.',
  },
};

const CREDENTIALS = [
  {
    title: 'DGDA product registration information',
    detail: REGISTRATION_NUMBER || 'Available on request',
    note: 'Some regulated products have DGDA registration details. Registration status and document availability are product-specific.',
  },
  {
    title: 'Manufacturer certifications',
    detail: ISO_CERT || 'Available on request',
    note: 'Manufacturer certifications and their scope vary by product. Ask about documentation for the specific item.',
  },
  {
    title: 'Trade License',
    detail: TRADE_LICENSE || 'Available on request',
    note: 'Registered business operating from Topkhana Road, Dhaka — the licence number can be verified with Dhaka South City Corporation.',
  },
  {
    title: 'BIN Registered',
    detail: BIN_NUMBER || 'Available on request',
    note: 'Business Identification Number — VAT compliant with the National Board of Revenue (NBR), Bangladesh.',
  },
];

export default function CertificationsPage() {
  return (
    <div className="min-h-screen bg-page">
      <StructuredData
        schema={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Certifications & Regulatory Registration ',
          url: `${SITE_CONFIG.url}/certifications`,
          speakable: { '@type': 'Speakable', cssSelector: ['#cert-summary'] },
          about: {
            '@type': 'Organization',
            name: 'Mediport Bangladesh Ltd.',
            url: SITE_CONFIG.url,
            telephone: SITE_CONFIG.phone,
            address: {
              '@type': 'PostalAddress',
              streetAddress: SITE_CONFIG.address.street,
              addressLocality: SITE_CONFIG.address.city,
              addressCountry: 'BD',
              postalCode: SITE_CONFIG.address.postalCode,
            },
          },
        }}
      />

      {/* Hero — answer-first for AI extraction */}
      <section className="bg-brand-navy text-white py-12 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <p className="text-[var(--text-xs)] font-semibold uppercase tracking-widest text-brand-teal mb-3">
            Trust & Compliance
          </p>
          <h1 className="text-2xl md:text-4xl font-semibold mb-4">
            Certifications & Regulatory Registration
          </h1>
          <p id="cert-summary" className="text-white/75 text-sm md:text-base leading-relaxed max-w-3xl mx-auto">
            Mediport Bangladesh Ltd. (MediportBD) supplies medical equipment and laboratory
            products in Bangladesh. Some regulated products have DGDA registration information;
            product status and supporting documents should be checked for the specific item.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-4xl px-4 py-10">
        {/* Credentials grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          {CREDENTIALS.map((cred) => (
            <div key={cred.title} className="rounded-xl border border-[var(--color-border-primary)] bg-white p-5">
              <h2 className="text-sm font-semibold text-[var(--color-brand-navy)] mb-1">
                {cred.title}
              </h2>
              <p className="text-[var(--text-xs)] font-bold uppercase tracking-wider text-[var(--color-brand-teal)] mb-3">
                {cred.detail}
              </p>
              <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
                {cred.note}
              </p>
            </div>
          ))}
        </div>

        {/* Why it matters — E-E-A-T */}
        <section className="mb-10">
          <h2 className="text-xl md:text-2xl font-semibold text-[var(--color-brand-navy)] mb-4">
            Why these registrations matter
          </h2>
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">
              Regulatory requirements depend on the product and its classification. For
              institutional procurement, verify registration and supporting documents for the
              exact product and supplier rather than assuming a single certification applies to
              every catalogue item.
            </p>
            <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">
              For institutional procurement, ask which product-specific and business documents
              are available for the items you are considering.
            </p>
          </div>
        </section>

        {/* Verification */}
        <section className="rounded-2xl border border-[var(--color-brand-teal)] bg-[var(--color-status-success-tint)] p-6 mb-10">
          <h2 className="text-lg font-semibold text-[var(--color-brand-navy)] mb-2">
            Ask about product documents
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-text-primary)] mb-4">
            Send us the product name or SKU and the documents you need. We will confirm which
            product-specific or business documents are available and the expected response time.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-lg bg-brand-teal text-white text-sm font-semibold hover:bg-[var(--color-brand-teal-hover)] transition-colors"
            >
              Contact Us
            </Link>
            <Link
              href="/dgda-info"
              className="px-5 py-2.5 rounded-lg border border-[var(--color-brand-teal)] text-sm font-semibold text-[var(--color-brand-teal)] hover:bg-[var(--color-brand-teal)] hover:text-white transition-colors"
            >
              DGDA Compliance
            </Link>
          </div>
        </section>

        {/* Related links */}
        <section>
          <h2 className="text-lg font-semibold text-[var(--color-brand-navy)] mb-3">Related pages</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/about"
              className="text-sm font-medium text-[var(--color-brand-teal)] border border-[var(--color-brand-teal)] rounded-lg px-4 py-2 hover:bg-[var(--color-brand-teal)] hover:text-white transition-colors"
            >
              About Us
            </Link>
            <Link
              href="/guides/dgda-registration-explained"
              className="text-sm font-medium text-[var(--color-brand-teal)] border border-[var(--color-brand-teal)] rounded-lg px-4 py-2 hover:bg-[var(--color-brand-teal)] hover:text-white transition-colors"
            >
              DGDA Registration Explained
            </Link>
            <Link
              href="/b2b"
              className="text-sm font-medium text-[var(--color-brand-teal)] border border-[var(--color-brand-teal)] rounded-lg px-4 py-2 hover:bg-[var(--color-brand-teal)] hover:text-white transition-colors"
            >
              B2B Procurement
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
