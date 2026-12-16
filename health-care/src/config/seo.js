/**
 * SEO Configuration for MediportBD
 *
 * Central configuration for site metadata, organization schema,
 * and per-page metadata used across all pages.
 *
 * Exports both the new SITE_CONFIG / PAGE_SEO / CATEGORY_SEO format
 * AND the legacy siteConfig / pageMetadata aliases so existing utilities
 * (metadata.js, structuredData.js) continue to work without changes.
 */

// ---------------------------------------------------------------------------
// Site-wide configuration
// ---------------------------------------------------------------------------

import { getSiteUrl } from '@/utils/siteUrl';

// Canonical origin MUST match the serving host (www.mediportbd.com — the
// apex 308-redirects here). A mismatch makes every page declare a canonical
// that redirects elsewhere, which stalls Google indexing site-wide.
// getSiteUrl() guards against an empty-string env var (seen in the Vercel
// dashboard) and normalizes a non-www NEXT_PUBLIC_SITE_URL to the www host.
const SITE_URL = getSiteUrl();

export const SITE_CONFIG = {
  name:         'MediportBD',
  fullName:     'MediportBD — Medical Equipment Supplier',
  url:          SITE_URL,
  description:  "Medical equipment supplier in Bangladesh. Premium diagnostic devices, surgical instruments, laboratory reagents and hospital machines. B2B & retail. Dhaka.",
  keywords:     'medical equipment Bangladesh, diagnostic equipment Dhaka, surgical instruments BD, laboratory reagents Bangladesh, hospital equipment supplier, ECG machine price Bangladesh, reagent supplier Dhaka, B2B medical supplier Bangladesh',
  ogImage:      '/og-default.png',
  twitterHandle: '@mediportbd',
  locale:       'en_BD',
  phone:        '+880 1646-886795',
  email:        'mediportbdofficial@gmail.com',
  address: {
    street:     '17/2/A Azad Tower, Shop-08 (Beside BMA Bhaban), Topkhana Road',
    city:       'Dhaka',
    country:    'Bangladesh',
    postalCode: '1000',
  },
};

// ---------------------------------------------------------------------------
// Backward-compatible aliases used by metadata.js & structuredData.js
// ---------------------------------------------------------------------------

export const siteConfig = {
  name:        SITE_CONFIG.name,
  description: SITE_CONFIG.description,
  url:         SITE_CONFIG.url,
  ogImage:     SITE_CONFIG.ogImage,
  locale:      SITE_CONFIG.locale,
  twitter: {
    card: 'summary_large_image',
    site: SITE_CONFIG.twitterHandle,
  },
};

export const organization = {
  name:  SITE_CONFIG.name,
  url:   SITE_CONFIG.url,
  logo:  `${SITE_CONFIG.url}/Mediport_Logo.png`,
  contactPoint: {
    telephone:         SITE_CONFIG.phone,
    contactType:       'customer service',
    areaServed:        'BD',
    availableLanguage: ['en', 'bn'],
  },
  sameAs: [
    'https://www.facebook.com/profile.php?id=61590311825607',
  ],
};

// ---------------------------------------------------------------------------
// Per-page metadata — new PAGE_SEO format
// ---------------------------------------------------------------------------

export const PAGE_SEO = {
  home: {
    title:       'Medical Equipment Bangladesh | Quotes for Labs & Hospitals',
    description: 'Diagnostics, lab reagents, surgical and hospital supplies for Bangladesh. Products from DGDA-registered importers and manufacturers. Request a quotation.',
    keywords:    'medical equipment Bangladesh, buy medical equipment online BD, hospital equipment Dhaka, diagnostic equipment price Bangladesh, medical supply Dhaka, ECG machine Bangladesh, medical device supplier BD',
  },
  products: {
    title:       'Medical Equipment Bangladesh — 600+ Products | MediportBD',
    description: 'Shop 600+ medical products in Bangladesh: ECG, ultrasound, surgical instruments and lab supplies from Roche, Abbott and Mindray. Request a quotation.',
    keywords:    'medical supplies Bangladesh, buy medical equipment online Bangladesh, hospital supplies Dhaka, surgical instruments BD, lab equipment price Bangladesh, medical device online shop',
  },
  reagentStore: {
    title:       'Laboratory Reagents in Bangladesh | MediportBD',
    description: 'Browse clinical chemistry reagents, ELISA kits and rapid tests in Bangladesh. Compare listed pack sizes, storage details and prices at MediportBD.',
    keywords:    'laboratory reagents Bangladesh, clinical chemistry reagents Bangladesh, ELISA kits Bangladesh, diagnostic test kits BD, Human Diagnostics reagents, GPL reagents',
  },
  b2b: {
    title:       'MediportBD B2B Medical Supply for Hospitals & Labs',
    description: 'Request B2B information for medical equipment, laboratory reagents and clinical supplies. Selected reagent offers and account terms depend on eligible products.',
    keywords:    'B2B medical supplier Bangladesh, hospital equipment supplier Dhaka, bulk medical supplies BD, medical equipment wholesale Bangladesh, government hospital supplier, clinic equipment BD',
  },
  search: {
    title:       'Search Medical Equipment — MediportBD Bangladesh',
    description: 'Find medical equipment, surgical instruments and laboratory reagents in Bangladesh.',
  },
};

