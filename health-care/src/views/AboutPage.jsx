'use client';

import Link from 'next/link';
import {
  FaShieldAlt,
  FaFlask,
  FaStethoscope,
  FaFileAlt,
  FaCheckCircle,
  FaExternalLinkAlt,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
} from 'react-icons/fa';

const DGDA_CATEGORIES = [
  {
    icon: <FaShieldAlt className="text-2xl" />,
    title: 'Medical Devices',
    description:
      'Some regulated medical devices listed on MediportBD include DGDA registration information. Status and documents vary by product; check the listing or ask about a specific item.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: <FaFlask className="text-2xl" />,
    title: 'Reagents & Diagnostics',
    description:
      'Regulatory and storage requirements for in-vitro diagnostic reagents vary by product. Review the product information and manufacturer documentation for the specific item.',
    color: 'bg-[var(--color-status-success-tint)] text-[var(--color-status-success)]',
  },
  {
    icon: <FaStethoscope className="text-2xl" />,
    title: 'Surgical Instruments',
    description:
      'Manufacturer, material and regulatory details vary by instrument. Review the specific product listing and ask our team about available documents.',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    icon: <FaFileAlt className="text-2xl" />,
    title: 'Import Documentation',
    description:
      'Documentation availability varies by product and supplier. Contact us with the product name or SKU to ask which documents are available.',
    color: 'bg-orange-50 text-orange-600',
  },
];

const COMPLIANCE_POINTS = [
  'DGDA registration details are product-specific; check the relevant listing or ask about the item',
  'Storage and handling requirements vary by product and follow manufacturer instructions',
  'Product and lot documentation availability varies by item',
  'Ask our team which documents are available for the specific product',
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-page">
      {/* Hero */}
      <section className="bg-brand-navy text-white py-8 md:py-10 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 text-white/80 text-xs font-medium px-3 py-1 rounded-full mb-4">
            <FaShieldAlt className="text-[var(--color-status-success)]" />
            Regulatory Compliance
          </div>
          <h1 className="text-xl md:text-2xl font-semibold mb-2">
            DGDA Compliance &amp; Regulatory Information
          </h1>
          <p className="text-white/70 text-base md:text-lg max-w-2xl mx-auto">
            MediportBD operates in full compliance with the Directorate General of Drug Administration (DGDA) of Bangladesh. Every product on our platform meets the regulatory standards required for medical equipment and supplies.
          </p>
        </div>
      </section>

      {/* About DGDA */}
      <section className="py-12 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--color-border-tertiary)] p-5">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-3">What is DGDA?</h2>
            <p className="text-[var(--color-text-secondary)] leading-relaxed mb-4">
              The Directorate General of Drug Administration (DGDA) is the national regulatory authority of Bangladesh responsible for regulating drugs, medical devices, cosmetics, and related products. It operates under the Ministry of Health and Family Welfare.
            </p>
            <p className="text-[var(--color-text-secondary)] leading-relaxed mb-6">
              Regulatory requirements depend on the product and its classification. Some products
              listed by MediportBD have DGDA registration details; check the specific item or ask us
              about its available documentation.
            </p>
            <a
              href="https://www.dgda.gov.bd"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-brand-navy font-semibold text-sm hover:underline"
            >
              Visit DGDA Official Website <FaExternalLinkAlt className="text-xs" />
            </a>
          </div>
        </div>
      </section>

      {/* Product Categories */}
      <section className="py-4 px-4 pb-12">
        <div className="container mx-auto max-w-4xl">
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">Regulated Product Categories</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DGDA_CATEGORIES.map((cat) => (
              <div
                key={cat.title}
                className="bg-white rounded-xl border border-[var(--color-border-tertiary)] shadow-sm p-6 flex gap-4"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${cat.color}`}>
                  {cat.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-[var(--color-text-primary)] mb-1">{cat.title}</h3>
                  <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">{cat.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compliance Checklist */}
      <section className="py-4 px-4 pb-12">
        <div className="container mx-auto max-w-4xl">
          <div className="bg-brand-navy rounded-2xl p-8 text-white">
            <h2 className="text-xl font-semibold mb-6">Our Compliance Commitments</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COMPLIANCE_POINTS.map((point) => (
                <div key={point} className="flex items-start gap-3">
                  <FaCheckCircle className="text-[var(--color-status-success)] mt-0.5 flex-shrink-0" />
                  <span className="text-white/80 text-sm">{point}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact for Regulatory Queries */}
      <section className="py-4 px-4 pb-16">
        <div className="container mx-auto max-w-4xl">
          <div className="bg-white rounded-2xl border border-[var(--color-border-tertiary)] shadow-sm p-5">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">Regulatory Enquiries</h2>
            <p className="text-[var(--color-text-secondary)] text-sm mb-6">
              For questions about product registration, import documentation, or compliance certificates, contact our regulatory affairs team.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a
                href="tel:+8801646886795"
                className="flex items-center gap-3 bg-[var(--color-background-secondary)] rounded-xl px-5 py-4 hover:bg-[var(--color-background-tertiary)] transition-colors"
              >
                <FaPhone className="text-brand-navy" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Phone</p>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)]">+880 1800-MED</p>
                </div>
              </a>
              <a
                href="mailto:regulatory@MediportBD.com"
                className="flex items-center gap-3 bg-[var(--color-background-secondary)] rounded-xl px-5 py-4 hover:bg-[var(--color-background-tertiary)] transition-colors"
              >
                <FaEnvelope className="text-brand-navy" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Email</p>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)]">regulatory@MediportBD.com</p>
                </div>
              </a>
              <div className="flex items-center gap-3 bg-[var(--color-background-secondary)] rounded-xl px-5 py-4">
                <FaMapMarkerAlt className="text-brand-navy" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Office</p>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)]">Dhaka, Bangladesh</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
