/**
 * B2B Page FAQ Schema Component
 * 
 * Targets Google's "People Also Ask" feature for B2B-related queries.
 * Focuses on bulk pricing, credit terms, and hospital supply questions.
 */

import FAQSchema from './FAQSchema';

export const B2B_FAQS = [
  {
    question: "What B2B discounts does MediportBD offer?",
    answer: "Selected reagent brands and products may have discounts ranging from 8% to 22%. Eligibility and current prices vary by product; check the product listing or ask us for a quotation. Other B2B pricing is confirmed per order."
  },
  {
    question: "Does MediportBD offer credit terms for B2B medical equipment purchases?",
    answer: "Payment terms are agreed per account and confirmed in writing. Contact our B2B team to apply."
  },
  {
    question: "What services are included in MediportBD's B2B program?",
    answer: "B2B clients can request volume pricing, a written quotation and procurement support tailored to their order."
  },
  {
    question: "How do hospitals request a B2B quote from MediportBD?",
    answer: "Use the B2B page to prepare and send an enquiry through WhatsApp, including the products, quantities and delivery district. This is an enquiry, not a formal quotation submission. Registered customers can submit formal quote requests through the account portal."
  },
  {
    question: "Does MediportBD supply laboratory reagents in bulk for diagnostic centers?",
    answer: "The catalogue includes selected laboratory reagents from brands such as Human Diagnostics, GPL, Abbott and Acon. For quantities, current availability and product details, send us the product links or codes and request a quotation."
  },
  {
    question: "Is there a minimum order value for B2B pricing?",
    answer: "Minimum order values and eligible products can vary. Share your requested products and quantities so we can confirm current pricing and any applicable terms in writing."
  },
  {
    question: "Does MediportBD provide free installation for hospital equipment in Bangladesh?",
    answer: "Installation and staff training depend on the equipment and location — we will confirm what is available in your quotation."
  }
];

export default function B2BFAQs() {
  return <FAQSchema faqs={B2B_FAQS} />;
}