// ---------------------------------------------------------------------------
// Backward-compatible pageMetadata (used by older page files)
// ---------------------------------------------------------------------------

export const pageMetadata = {
  home:         { ...PAGE_SEO.home,        path: '/' },
  search:       { ...PAGE_SEO.search,      path: '/search',        noindex: true },
  reagentStore: { ...PAGE_SEO.reagentStore, path: '/reagent-store' },
  b2b:          { ...PAGE_SEO.b2b,         path: '/b2b' },
  cart: {
    title:       'Shopping Cart | MediportBD',
    description: 'Review your selected medical equipment and supplies before checkout.',
    path:        '/cart',
    noindex:     true,
  },
  checkout: {
    title:       'Checkout | MediportBD',
    description: 'Complete your purchase of medical equipment and supplies.',
    path:        '/checkout',
    noindex:     true,
  },
  login: {
    title:       'Login | MediportBD',
    description: 'Sign in to your MediportBD account to access your orders and manage your profile.',
    path:        '/login',
    noindex:     true,
  },
  register: {
    title:       'Register | MediportBD',
    description: 'Create a MediportBD account to start ordering medical equipment and supplies.',
    path:        '/register',
    noindex:     true,
  },
  mobileApp: {
    title:       'Mobile App | MediportBD',
    description: 'Download the MediportBD mobile app for convenient access to medical equipment and supplies on the go.',
    path:        '/mobile-app',
  },
  admin: {
    title:       'Admin Dashboard | MediportBD',
    description: 'MediportBD administrative dashboard.',
    path:        '/admin',
    noindex:     true,
    nofollow:    true,
  },
  product: {
    title:       'Product | MediportBD',
    description: 'View detailed information, pricing, and availability for medical equipment and supplies on MediportBD.',
    path:        '/products/[id]',
  },
};

// ---------------------------------------------------------------------------
// Category-specific SEO
// ---------------------------------------------------------------------------

