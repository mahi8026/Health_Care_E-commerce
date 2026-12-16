import Link from 'next/link';
import ReagentStorePage from '@/views/ReagentStorePage';
import { PAGE_SEO, SITE_CONFIG } from '@/config/seo';
import StructuredData, { generateBreadcrumbSchema } from '@/utils/structuredData';
import FAQSchema from '@/components/seo/FAQSchema';

export const metadata = {
  title:       PAGE_SEO.reagentStore.title,
  description: PAGE_SEO.reagentStore.description,
  keywords:    PAGE_SEO.reagentStore.keywords,
  alternates:  { canonical: `${SITE_CONFIG.url}/reagent-store` },
  openGraph: {
    title:       PAGE_SEO.reagentStore.title,
    description: PAGE_SEO.reagentStore.description,
    url:         `${SITE_CONFIG.url}/reagent-store`,
    images: [{
      url: `${SITE_CONFIG.url}/og?title=Laboratory+Reagents+Bangladesh&subtitle=HbA1c+%E2%80%A2+CBC+%E2%80%A2+Biochemistry+%E2%80%A2+Immunology+Kits&page=Reagent+Store`,
      width: 1200,
      height: 630,
      alt: 'Laboratory Reagents Bangladesh — MediportBD',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [`${SITE_CONFIG.url}/og?title=Laboratory+Reagents+Bangladesh&subtitle=HbA1c+%E2%80%A2+CBC+%E2%80%A2+Biochemistry+%E2%80%A2+Immunology+Kits&page=Reagent+Store`],
  },
};

const REAGENT_FAQS = [
  {
    q: 'Do you offer cold chain delivery for reagents in Bangladesh?',
    a: 'Cold chain delivery is not currently offered. Contact our team before ordering temperature-sensitive reagents so we can discuss suitable storage and handling for your site.',
  },
  {
    q: 'Can you confirm whether a reagent is compatible with my analyzer?',
    a: 'Compatibility varies by product, analyzer model and assay. Send us the exact product or reagent code and your analyzer make/model; compatibility needs to be confirmed for that specific request before ordering.',
  },
  {
    q: 'How do I check a reagent price?',
    a: 'Some catalogue products show a current listed price; other products are quote-only. Check the product page or send the product name/code and quantity to us for current pricing.',
  },
  {
    q: 'How do I check a reagent’s expiry and storage requirements?',
    a: 'Expiry and storage requirements vary by product and lot. Review the product listing and manufacturer label, and ask us to confirm lot-specific details before ordering if you have a minimum remaining shelf-life requirement.',
  },
  {
    q: 'Are discounts available on laboratory reagents?',
    a: 'Selected reagent brands and products may have discounts ranging from 8% to 22%. Eligibility and current prices vary by product; check the listing or ask us to confirm the offer. This is not a sitewide discount.',
  },
  {
    q: 'What product documents are available?',
    a: 'Available documentation varies by product and supplier. Ask us which documents can be provided for the specific product before placing your order.',
  },
];

export default function ReagentStore() {
  const breadcrumbs = [
    { name: 'Home', url: SITE_CONFIG.url },
    { name: 'Reagent Store', url: `${SITE_CONFIG.url}/reagent-store` },
  ];

  return (
    <>
      <StructuredData schema={generateBreadcrumbSchema(breadcrumbs)} />
      <StructuredData
        schema={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': `${SITE_CONFIG.url}/reagent-store`,
          url: `${SITE_CONFIG.url}/reagent-store`,
          name: 'Laboratory Reagents Bangladesh — MediportBD',
          speakable: { '@type': 'Speakable', cssSelector: ['#reagent-quick-answer'] },
        }}
      />
      <FAQSchema faqs={REAGENT_FAQS} />

      <ReagentStorePage />

      {/* Server-rendered SEO section — internal linking + quick answer */}
      <section className="bg-page px-4 pb-10">
        <div className="container mx-auto max-w-[1280px]">
          {/* Quick answer box */}
          <div
            id="reagent-quick-answer"
            className="rounded-2xl border border-[var(--color-border-secondary)] bg-[var(--color-background-secondary)] p-4 sm:p-5 mb-6"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)] mb-1.5">
              About Laboratory Reagents in Bangladesh
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
              Browse selected laboratory reagents and diagnostic products, including listings from Human
              Diagnostics, GPL, Abbott, Acon and Excel. Pack sizes, storage instructions, certifications
              and prices vary by product; check the individual listing and manufacturer information.
              Analyzer compatibility must be confirmed for the exact reagent and analyzer model.
              Cold-chain delivery is not currently offered, so contact us before ordering products that
              require temperature-controlled transport.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              <Link href="/topics/laboratory-equipment-reagents" className="text-[var(--color-brand-teal)] hover:underline">
                Laboratory Topic Hub →
              </Link>
              <Link href="/guides/laboratory-reagents-guide-bangladesh" className="text-[var(--color-brand-teal)] hover:underline">
                Reagents Buying Guide →
              </Link>
              <Link href="/products/category/laboratory-equipment" className="text-[var(--color-text-secondary)] hover:text-[var(--color-brand-teal)] hover:underline">
                Laboratory Equipment
              </Link>
              <Link href="/b2b" className="text-[var(--color-text-secondary)] hover:text-[var(--color-brand-teal)] hover:underline">
                B2B Bulk Pricing
              </Link>
            </div>
          </div>

          {/* Reagent buyer guidance — server-rendered, claims-safe */}
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="text-base font-semibold text-brand-navy mb-2">
                Match the reagent to your analyzer
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                Reagent compatibility depends on the product, assay and analyzer model. Share the exact
                reagent code and analyzer details and ask us to confirm compatibility for that specific
                item before ordering. Do not assume a product is compatible based only on brand or category.
              </p>
            </div>
            <div>
              <h2 className="text-base font-semibold text-brand-navy mb-2">
                Check every delivery before it reaches the bench
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                Check the product/code, lot or batch number, expiry, storage instruction and package
                condition against your order documents and laboratory receiving process. Remaining
                shelf life varies by product and lot; contact us before ordering if your facility has a
                minimum requirement. Follow your lab&apos;s procedure if a product arrives damaged or its
                storage history is uncertain.
              </p>
            </div>
            <div>
              <h2 className="text-base font-semibold text-brand-navy mb-2">
                Order by test volume, not by kit price
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                The number that matters is cost per reportable test: the kit price divided by the tests
                the pack yields after controls and repeats. Small packs cost more per test, while large
                kits expire unused on low-volume assays. Share your monthly test count for each assay and
                ask for the pack size that fits it — quantities and unit pricing are agreed in writing
                per quotation.
              </p>
            </div>
            <div>
              <h2 className="text-base font-semibold text-brand-navy mb-2">
                Documentation institutional buyers expect
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                Documents available depend on the product and supplier. Before ordering, ask which
                product-specific documents can be provided and have any agreed documents listed in the
                quotation. Cold-chain delivery is not currently offered; contact us before ordering
                temperature-sensitive items.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            <Link href="/guides/lab-reagent-price-guide-bangladesh" className="text-[var(--color-brand-teal)] hover:underline">
              Lab reagent buying guide: Human Diagnostics &amp; GPL prices →
            </Link>
            <Link href="/guides/laboratory-reagent-procurement-cost-bangladesh" className="text-[var(--color-brand-teal)] hover:underline">
              Reagent procurement &amp; per-test cost guide →
            </Link>
            <Link href="/guides/cold-chain-reagent-delivery-bangladesh" className="text-[var(--color-brand-teal)] hover:underline">
              Reagent delivery checks labs should make →
            </Link>
            <a
              href="https://wa.me/8801646886795?text=Hello%20MediportBD%2C%20please%20quote%20these%20reagents%3A%20%5Bproduct%20code%20and%20quantity%5D"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--color-brand-teal)] hover:underline"
            >
              Ask about a reagent quotation on WhatsApp →
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
