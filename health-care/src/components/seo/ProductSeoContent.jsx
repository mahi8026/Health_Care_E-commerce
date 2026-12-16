'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { FaShieldAlt, FaTruck, FaCheckCircle, FaWrench } from 'react-icons/fa';
import { CATEGORY_NAME_TO_SLUG } from '@/constants/categories';
import { resolveProductSeoLinks } from '@/utils/productSeoLinks';

/**
 * Renders a rich, data-driven SEO content block for a product page.
 * Mirrors the JSON-LD FAQPage/Product schema emitted server-side so the
 * visible content matches what Google can surface as rich results.
 */
export default function ProductSeoContent({ product }) {
  const brandName = typeof product.brand === 'object' ? product.brand?.name : product.brand;
  const categoryName = typeof product.category === 'object' ? product.category?.name : product.category;
  const categorySlug = categoryName ? CATEGORY_NAME_TO_SLUG[categoryName] : null;

  // WS-03 — verified product → SEO-cluster destinations (registry-driven).
  // Rendered server-side (this component is part of the SSR output) so the
  // links are crawlable without client-side interaction.
  const seoClusterLinks = useMemo(() => resolveProductSeoLinks(product), [product]);

  const specs = useMemo(() => {
    const specMap = product.specifications || {};
    if (typeof specMap === 'object' && !Array.isArray(specMap) && Object.keys(specMap).length > 0) {
      return Object.entries(specMap).slice(0, 12);
    }
    return [];
  }, [product.specifications]);

  const certifications = Array.isArray(product.certifications) ? product.certifications : [];

  const applications = Array.isArray(product.tags) ? product.tags.slice(0, 8) : [];

  const compatibleWith = Array.isArray(product.compatibleWith) ? product.compatibleWith.slice(0, 8) : [];

  const hasPublicPrice = Number(product.price) > 0;
  const priceStr = hasPublicPrice ? `৳${Number(product.price).toLocaleString()}` : null;
  const isLaboratoryReagent = categoryName === 'Laboratory Reagents';
  const b2bPricingAnswer = isLaboratoryReagent
    ? 'Selected reagent brands and products may have 8–22% discounts where eligible. Check the current product listing or ask us to confirm the offer for this SKU. Other B2B pricing is confirmed per order.'
    : 'Institutional or volume pricing may be available for this product. Share the SKU and quantity to ask for current pricing; final terms are confirmed in writing.';
  const priceAnswer = hasPublicPrice
    ? `The listed price of ${product.name} in Bangladesh is ${priceStr}. ${b2bPricingAnswer}`
    : `${product.name} is available to quote on request. Send us the SKU and quantity for a written quotation. ${b2bPricingAnswer}`;

  const faqs = [
    {
      q: `What product documentation is available for ${product.name}?`,
      a: `Check the certifications and product details listed for this ${brandName ? `${brandName} ` : ''}item. Documentation varies by product; contact us with the SKU to ask what documents are available for this product.`,
    },
    {
      q: `What is the warranty on this product?`,
      a: 'Warranty coverage varies by product. Check the listing or ask us to confirm the warranty terms for this SKU before ordering.',
    },
    {
      q: `How much does ${product.name} cost in Bangladesh?`,
      a: priceAnswer,
    },
    {
      q: `Do you provide installation and training?`,
      a: 'Installation or training availability depends on the product and location. Ask about this SKU and have any included service confirmed in writing before ordering.',
    },
    {
      q: 'What are the delivery options for this product?',
      a: 'Delivery availability, charges and estimated timing depend on the product and destination; confirm them at checkout or in your quotation. Cold-chain delivery is not currently offered for temperature-sensitive items.',
    },
  ];

  const certificationList = certifications.length > 0 ? certifications : null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-[var(--color-border-tertiary)] p-4 sm:p-6 mt-5">
      <h2 className="text-base font-semibold text-brand-navy mb-3">
        About {product.name} in Bangladesh
      </h2>

      {product.description && (
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">
          {product.description}
        </p>
      )}

      {/* Key specifications */}
      {specs.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-brand-navy mb-2">Key Specifications</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {specs.map(([key, value]) => (
              <div key={key} className="flex justify-between gap-4 py-1 border-b border-[var(--color-border-tertiary)]/60">
                <dt className="text-[var(--color-text-secondary)] capitalize">{key.replace(/[_-]/g, ' ')}</dt>
                <dd className="font-medium text-[var(--color-text-primary)] text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Certifications */}
      {certificationList && certificationList.length > 0 && (
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-brand-navy mb-2">Certifications & Compliance</h3>
        <div className="flex flex-wrap gap-2">
          {certificationList.map(cert => (
            <span
              key={cert}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-[var(--color-status-success-tint)] text-[var(--color-status-success)] border border-[var(--color-status-success-tint)]"
            >
              <FaShieldAlt size={11} /> {cert}
            </span>
          ))}
        </div>
      </div>
      )}

      {/* Applications */}
      {applications.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-brand-navy mb-2">Common Uses</h3>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            {applications.map(tag => tag.charAt(0).toUpperCase() + tag.slice(1)).join(', ')}.
          </p>
        </div>
      )}

      {/* Compatible accessories */}
      {compatibleWith.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-brand-navy mb-2">Compatible Accessories & Consumables</h3>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            {compatibleWith.join(', ')}.
          </p>
        </div>
      )}

      {/* Delivery & support */}
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-brand-navy mb-2">Delivery, Installation & Support</h3>
        <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
          <li className="flex items-start gap-2">
            <FaTruck className="text-brand-teal mt-0.5 flex-shrink-0" size={13} />
            <span>Delivery availability, charges and estimated timing depend on the product and destination; confirm them at checkout or in your quotation.</span>
          </li>
          <li className="flex items-start gap-2">
            <FaWrench className="text-brand-teal mt-0.5 flex-shrink-0" size={13} />
            <span>Ask whether installation or operator training is available for this specific product and location.</span>
          </li>
          <li className="flex items-start gap-2">
            <FaCheckCircle className="text-brand-teal mt-0.5 flex-shrink-0" size={13} />
            <span>Ask our team about product-specific technical support or service options.</span>
          </li>
        </ul>
      </div>

      {categorySlug && (
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">
          Browse the full {categoryName} collection for more options, or compare prices across brands before you buy.
        </p>
      )}

      {/* Visible FAQ — matches the FAQPage JSON-LD on this page */}
      <div className="mb-2">
        <h3 className="text-sm font-semibold text-brand-navy mb-2">Frequently Asked Questions</h3>
        <div className="space-y-3">
          {faqs.map(faq => (
            <details key={faq.q} className="group rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)]/50 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-[var(--color-text-primary)] list-none flex items-center justify-between gap-2">
                <span>{faq.q}</span>
                <span className="text-brand-teal group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
              </summary>
              <p className="mt-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </div>

      {categorySlug && (
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link
            href={`/products/category/${categorySlug}`}
            className="font-semibold text-brand-teal hover:underline"
          >
            View more {categoryName} →
          </Link>
          <Link
            href="/brands"
            className="text-[var(--color-text-secondary)] hover:text-brand-teal hover:underline transition-colors"
          >
            Browse by Brand
          </Link>
          <Link
            href="/topics"
            className="text-[var(--color-text-secondary)] hover:text-brand-teal hover:underline transition-colors"
          >
            Topic Guides
          </Link>
          <Link
            href="/equipment"
            className="text-[var(--color-text-secondary)] hover:text-brand-teal hover:underline transition-colors"
          >
            Price Guides
          </Link>
          <Link
            href="/b2b"
            className="text-[var(--color-text-secondary)] hover:text-brand-teal hover:underline transition-colors"
          >
            B2B Pricing
          </Link>
        </div>
      )}

      {/* WS-03 — Related Healthcare Resources.
          Rendered only when at least one VERIFIED product-specific destination
          exists (equipment / topic / guide / brand resolved from existing
          registries). Zero verified relationships => no section at all. */}
      {seoClusterLinks.all.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[var(--color-border-tertiary)]/60">
          <h3 className="text-sm font-semibold text-brand-navy mb-2">
            Related Healthcare Resources
          </h3>
          <div className="flex flex-wrap gap-3 text-sm">
            {seoClusterLinks.all.map((destination) => (
              <Link
                key={destination.url}
                href={destination.url}
                className="text-[var(--color-text-secondary)] hover:text-brand-teal hover:underline transition-colors"
              >
                {destination.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