export const CATEGORY_SEO = {
  'Diagnostic Equipment': {
    title:       'Diagnostic Equipment Bangladesh — Blood Pressure Monitors, Scales, Stethoscopes | MediportBD',
    description: 'Buy diagnostic equipment in Bangladesh: BP monitors, weighing scales, pulse oximeters and fetal dopplers from Omron, Rossmax, Microlife.',
    h1:          'Diagnostic Equipment in Bangladesh',
  },
  'Surgical Instruments': {
    title:       'Surgical Instruments Bangladesh — Scissors, Forceps, Trocar Sets | MediportBD',
    description: 'Quality surgical instruments in Bangladesh. Scissors, forceps, trocar sets, scalpels, needle holders. Bulk B2B pricing for hospitals.',
    h1:          'Surgical Instruments in Bangladesh',
  },
  'Laboratory Reagents': {
    title:       'Lab Reagents Bangladesh — Dengue, TSH Kits',
    description: 'Buy lab reagents in Bangladesh: Dengue, TSH/FT3 and RF/RA rapid tests from Finecare & Biopanda. B2B pricing.',
    h1:          'Laboratory Reagents in Bangladesh',
  },
  'Laboratory Equipment': {
    title:       'Laboratory Equipment Bangladesh — Hematology Analyzers, ESR Machines | MediportBD',
    description: 'Laboratory equipment in Bangladesh. Hematology analyzers, ESR machines, calibration systems from STEL, Bio-Max, THERMA, Rossmax. B2B bulk pricing for labs.',
    h1:          'Laboratory Equipment in Bangladesh',
  },
  'Hospital Machines': {
    title:       'Hospital Machines Bangladesh — Nebulizers, Suction Units, CPAP | MediportBD',
    description: 'Hospital equipment in Bangladesh. Nebulizers, suction units, CPAP/BiPAP machines from Rossmax, Beurer, Yuwell, Omron, Microlife. B2B pricing.',
    h1:          'Hospital Machines & Equipment in Bangladesh',
  },
  'PPE & Safety': {
    title:       'PPE Bangladesh — Surgical Gloves, N95 Masks, Gowns | MediportBD',
    description: 'Personal protective equipment in Bangladesh. Surgical gloves, N95 respirators, surgical masks, protective gowns. Bulk orders welcome.',
    h1:          'PPE & Safety Equipment in Bangladesh',
  },
  'Orthopedic Supports': {
    title:       'Orthopedic Supports Bangladesh — Braces, Belts, Splints, Collars | MediportBD',
    description: 'Buy orthopedic supports in Bangladesh. Knee braces, lumbar belts, cervical collars, splints, wrist supports, crutches from Tynor.',
    h1:          'Orthopedic Supports in Bangladesh',
  },
  'Surgical & Wound Care': {
    title:       'Surgical & Wound Care Bangladesh — Ostomy Bags, Dressings, Tape | MediportBD',
    description: 'Surgical and wound care supplies in Bangladesh. Ostomy bags, colostomy sets, wound dressings, surgical tapes, drain kits from ConvaTec, B-Braun, JMS.',
    h1:          'Surgical & Wound Care Supplies in Bangladesh',
  },
  'Consumables': {
    title:       'Medical Consumables Bangladesh — Needles, Catheters, Syringes | MediportBD',
    description: 'Medical consumables in Bangladesh. Spinal needles, catheters, urinary bags, stop cocks, HME filters, adult diapers from Romsons, B-Braun. Bulk B2B pricing.',
    h1:          'Medical Consumables in Bangladesh',
  },
  'Diabetes Care': {
    title:       'Diabetes Care Bangladesh — Glucose Meters, Test Strips | MediportBD',
    description: 'Diabetes care products in Bangladesh. Blood glucose meters, test strips from Accu-Chek, Omnitest, Yuwell, PCL Care, eBcare.',
    h1:          'Diabetes Care Products in Bangladesh',
  },
  'Ophthalmology & ENT Equipment': {
    title:       'Ophthalmology & ENT Equipment Bangladesh — Ophthalmoscopes, Otoscopes | MediportBD',
    description: 'Ophthalmology and ENT equipment in Bangladesh. Ophthalmoscopes, retinoscopes, otoscopes, hearing amplifiers from Heine, Beurer.',
    h1:          'Ophthalmology & ENT Equipment in Bangladesh',
  },
  'IV & Infusion Therapy': {
    title:       'IV & Infusion Therapy Bangladesh — IV Cannulas, Infusion Sets | MediportBD',
    description: 'IV and infusion therapy supplies in Bangladesh. IV cannulas, infusion sets, scalp vein sets, central venous catheters, burette sets from Vasofix, JMS, Romsons.',
    h1:          'IV & Infusion Therapy Supplies in Bangladesh',
  },
  'Physiotherapy & Rehabilitation': {
    title:       'Physiotherapy Equipment Bangladesh — TENS, Heating Pads, Infrared | MediportBD',
    description: 'Physiotherapy and rehabilitation equipment in Bangladesh. TENS therapy devices, heating pads, infrared lamps from Jumper, Rossmax, Beurer.',
    h1:          'Physiotherapy & Rehabilitation Equipment in Bangladesh',
  },
  'Medical Supplies': {
    title:       'Medical Supplies Bangladesh — Anti-Decubitus Mattresses, Tapes | MediportBD',
    description: 'Medical supplies in Bangladesh. Anti-decubitus mattresses, medical tapes from Rossmax, PCL Care, JMS. Quality healthcare supplies at competitive prices.',
    h1:          'Medical Supplies in Bangladesh',
  },
  'Blood Bank Supplies': {
    title:       'Blood Bank Supplies Bangladesh — Blood Bags, Transfusion Sets | MediportBD',
    description: 'Blood bank supplies in Bangladesh. Blood collection bags, transfusion sets, triple blood bags, CPDA blood bags from JMS. Hospital B2B pricing.',
    h1:          'Blood Bank Supplies in Bangladesh',
  },
  'Respiratory Equipment': {
    title:       'Respiratory Equipment Bangladesh — Respirometers, CPAP Supplies | MediportBD',
    description: 'Respiratory equipment and supplies in Bangladesh. Respirometers, 3-in-1 respiratory solutions from Rossmax, Romsons.',
    h1:          'Respiratory Equipment in Bangladesh',
  },
  'Compression Garments': {
    title:       'Compression Garments Bangladesh — DVT Stockings | MediportBD',
    description: 'Compression garments in Bangladesh. DVT stockings and anti-embolism stockings from Tynor. Post-surgical and hospital use. B2B bulk pricing.',
    h1:          'Compression Garments in Bangladesh',
  },
  'Diagnostic Devices': {
    title:       'Diagnostic Devices Bangladesh — Blood Glucose Meters | MediportBD',
    description: 'Diagnostic devices in Bangladesh. Blood glucose meters, monitoring devices from Accu-Chek and other leading brands.',
    h1:          'Diagnostic Devices in Bangladesh',
  },
  'Medical Devices': {
    title:       'Medical Devices Bangladesh — Monitors, Analyzers | MediportBD',
    description: 'Medical devices in Bangladesh. Body composition analyzers, monitoring equipment from leading global brands. B2B pricing.',
    h1:          'Medical Devices in Bangladesh',
  },
  'Mobility Aids': {
    title:       'Mobility Aids Bangladesh — Wheelchairs, Walkers, Crutches | MediportBD',
    description: 'Mobility aids in Bangladesh. Wheelchairs, walkers, crutches and mobility equipment. Check current product details and delivery options.',
    h1:          'Mobility Aids in Bangladesh',
  },
  'Massager': {
    title:       'Massager Bangladesh — Scalp, Neck & Massage Guns | MediportBD',
    description: 'Buy massagers in Bangladesh: scalp massagers, fascia and massage guns, neck and shoulder massagers, massage pillows and calf massagers. Nationwide delivery.',
    h1:          'Massagers in Bangladesh',
  },
  'Baby & Mom Care': {
    title:       'Baby & Mom Care Bangladesh — Baby Weighing Scale, Baby Pads | MediportBD',
    description: 'Baby and mom care products in Bangladesh: digital baby weighing scale and premium-quality baby pads (60 x 60 cm, pack of 20). Delivery across Bangladesh.',
    h1:          'Baby & Mom Care Products in Bangladesh',
  },
};

