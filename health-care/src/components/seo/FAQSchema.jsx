/**
 * FAQSchema — Google Rich Results for FAQ
 * 
 * Displays frequently asked questions in Google search results with expandable answers.
 * Increases visibility and click-through rate.
 * 
 * @see https://schema.org/FAQPage
 * @see https://developers.google.com/search/docs/appearance/structured-data/faqpage
 */

import { escapeJsonLd } from '@/utils/helpers';

export default function FAQSchema({ faqs }) {
  if (!faqs || !Array.isArray(faqs) || faqs.length === 0) return null;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      // Support both { question, answer } (legacy) and { q, a } (categoryGEO) formats
      name: escapeJsonLd(faq.question || faq.q || ''),
      acceptedAnswer: {
        '@type': 'Answer',
        text: escapeJsonLd(faq.answer || faq.a || '')
      }
    })).filter(item => item.name && item.acceptedAnswer.text)
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Common product FAQs for medical equipment
 * Use these when product doesn't have custom FAQs
 */
export const COMMON_PRODUCT_FAQS = [
  {
    question: 'Is this product DGDA registered?',
    answer: 'Registration status and documentation vary by product. Check the listing or ask us to confirm the DGDA registration or documents available for this SKU before ordering.'
  },
  {
    question: 'What is the warranty period?',
    answer: 'Warranty coverage varies by product. Check the listing or ask us to confirm the warranty terms for this SKU before ordering.'
  },
  {
    question: 'Do you provide installation and training?',
    answer: 'Installation and staff training depend on the equipment and location. Tell us what you need when you request a quotation, and we will confirm what is available for that item.'
  },
  {
    question: 'What is the delivery time?',
    answer: 'Delivery availability, charges and timing depend on the product, order and destination. Confirm the delivery terms at checkout or in your quotation before ordering.'
  },
  {
    question: 'Do you offer EMI or payment plans?',
    answer: 'Payment terms are not automatic. Any eligible payment or account terms are reviewed and confirmed in writing for the specific order.'
  },
  {
    question: 'Is technical support available after purchase?',
    answer: 'Technical support and service options depend on the product and supplier. Ask us about installation, training, spare parts or AMC availability for the specific item before ordering.'
  }
];

/**
 * Category-specific FAQs
 */
export const CATEGORY_FAQS = {
  'diagnostic-equipment': [
    {
      question: 'What diagnostic equipment do you supply?',
      answer: 'The catalogue includes selected diagnostic equipment such as ECG machines, ultrasound systems, patient monitors and other devices. Check current listings or ask our team about the specific model you need.'
    },
    {
      question: 'Do you service existing equipment?',
      answer: 'AMC and repair options depend on the equipment make/model and service availability. Ask us to confirm what support is available for your specific device before ordering.'
    },
    {
      question: 'Are spare parts available?',
      answer: 'Spare-part availability varies by brand and model. Share the equipment model and required part so we can check availability and lead time before you order.'
    }
  ],
  'laboratory-reagents': [
    {
      question: 'Do you offer cold chain delivery for reagents?',
      answer: 'Cold-chain delivery is not currently offered by MediportBD. Check the storage and transport requirements for the specific product and contact us before ordering temperature-sensitive items.'
    },
    {
      question: 'What is the shelf life of the reagents?',
      answer: 'Shelf life varies by product and lot. Check the product details and ask us to confirm the lot expiry before ordering if you have a minimum remaining shelf-life requirement.'
    },
    {
      question: 'Can you confirm reagent compatibility with my analyzer?',
      answer: 'Compatibility varies by reagent, assay and analyzer model. Share the exact product code and analyzer details so compatibility can be checked for that specific item before ordering.'
    }
  ],
  'surgical-instruments': [
    {
      question: 'Are the surgical instruments autoclavable?',
      answer: 'Material, finish and sterilisation instructions vary by instrument. Check the product listing and manufacturer instructions, and confirm autoclave suitability for the specific item before use.'
    },
    {
      question: 'Do you supply custom surgical instrument sets?',
      answer: 'Share your instrument list and quantities with our team; we can check availability and confirm whether the required items or set can be supplied.'
    },
    {
      question: 'What material are the instruments made of?',
      answer: 'Instrument material and grade vary by product. Check the listed specifications or ask us to confirm the exact material for the SKU.'
    }
  ]
};

/**
 * Helper function to generate product-specific FAQs
 * Combines common FAQs with product-specific ones
 */
export function generateProductFAQs(product) {
  const faqs = [];

  // Add product-specific FAQs if available
  if (product.faqs && Array.isArray(product.faqs) && product.faqs.length > 0) {
    faqs.push(...product.faqs);
  }

  // Add category-specific FAQs
  const categorySlug = typeof product.category === 'object'
    ? product.category.slug
    : product.category?.toLowerCase().replace(/\s+/g, '-');

  if (categorySlug && CATEGORY_FAQS[categorySlug]) {
    faqs.push(...CATEGORY_FAQS[categorySlug].slice(0, 3)); // Add first 3 category FAQs
  }

  // Add common FAQs (if total is less than 6)
  const remainingSlots = 6 - faqs.length;
  if (remainingSlots > 0) {
    faqs.push(...COMMON_PRODUCT_FAQS.slice(0, remainingSlots));
  }

  return faqs;
}
