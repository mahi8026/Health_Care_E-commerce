"use client";

import { useState } from 'react';
import { FaBox, FaFileAlt, FaTruck } from 'react-icons/fa';

/**
 * Enhanced Product Tabs with Better Specifications
 * Never shows "No specs yet" - always has default content
 */
export default function ProductTabsEnhanced({ product }) {
  const [activeTab, setActiveTab] = useState('specs');

  const tabs = [
    { id: 'specs', label: 'Specifications', icon: FaBox },
    { id: 'description', label: 'Description', icon: FaFileAlt },
    { id: 'shipping', label: 'Shipping & Returns', icon: FaTruck },
  ];

  // Default specifications that every product should have
  const getSpecifications = () => {
    const specs = product.specifications || {};
    
    // Only include fields that have real data — no invented fallbacks
    const result = {};

    const manufacturer = product.manufacturer || (typeof product.brand === 'object' ? product.brand?.name : product.brand);
    if (manufacturer) result['Manufacturer'] = manufacturer;

    const model = product.model || product.sku;
    if (model) result['Model Number'] = model;

    const origin = specs['Country of Origin'] || product.countryOfOrigin;
    if (origin) result['Country of Origin'] = origin;

    const warranty = product.warranty || specs['Warranty Period'] || specs.Warranty;
    if (warranty) result['Warranty Period'] = warranty;

    const certs = product.certifications?.length ? product.certifications.join(', ') : specs.Certification;
    if (certs) result['Certification'] = certs;

    const dims = specs['Package Dimensions'];
    if (dims) result['Package Dimensions'] = dims;

    const weight = specs.Weight || specs['Product Weight'];
    if (weight) result['Product Weight'] = weight;

    const contents = specs['Package Contents'];
    if (contents) result['Package Contents'] = contents;

    // Merge any remaining product specs (excludes keys already set above)
    const reservedKeys = new Set(['Country of Origin', 'Warranty Period', 'Warranty', 'Certification', 'Package Dimensions', 'Weight', 'Product Weight', 'Package Contents']);
    Object.entries(specs).forEach(([k, v]) => {
      if (!reservedKeys.has(k) && v) result[k] = v;
    });

    return result;
  };

  const specifications = getSpecifications();

  return (
    <div>
      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-[var(--color-border-primary)] mb-6 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-brand-teal border-b-2 border-brand-teal'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-background-secondary)] rounded-t-lg'
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="animate-fadeIn">
        {activeTab === 'specs' && (
          <div>
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Technical Specifications</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(specifications).length === 0 ? (
                <div className="col-span-2 py-6 text-center text-sm text-[var(--color-text-secondary)]">
                  No specification data available for this product. Contact us for details.
                </div>
              ) : (
                Object.entries(specifications).map(([key, value], index) => (
                  <div
                    key={key}
                    className={`p-4 rounded-lg transition-colors ${
                      index % 2 === 0 ? 'bg-[var(--color-background-secondary)]' : 'bg-white border border-[var(--color-border-primary)]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[var(--color-text-secondary)] mb-1">{key}</div>
                    <div className="text-base font-medium text-[var(--color-text-primary)]">{value}</div>
                  </div>
                ))
              )}
            </div>

            {/* Features List */}
            {product.features && product.features.length > 0 && (
              <div className="mt-6">
                <h4 className="text-md font-semibold text-[var(--color-text-primary)] mb-3">Key Features</h4>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {product.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]">
                      <span className="text-brand-teal mt-1">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Compliance Note */}
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-[var(--color-text-primary)]">
                <strong className="text-blue-900">Note:</strong> Specifications are as listed and may be revised by the manufacturer.
                Contact our team about available technical documentation for this SKU.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'description' && (
          <div className="prose prose-sm max-w-none">
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Product Description</h3>
            
            {product.description ? (
              <div className="text-[var(--color-text-primary)] leading-relaxed space-y-4">
                {product.description.split('\n').map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            ) : (
              <div className="space-y-4 text-[var(--color-text-primary)]">
                <p>
                  A product description is not available for this listing yet. Contact our team with the product name or SKU for details and available documentation before ordering.
                </p>
              </div>
            )}

            {/* Applications */}
            <div className="mt-6 p-4 bg-brand-teal-tint border border-brand-teal-tint rounded-lg">
              <h4 className="text-md font-semibold text-[var(--color-text-primary)] mb-2">Applications</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-[var(--color-text-primary)]">
                <li>Hospitals and Medical Centers</li>
                <li>Diagnostic Laboratories</li>
                <li>Clinics and Nursing Homes</li>
                <li>Research Institutions</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'shipping' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
                <FaTruck className="text-brand-teal" />
                Shipping Information
              </h3>
              
              <div className="space-y-4">
                <div className="p-4 bg-[var(--color-status-success-tint)] border border-[var(--color-status-success-tint)] rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--color-status-success-tint)] flex items-center justify-center flex-shrink-0">
                      <FaTruck className="text-[var(--color-status-success)]" size={18} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[var(--color-text-primary)] mb-1">Delivery options</h4>
                      <p className="text-sm text-[var(--color-text-primary)]">
                        Delivery availability, charges and estimated timing depend on the product, order and destination. Confirm the delivery terms at checkout or in your quotation before ordering.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border border-[var(--color-border-primary)] rounded-lg">
                    <h5 className="font-semibold text-[var(--color-text-primary)] mb-2">Delivery terms</h5>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      Availability, charges and timing depend on the product and destination.
                    </p>
                  </div>

                  <div className="p-4 border border-[var(--color-border-primary)] rounded-lg">
                    <h5 className="font-semibold text-[var(--color-text-primary)] mb-2">Order confirmation</h5>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      Confirm delivery details at checkout or in your written quotation before ordering.
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-[var(--color-status-warning-tint)] border border-[var(--color-status-warning-tint)] rounded-lg">
                  <h5 className="font-semibold text-[var(--color-text-primary)] mb-2">Installation &amp; Training</h5>
                  <p className="text-sm text-[var(--color-text-primary)]">
                    Availability depends on the product and location. Ask us about the specific model and have any included service confirmed in writing in your quotation.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">Return &amp; Refund Policy</h3>
              
              <div className="space-y-3 text-sm text-[var(--color-text-primary)]">
                <p>
                  <strong>Return eligibility:</strong> Unopened, undamaged products may be eligible for return within 7 days of delivery.
                  Opened reagents, sterile items and custom orders may not be returnable. Inspect your order on receipt and contact us before returning.
                </p>
                <p>
                  <strong>Warranty:</strong> Warranty coverage varies by product. Check the listing or confirm the warranty terms with our team before ordering;
                  defects covered under the applicable warranty will be handled according to those terms.
                </p>
                <p>
                  <strong>Refunds:</strong> Approved refunds are processed after the returned item is received and inspected.
                  The refund is credited to the original payment method; timing depends on the payment provider.
                </p>
              </div>

              <div className="mt-4 p-4 bg-[var(--color-background-secondary)] border border-[var(--color-border-primary)] rounded-lg">
                <p className="text-sm text-[var(--color-text-secondary)]">
                  <strong>Need Help?</strong> Contact our customer support at{' '}
                  <span className="text-brand-teal font-semibold">+880 1646-886795</span> or{' '}
                  <span className="text-brand-teal font-semibold">mediportbdofficial@gmail.com</span>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