// ---------------------------------------------------------------------------
// Category long-form content blocks (rendered below product grids for SEO)
// ---------------------------------------------------------------------------

export const CATEGORY_CONTENT = {
  'Diagnostic Equipment': `MediportBD is Bangladesh's leading supplier of diagnostic equipment for hospitals, clinics and diagnostic centers. Our catalog includes 12-lead ECG machines, digital ultrasound systems, patient monitors, pulse oximeters, blood pressure monitors and spirometers from world-leading brands including Siemens Healthineers, GE Healthcare, Philips, Mindray and Nihon Kohden.

Registration details for specific products are available on request. Installation and training depend on the product.

Popular diagnostic equipment: Siemens Cardiostat ECG Machine price Bangladesh, Mindray Patient Monitor price Bangladesh, GE Ultrasound price in Bangladesh.`,

  'Laboratory Reagents': `Browse selected laboratory reagents and diagnostic products from Human Diagnostics, GPL, Abbott, Acon and Excel in Bangladesh. Product availability, pack size, storage information and pricing vary by listing.

Analyzer compatibility is product- and model-specific. Share the reagent code and analyzer details so compatibility can be checked for the exact item. Selected reagent products may have 8–22% offers where eligible; confirm the current price and terms before ordering.`,

  'Surgical Instruments': `MediportBD lists surgical instruments for hospitals, clinics and operating theatres in Bangladesh. Check each product listing for material, size and care details; product specifications vary.

Ask about eligible institutional quantities and request a quotation. Delivery availability and charges depend on the order and destination.`,

  'Hospital Machines': `Browse hospital equipment and ICU machines listed by MediportBD in Bangladesh. Product range, specifications and availability vary by listing.

Check product-specific registration and certification information on the listing. Technical support and service availability depend on the model and are confirmed for the order.`,

  'Laboratory Equipment': `Source laboratory equipment in Bangladesh from MediportBD. We supply centrifuges, microcentrifuges, microscopes, autoclaves, incubators, water baths, spectrophotometers and analytical balances from Eppendorf, Beckman Coulter and Grant Instruments.

Equipment calibration and service contracts available. University, research institute and hospital pricing available.`,

  'PPE & Safety': `Browse personal protective equipment (PPE) and infection-control supplies listed by MediportBD, including gloves, masks, face shields, protective gowns and shoe covers.

Product specifications, certifications, registration information and pack details vary by item. Check the listing and confirm availability, delivery charges and institutional pricing before ordering.`,

  'Orthopedic Supports': `Browse orthopedic supports and rehabilitation aids listed by MediportBD. The catalogue includes knee braces, lumbar belts, cervical collars, wrist and ankle supports, shoulder immobilizers, posture correctors, abdominal belts, splints, crutches and walking sticks from Tynor and other manufacturers.

Product sizing, intended use, registration information and warranty vary by item. Check the product details and ask a qualified healthcare professional about suitability where needed.

Orthopedic support price in Bangladesh: check the relevant product page for current price and availability. Delivery options and charges depend on your location and order.`,

  'Surgical & Wound Care': `Browse surgical and wound care supplies listed by MediportBD in Bangladesh, including ostomy products, wound dressings, tapes, drain bags and related items.

Product sterility, registration, pack details and suitability vary by item; check the product listing and manufacturer information. Institutional pricing is confirmed by quotation.`,

  'Consumables': `Browse medical consumables listed by MediportBD for hospitals, clinics, diagnostic centres and home care. Products include syringes, needles, IV cannulas, catheters, urinary drainage bags, stop cocks, three-way valves, HME filters, endotracheal tubes, suction catheters and adult diapers.

Sterility, pack quantity, regulatory information and availability vary by item. Check the product listing and request a quotation for eligible institutional quantities.

Spinal needle price Bangladesh, urine bag, catheter and syringe prices — request a quotation for medical consumables.`,

  'Diabetes Care': `Browse blood glucose meters, test strips, lancets, lancing devices and related products from brands listed in the MediportBD catalogue.

Product registration details, meter/strip compatibility, storage and warranty vary by item. Confirm the exact model and compatible strips before purchase. Institutional pricing is confirmed for eligible products and quantities.

Glucometer price in Bangladesh and blood glucose test strip prices — compare models and buy online with free delivery in Dhaka.`,

  'Ophthalmology & ENT Equipment': `Browse ophthalmology and ENT diagnostic equipment listed by MediportBD, including ophthalmoscopes, retinoscopes, otoscopes, nasal specula, tuning forks, laryngeal mirrors, headlights and hearing amplifiers.

Product specifications, warranty and service availability vary by model. Check the product listing or ask us about the specific item.

Ophthalmoscope price Bangladesh and otoscope price in Bangladesh — order diagnostic instruments online with nationwide delivery.`,

  'IV & Infusion Therapy': `Browse IV and infusion therapy products listed by MediportBD, including IV cannulas, infusion sets, scalp vein sets, burette sets, catheters, extension lines and three-way stop cocks from brands such as B. Braun, JMS and Romsons.

Product sterility, pack size, registration information and compatibility vary by item. Check product details and request a quotation for eligible institutional quantities.

IV cannula price Bangladesh and infusion set prices — buy online with fast delivery across Bangladesh.`,

  'Physiotherapy & Rehabilitation': `MediportBD provides physiotherapy and rehabilitation equipment for clinics, sports facilities and home therapy. Our range includes TENS therapy devices, EMS muscle stimulators, ultrasound therapy units, infrared lamps, heating pads, hot and cold therapy packs, exercise bands and rehabilitation aids from Jumper, Rossmax and Beurer.

Whether you treat chronic pain, muscle recovery or post-stroke rehabilitation, our equipment supports effective patient care at a fraction of import cost.

TENS machine price in Bangladesh and physiotherapy equipment prices — browse our catalog and order with free delivery in Dhaka.`,

  'Medical Supplies': `Browse general medical supplies listed by MediportBD for hospitals, clinics, diagnostic centres and home care, including mattresses, medical tapes, bandages, antiseptic swabs, cotton rolls and patient-care products.

Product specifications, pricing and regulatory information vary by item. Ask for a quotation on eligible institutional quantities.

Anti-decubitus mattress price in Bangladesh and medical tape prices — order online with reliable nationwide delivery.`,

  'Blood Bank Supplies': `Browse blood bank and transfusion products listed by MediportBD, including blood collection bags, transfusion sets and related supplies.

Product specifications, regulatory information, storage requirements and availability vary by item. Confirm the exact product requirements and request a quotation for institutional quantities.

Blood bag price in Bangladesh and transfusion set prices — contact our B2B team for bulk quotations.`,

  'Respiratory Equipment': `Respiratory care equipment and supplies from MediportBD support hospitals, clinics and home patients across Bangladesh. We supply respirometers, spirometers, CPAP and BiPAP machines, oxygen concentrators, nebulizers, peak flow meters and 3-in-1 respiratory sets from Rossmax, Romsons and Yuwell.

Our respiratory devices are supplied with regulatory documentation on request. B2B clients receive bulk pricing for hospital departments.

Nebulizer price in Bangladesh and CPAP machine price — compare respiratory equipment and buy online with nationwide delivery.`,

  'Compression Garments': `MediportBD supplies medical compression garments for post-surgical recovery, venous disease management and travel protection. Our range includes DVT stockings, anti-embolism stockings, compression socks and post-surgical compression wear from Tynor.

Gradient compression improves blood circulation and reduces the risk of deep vein thrombosis during prolonged bed rest, surgery or long-haul travel. Available in multiple sizes and compression classes.

DVT stocking price in Bangladesh — order compression garments online with fast delivery across the country.`,

  'Diagnostic Devices': `Browse point-of-care diagnostic devices listed by MediportBD, including blood glucose meters, cholesterol meters, uric acid meters, body-composition analyzers, fetal dopplers and pulse oximeters.

Product registration details, specifications, warranty and replacement terms vary by item. Check the product listing and user documentation before purchase.

Pulse oximeter price in Bangladesh and fetal doppler price — buy diagnostic devices online with free delivery in Dhaka.`,

  'Medical Devices': `MediportBD supplies advanced medical devices to hospitals and specialty clinics in Bangladesh. Our range includes body composition analyzers, patient monitors, ECG machines and laboratory analyzers from leading global manufacturers.

We support institutional buyers with staff training, service contracts and B2B pricing on multi-unit orders. Contact our team for quotations on hospital-grade medical devices.`,

  'Mobility Aids': `MediportBD lists mobility aids for patients and elderly users in Bangladesh. The catalogue includes wheelchairs, walkers, rollators, crutches, walking sticks, commode chairs and transfer aids.

Check each listing for available sizes, product details and warranty information. Delivery availability and charges depend on the destination.

Wheelchair price in Bangladesh and walker price — browse mobility aids online. Confirm current delivery options and charges for your location.`,
};

// â”€â”€ Title de-duplication â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// The root layout appends ' | MediportBD' through its title template. Any
// PAGE_SEO title that already ends with that suffix therefore rendered it
// twice ("Checkout | MediportBD | MediportBD" was live, and GA4 recorded
// "Admin Dashboard | MediportBD | MediportBD | MediportBD"). Duplicated brand
// text wastes SERP pixels and invites Google to rewrite the title.
//
// The suffix is removed once here, at the source, so that BOTH consumption
// paths end up with exactly one brand mention:
//   - raw usage  -> layout template appends it  -> "... | MediportBD"
//   - finalTitle -> sees it missing and appends -> "... | MediportBD"
const BRAND_SUFFIX_RE = /\s*\|?\s*MediportBD\s*$/i;
for (const entry of Object.values(PAGE_SEO)) {
  if (entry && typeof entry.title === 'string') {
    const stripped = entry.title.replace(BRAND_SUFFIX_RE, '').trim();
    if (stripped) entry.title = stripped;
  }
}
