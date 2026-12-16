#!/usr/bin/env node
/**
 * Batch 3 boilerplate cleanup:
 *  - Hand-written, claims-safe descriptions for the highest-visibility remaining
 *    products (with official Romsons product data where available).
 *  - Data-driven, claims-safe descriptions for every other active product that
 *    still carries the old generic MediportBD template copy.
 *  - Clears matching Redis product-detail/list caches after applying.
 *
 * Verified sources (checked 16 Dec 2026):
 *  - Official Romsons product data: Mediglide hypodermic needle (SS-6092),
 *    Romolene Ryles tube, Bain circuit (SH-2088), Pedia-Drip Plus (SS-3057),
 *    Urometer GS-1018, C.V.P Manometer GS-3008, HME Filter GS-2095,
 *    Mucus Extractor (GS-5018), Nel Cath (GS-1004), Respirometer GS-6018 and
 *    Klik Clamp GS-5084.
 *  - 3M Littmann Classic II Pediatric: official Littmann product page.
 *  - Accu-Chek Instant strips: official Accu-Chek India product pages.
 *  - Finecare assays and other products: current product data only; unstated
 *    details are left for confirmation.
 *
 * Usage:
 *   node scripts/apply-batch3-descriptions.js            # dry run
 *   node scripts/apply-batch3-descriptions.js --apply    # write + clear Redis cache
 *   node scripts/apply-batch3-descriptions.js --verbose  # show generated copy
 *
 * Never changes product names, slugs, prices or stock.
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('../src/models/Category');
require('../src/models/Manufacturer');
const Product = require('../src/models/Product');

const GENERIC_PATTERNS = [
  'Quality medical equipment and supplies for clinics, hospitals, and homes across Bangladesh',
  'Reliable diagnostic equipment for clinics, hospitals, and point-of-care testing in Bangladesh',
  'Everyday diabetes care essentials for home monitoring and clinical use in Bangladesh',
  'available in Bangladesh at MediportBD. Quality medical equipment and supplies',
  'Hospital-grade equipment built for continuous use in wards, ICUs, and operating rooms',
  'is a trusted medical supply brand in Bangladesh',
  'Genuine product, DGDA documentation available for regulated items',
  'Professional lab equipment for hospitals, diagnostic centres, and research laboratories',
  'Professional lab equipment for clinics, hospitals, and diagnostic centers across Bangladesh',
  'Professional medical equipment for clinics, hospitals, and diagnostic centres in Bangladesh',
  'Professional lab diagnostics for clinics, hospitals, and diagnostic centers across Bangladesh',
  'Precision surgical instruments for operating rooms and procedure rooms across Bangladesh',
];

const isBoilerplate = (description) => {
  const text = String(description || '').toLowerCase();
  return GENERIC_PATTERNS.some((pattern) => text.includes(pattern.toLowerCase()));
};

const HAND_WRITTEN = {
  'finecare-t4-rapid-quantitative-test': {
    description: `Finecare T4 Rapid Quantitative Test is a rapid quantitative immunoassay test listed for T4 (thyroxine) measurement on the Finecare FIA Meter series. Product data lists a pack size of 25 tests, sample types of whole blood, serum or plasma, a result time of 15 minutes and storage at 2–8°C.

For professional in-vitro diagnostic use. Confirm analyzer compatibility and follow the package insert before ordering.`,
  },
  'finecare-t3-rapid-quantitative-test': {
    description: `Finecare T3 Rapid Quantitative Test is a rapid quantitative immunoassay test listed for T3 (triiodothyronine) measurement on the Finecare FIA Meter series. Product data lists a pack size of 25 tests, sample types of whole blood, serum or plasma, a result time of 15 minutes and storage at 2–8°C.

For professional in-vitro diagnostic use. Confirm analyzer compatibility and follow the package insert before ordering.`,
  },
  'finecare-ft3-rapid-quantitative-test': {
    description: `Finecare FT3 Rapid Quantitative Test is a rapid quantitative immunoassay test listed for FT3 (free T3) measurement on the Finecare FIA Meter series. Product data lists a pack size of 25 tests, sample types of whole blood, serum or plasma, a result time of 15 minutes and storage at 2–8°C.

For professional in-vitro diagnostic use. Confirm analyzer compatibility and follow the package insert before ordering.`,
  },
  'finecare-vitamin-b12-rapid-quantitative-test': {
    description: `Finecare Vitamin B12 Rapid Quantitative Test is a rapid quantitative immunoassay test listed for Vitamin B12 (Cobalamin) measurement on the Finecare FIA Meter series. Product data lists a pack size of 25 tests, sample types of whole blood, serum or plasma, a result time of 15 minutes and storage at 2–8°C.

For professional in-vitro diagnostic use. Confirm analyzer compatibility and follow the package insert before ordering.`,
  },
  'tynor-walker-boot-air-long-d-51': {
    description: `Tynor Walker Boot Air (Long) D-51 is a pneumatic walking boot from Tynor designed to support and immobilise the foot and lower leg during recovery from injury or surgery. Confirm the required size, inflation instructions and wear schedule with your clinician before use.

Follow the product instructions for fitting, cleaning and air-chamber use.`,
    specifications: {
      Brand: 'Tynor',
      Model: 'D-51',
      'Product Type': 'Pneumatic walking boot (long)',
      Use: 'Foot and lower-leg support/immobilisation (confirm with clinician)',
    },
  },
  'tynor-walker-boot-air-short-d-52': {
    description: `Tynor Walker Boot Air (Short) D-52 is a pneumatic walking boot from Tynor designed to support and immobilise the foot and lower leg during recovery from injury or surgery. Confirm the required size, inflation instructions and wear schedule with your clinician before use.

Follow the product instructions for fitting, cleaning and air-chamber use.`,
    specifications: {
      Brand: 'Tynor',
      Model: 'D-52',
      'Product Type': 'Pneumatic walking boot (short)',
      Use: 'Foot and lower-leg support/immobilisation (confirm with clinician)',
    },
  },
  '3m-littmann-classic-ii-pediatric-stethoscope': {
    description: `3M Littmann Classic II Pediatric Stethoscope is a paediatric stethoscope from 3M Littmann for auscultation in paediatric patients. Per Littmann product information, it features a dual-sided chestpiece with a compact 1.3-inch diaphragm.

Confirm box contents and warranty terms with our team before ordering, and follow the user manual for use and care.`,
    specifications: {
      Brand: '3M Littmann',
      Model: 'Classic II Pediatric',
      'Product Type': 'Paediatric stethoscope',
      Chestpiece: 'Dual-sided chestpiece with compact 1.3-inch diaphragm',
    },
  },
  'mindray-dc-n2-color-doppler-ultrasound-system': {
    description: `Mindray DC-N2 is a colour Doppler ultrasound system from Mindray for professional diagnostic imaging in hospitals, imaging centres and clinics. Probe options, software packages, installation and training requirements depend on the configured system.

This item is quote-only. Share your required probes, applications and room setup so our team can confirm the configuration, pricing and after-sales support in a written quotation.`,
  },
  'romsons-disposable-hypodermic-needle': {
    description: `Romsons disposable hypodermic needles are single-use stainless-steel needles listed for injections. The Romsons hypodermic needle range (MEDIGLIDE) includes triple-facet bevel needles in multiple gauges and lengths with colour-coded hubs for identification; confirm the exact catalogue/hub details on the pack label.

Confirm the gauge, length and pack quantity you require before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Disposable hypodermic needle (single-use)',
      Material: 'Stainless steel needle with triple-facet bevel (per Romsons MEDIGLIDE range data)',
      Hub: 'Colour-coded hub (per Romsons MEDIGLIDE range data)',
      Sizes: 'Confirm gauge and length with our team',
    },
  },
  'air-pressure-portable-calf-massager-jh-m03': {
    description: `Air Pressure Portable Calf Massager JH-M03 is a portable calf/leg massager intended for general muscle relaxation and comfort at home. It is a consumer wellness device, not a medical device and not a substitute for medical treatment.

Confirm the included attachments, power/charging requirements and warranty terms with our team before ordering.`,
    specifications: {
      'Product Type': 'Portable calf massager (consumer wellness device)',
      Use: 'General muscle relaxation (not medical treatment)',
      Details: 'Confirm power type, included accessories and warranty with our team',
    },
  },
  'convatec-stomahesive-paste-2oz-567g': {
    description: `ConvaTec Stomahesive Paste is a hydrocolloid-based ostomy skin barrier paste supplied in a 56.7 g (2 oz) tube. It is used around the stoma and under an ostomy wafer to fill uneven areas and help create a secure seal.

Confirm suitability with your stoma care nurse or clinician, and follow the manufacturer's instructions for application and removal.`,
    specifications: {
      Brand: 'ConvaTec',
      'Product Type': 'Ostomy skin barrier paste',
      Size: '56.7 g (2 oz)',
      Use: 'Filling uneven areas around an ostomy wafer (confirm with stoma nurse)',
    },
  },
  'tynor-taylors-brace-a-13': {
    description: `Tynor Taylor's Brace A-13 is a rigid back brace from Tynor designed to support and restrict movement of the thoracic and lumbar spine. It is used under medical supervision during recovery or rehabilitation.

Confirm the required size, fit, wear schedule and skin-care instructions with your doctor or orthotist before use.`,
    specifications: {
      Brand: 'Tynor',
      Model: "Taylor's Brace A-13",
      'Product Type': 'Rigid spinal brace',
      Use: 'Spinal support and immobilisation (confirm with clinician)',
    },
  },
  '45mm-convatec-surfit-plus-colostomy-set': {
    description: `ConvaTec Sur-Fit Plus Colostomy Set 45 mm combines a 45 mm flange skin barrier/wafer with a colostomy pouch. Confirm the exact pack contents, flange size and compatibility with your current Sur-Fit Plus system before ordering.

Follow the manufacturer's instructions and your stoma nurse's guidance for fitting and changing the appliance.`,
    specifications: {
      Brand: 'ConvaTec',
      'Product Type': 'Colostomy set (wafer and pouch)',
      'Flange Size': '45 mm',
      'Pack Contents': 'Confirm pack count and contents before ordering',
    },
  },
  'beurer-ha-50-hearing-amplifier': {
    description: `Beurer HA 50 is a personal hearing amplifier from Beurer designed to amplify surrounding sounds for people who want extra listening assistance. It is not a prescription hearing aid and does not replace a hearing assessment.

Confirm fit, battery/power requirements and included accessories with our team, and consult a hearing-care professional if you have concerns about hearing loss.`,
    specifications: {
      Brand: 'Beurer',
      Model: 'HA 50',
      'Product Type': 'Personal hearing amplifier',
      Note: 'Not a prescription hearing aid; confirm suitability with a hearing-care professional',
    },
  },
  'contec-sp70b-handheld-digital-spirometer-pulmonary-function-spirometrybluetooth': {
    description: `CONTEC SP70B is a handheld digital spirometer with Bluetooth connectivity listed for pulmonary function screening and monitoring. It is intended for use by trained healthcare professionals.

Confirm compatible software/app, included accessories (mouthpiece/turbine) and cleaning/calibration requirements with our team before ordering.`,
  },
  'oac-lumbo-sacral-belt-l-02': {
    description: `OAC Lumbo Sacral Belt L-02 is a lumbo-sacral belt listed for lower-back support. Confirm the required size, fit and wear schedule with your doctor or physiotherapist before use.

Follow the product label for wear time, skin care and cleaning instructions.`,
    specifications: {
      Model: 'L-02',
      'Product Type': 'Lumbo-sacral belt / lower-back support',
      Use: 'Lower-back support (confirm fit and wear with clinician)',
    },
  },
  'rfra-latex-with-slide-control-100-test': {
    description: `RF/RA Latex (With Slide & Control) is a 100-test latex agglutination reagent kit for RF/RA testing in clinical laboratories. Product data lists a pack size of 100 tests, slide and control included, method as latex agglutination and storage at 2–8°C.

For professional in-vitro diagnostic use. Confirm method details, kit components and lot expiry from the package insert before ordering.`,
  },
  'romsons-romo-vente-bain-circuit-adult': {
    description: `Romsons Romo Vente Bain Circuit (Adult) is an anaesthesia breathing circuit from Romsons listed for adult use. Per Romsons product data, the Bain circuit is a co-axial breathing circuit based on the Mapleson D system, provided with a corrugated tube, expiratory valve and antistatic rebreathing bag, with a 2-litre bag capacity.

Confirm the exact adult configuration, connectors and pack quantity before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Anaesthesia Bain breathing circuit (adult)',
      Components: 'Corrugated tube, expiratory valve and antistatic rebreathing bag (per Romsons product data)',
      'Bag Capacity': '2 litres (per Romsons Bain circuit data)',
      Packaging: 'Confirm pack quantity with our team',
    },
  },
  'romsons-romolene-ryles-tube': {
    description: `Romsons Romolene Ryles Tube is a sterile nasogastric tube from Romsons, individually packed. Per Romsons product data, Romolene Ryles tubes are available in multiple French sizes with a 105 cm length.

Confirm the required tube size, pack quantity and use instructions before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Ryles (nasogastric) tube',
      Sizes: 'Multiple French sizes available (confirm required size)',
      Length: '105 cm',
      Sterility: 'Sterile, individually packed (per Romsons product data)',
    },
  },
  'convatec-ostomy-appliance-belt': {
    description: `ConvaTec Ostomy Appliance Belt is an adjustable belt for securing compatible ostomy appliances. Confirm compatibility with your current ostomy wafer/pouch system, required length and pack contents before ordering.

Follow your stoma care nurse's guidance for fitting and adjusting the belt.`,
    specifications: {
      Brand: 'ConvaTec',
      'Product Type': 'Ostomy appliance belt',
      Compatibility: 'Confirm with your ostomy wafer/pouch system',
      Details: 'Confirm size and pack contents before ordering',
    },
  },
  'romsons-pedia-drip-plus-burette-set': {
    description: `Romsons Pedia Drip Plus is a paediatric burette administration set from Romsons. Per Romsons product data, it has a 110 ml burette capacity and a drop rate of 60 drops/ml.

Confirm the required tubing length, filter, connector details and pack quantity from the product label before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'SS-3057',
      'Product Type': 'Paediatric burette infusion set',
      'Burette Capacity': '110 ml',
      'Drop Rate': '60 drops/ml',
    },
  },
  'romsons-urometer-gs-1018': {
    description: `Romsons Urometer GS-1018 is a closed urine-meter system from Romsons listed for hourly urine output measurement in post-operative and critically ill patients. Per Romsons product data, the GS-1018 range includes chamber capacities of 100 ml, 250 ml and 500 ml with urine bags of 800 ml to 2000 ml and 150 cm kink-resistant tubing.

Confirm the exact chamber/bag variant and pack quantity you need before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-1018',
      'Product Type': 'Urometer / urine meter system',
      Variants: '100 ml, 250 ml or 500 ml chamber with 800–2000 ml urine bag (confirm variant)',
      'Tube Length': '150 cm',
      Use: 'Hourly urine output measurement',
    },
  },
  'rossmax-s150-automatic-wrist-blood-pressure-monitor': {
    description: `Rossmax S150 is an automatic wrist blood pressure monitor from Rossmax for home blood pressure monitoring. Wrist monitors are technique-sensitive; follow the user manual for correct positioning at heart level and measurement timing.

Confirm cuff size, memory, power/battery details and warranty with our team before ordering. Home readings support monitoring and do not replace a doctor's diagnosis or treatment advice.`,
    specifications: {
      Brand: 'Rossmax',
      Model: 'S150',
      'Product Type': 'Automatic wrist blood pressure monitor',
      Use: 'Home blood pressure monitoring',
    },
  },
  'tanita-digital-bathroom-scale-hd-662': {
    description: `Tanita HD-662 is a digital bathroom scale from Tanita for personal weight measurement. Confirm the weight capacity, graduation, power/battery details and warranty with our team before ordering.

Follow the user manual for placement on a hard, flat surface and consistent weighing.`,
    specifications: {
      Brand: 'Tanita',
      Model: 'HD-662',
      'Product Type': 'Digital bathroom scale',
      Use: 'Personal weight measurement',
    },
  },
  'accu-chek-instant-blood-glucose-test-strips-100pc': {
    description: `Accu-Chek Instant Blood Glucose Test Strips (100 strips per pack) are for use with the Accu-Chek Instant and Accu-Chek Instant S blood glucose meters. Each pack contains 100 test strips; keep the vial closed after removing a strip.

Key features (per Accu-Chek India product information):
• Pack of 100 test strips
• For use with Accu-Chek Instant and Accu-Chek Instant S meters
• Easy-edge dosing: apply a small blood drop anywhere on the wide yellow edge of the strip
• Suitable for capillary, venous, arterial and neonatal blood samples (per product information)
• No manual coding required with compatible meters
• Manufacturer: Roche Diagnostics GmbH, Germany

Confirm meter compatibility, pack contents and expiry date before use. These strips are not interchangeable with other Accu-Chek meter systems.`,
    specifications: {
      Brand: 'Accu-Chek (Roche)',
      Model: 'Instant',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '100 test strips per pack',
      Compatibility: 'Accu-Chek Instant and Accu-Chek Instant S meters',
      'Dosing': 'Easy-edge blood dosing (wide yellow edge)',
      'Coding': 'No manual coding required with compatible meters',
      Manufacturer: 'Roche Diagnostics GmbH, Germany',
    },
  },
  ...[
    { slug: 'b-braun-spinocan-spinal-needle-20g', gauge: '20G' },
    { slug: 'b-braun-spinocan-spinal-needle-25g', gauge: '25G' },
  ].reduce((acc, { slug, gauge }) => {
    acc[slug] = {
      description: `B.Braun Spinocan Spinal Needle ${gauge} is a single-use spinal needle from B.Braun used in spinal anaesthesia and lumbar puncture procedures by trained clinicians. Confirm the required gauge, length and needle-tip design for your procedure.

The current listing does not specify length, tip design, stylet details or packaging. Confirm these from the pack label and with our team before ordering.`,
      specifications: {
        Brand: 'B. Braun',
        'Product Type': 'Spinal needle (single-use)',
        Gauge: gauge,
        Details: 'Confirm length, tip design and packaging from pack label',
      },
    };
    return acc;
  }, {}),
  'cervical-collar-soft': {
    description: `BSMI Soft Cervical Collar is a soft foam cervical collar with a cotton cover and adjustable fit, listed for neck support and limited movement. Confirm the required size, wear schedule and care instructions with your doctor or physiotherapist before use.`,
  },
  'beurer-bm-54-upper-arm-digital-blood-pressure-monitor': {
    description: `Beurer BM 54 is an upper-arm digital blood pressure monitor from Beurer for home blood pressure monitoring. Follow the user manual for correct cuff placement and measurement timing.

Confirm cuff size, memory features, power/battery details and warranty with our team before ordering. Home readings support monitoring and do not replace a doctor's diagnosis or treatment advice.`,
    specifications: {
      Brand: 'Beurer',
      Model: 'BM 54',
      'Product Type': 'Upper-arm digital blood pressure monitor',
      Use: 'Home blood pressure monitoring',
    },
  },
  'beurer-bm-28-upper-arm-blood-pressure-monitor': {
    description: `Beurer BM 28 is an upper-arm blood pressure monitor from Beurer for home blood pressure monitoring. Follow the user manual for correct cuff placement and measurement timing.

Confirm cuff size, memory features, power/battery details and warranty with our team before ordering. Home readings support monitoring and do not replace a doctor's diagnosis or treatment advice.`,
    specifications: {
      Brand: 'Beurer',
      Model: 'BM 28',
      'Product Type': 'Upper-arm blood pressure monitor',
      Use: 'Home blood pressure monitoring',
    },
  },
  'beurer-ih-60-rechargeable-portable-compressor-nebulizer': {
    description: `Beurer IH 60 is a rechargeable portable compressor nebulizer from Beurer for aerosol therapy. Always use as prescribed by a physician.

Confirm included masks/mouthpiece, particle size, charging/power details and warranty with our team before ordering.`,
    specifications: {
      Brand: 'Beurer',
      Model: 'IH 60',
      'Product Type': 'Rechargeable portable compressor nebulizer',
      Use: 'Aerosol therapy (as prescribed)',
    },
  },
  'contec-bc400-clinical-11-parameter-urine-analyzer-machine': {
    description: `Contec BC400 is a clinical urine analyzer from Contec listed for 11-parameter urine testing in laboratories and clinics. Confirm required test parameters, throughput, reagents/consumables, printer/interface options and installation requirements with our team before ordering.`,
    specifications: {
      Brand: 'Contec',
      Model: 'BC400',
      'Product Type': 'Clinical urine analyzer (11-parameter)',
      Use: 'Professional laboratory / clinical urine testing',
    },
  },
  'heine-skia-retinoscope-trainer': {
    description: `HEINE Skia Retinoscope Trainer is a training instrument from HEINE for practising retinoscopy technique. Confirm included components, compatible accessories and pack details with our team before ordering.`,
    specifications: {
      Brand: 'HEINE',
      'Product Type': 'Retinoscope trainer',
      Use: 'Retinoscopy training',
    },
  },
  'mindray-bc-20-auto-hematology-analyzer-cell-counter': {
    description: `Mindray BC-20 is an automatic hematology analyzer (cell counter) from Mindray for routine blood cell counting in clinical laboratories. This item is quote-only; confirm the required configuration, reagents, installation and training requirements in your written quotation.`,
  },
  'microlife-bp-a2-classic-digital-blood-pressure-monitor': {
    description: `Microlife BP A2 Classic is an automatic upper-arm blood pressure monitor from Microlife for home blood pressure monitoring. Follow the user manual for correct cuff placement and measurement timing.

Confirm cuff size, memory features, power/battery details and warranty with our team before ordering. Home readings support monitoring and do not replace a doctor's diagnosis or treatment advice.`,
    specifications: {
      Brand: 'Microlife',
      Model: 'BP A2 Classic',
      'Product Type': 'Automatic upper-arm blood pressure monitor',
      Use: 'Home blood pressure monitoring',
    },
  },
  'romsons-cvp-manometer-gs-3008': {
    description: `Romsons C.V.P Manometer GS-3008 is a central venous pressure manometer from Romsons listed for central venous pressure monitoring during infusion in critical care settings. Per Romsons product data, it has a manometer tube graduated from -4 cm to +34 cm attached to a three-way tap and a 120 cm extension tube with female and male luer-lock connectors.

Confirm the required pack quantity and follow the product instructions for use.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-3008',
      'Product Type': 'Central venous pressure manometer',
      'Tube Length': '120 cm',
      Graduation: '-4 cm to +34 cm (per Romsons product data)',
      Connections: 'Three-way tap; female and male luer lock',
      Packaging: 'Box of 1 / Master box of 50 (confirm pack quantity)',
    },
  },
  'stabimed-fresh-1l': {
    description: `Stabimed Fresh 1L from B. Braun is a liquid disinfectant product supplied in a 1-litre container. Confirm the intended application area, dilution and contact time, and expiry from the product label and with our team before ordering.

Use only as directed on the product label and follow your facility's infection-control protocol.`,
    specifications: {
      Brand: 'B. Braun',
      'Product Type': 'Liquid disinfectant',
      Volume: '1 litre',
      Use: 'Confirm intended application, dilution and contact time from product label',
    },
  },
  'romsons-hme-filter-gs-2095': {
    description: `Romsons HME Filter GS-2095 is a heat and moisture exchanger filter from Romsons with bacterial and viral filtration. Per Romsons product data, it is available in adult and child sizes and is intended for use in patients receiving mechanical ventilation.

Confirm the required size, connector compatibility and pack quantity before ordering, and follow the product instructions for use and replacement.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-2095',
      'Product Type': 'Heat and moisture exchanger (HME) filter',
      Sizes: 'Adult, Child',
      Packaging: 'Box of 20 / Master box of 200',
    },
  },
  'romsons-mucus-extractor-infant-without-filter': {
    description: `Romsons Mucus Extractor (Infant, without filter) is a 25 ml mucus extractor from Romsons listed for aspirating oropharyngeal secretions in newborns. Confirm the exact variant (without filter), sterility/packaging and pack quantity before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Infant mucus extractor (without filter)',
      Capacity: '25 ml',
    },
  },
  'romsons-nel-cath-nelaton-catheter': {
    description: `Romsons Nel Cath Nelaton Catheter is a single-use nelaton catheter from Romsons with a soft rounded closed tip and two lateral eyes. Romsons product data lists sizes from 6 FG to 24 FG with a 40 cm length.

Confirm the required size and pack quantity before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Nelaton catheter (single-use)',
      Sizes: '6 FG to 24 FG (confirm required size)',
      Length: '40 cm',
    },
  },
  'romson-respirometer-gs-6018': {
    description: `Romsons Respirometer GS-6018 is an incentive spirometer from Romsons used in pulmonary rehabilitation and inspiratory muscle training. Per Romsons product data, it has three chambers with volume markers of 600 cc/sec (red), 900 cc/sec (yellow) and 1200 cc/sec (blue).

Confirm instructions for use and pack details with our team before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-6018',
      'Product Type': 'Incentive spirometer (respirometer)',
      Chambers: '3 chambers: 600 cc/sec (red), 900 cc/sec (yellow), 1200 cc/sec (blue)',
    },
  },
  'romsons-umbilical-cord-clamp-gs-5084': {
    description: `Romsons Umbilical Cord Clamp GS-5084 (Klik Clamp) is a sterile, single-use umbilical cord clamp made from medical-grade polymer. Per Romsons product data, it has a dual security lock with an audible click, finger grips for wet-glove handling and is individually packed in a blister pack.

Confirm pack quantity and follow the maternity unit's cord-care protocol.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-5084',
      'Product Type': 'Umbilical cord clamp',
      Material: 'Medical-grade polymer',
      Features: 'Dual security lock; finger grip; individually blister packed',
      Packaging: 'Box of 100 / Master box of 4000',
    },
  },
  'romsons-romo-30-urine-collection-bag': {
    description: `Romsons Romo 30 Urine Collection Bag is a urinary drainage bag from Romsons. Confirm the bag capacity, tube length, outlet type and pack quantity from the product label or with our team before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Urine collection bag',
      Details: 'Confirm capacity, tube length and outlet type with our team',
    },
  },
};

const CATEGORY_FOCUS = {
  'Orthopedic Supports':
    'an orthopaedic support or mobility aid listed for support and stabilisation. Use it as advised by a doctor or physiotherapist, and confirm the required size, fitting and use instructions before ordering.',
  'Diagnostic Equipment':
    'a diagnostic or monitoring device listed for clinical and home health use. Confirm the exact model, included accessories and user manual details before ordering.',
  'Hospital Machines':
    'a medical device or system listed for clinical use. Confirm the configuration, included accessories, setup needs and after-sales support with our team before ordering.',
  'Surgical & Wound Care':
    'a surgical or wound-care product listed for clinical and home-care use. Confirm the required size or variant, compatibility and pack details before ordering.',
  Consumables:
    'a medical consumable listed for use in hospitals, clinics and care settings. Confirm the required size, gauge or variant and pack quantity before ordering.',
  'Laboratory Equipment':
    'a laboratory instrument listed for diagnostic and research laboratories. Confirm the configuration, accessories and installation requirements before ordering.',
  'Diabetes Care':
    'a diabetes-care product listed for blood glucose monitoring. Confirm meter/strip compatibility, included items and expiry details where applicable before ordering or use.',
  'Laboratory Reagents':
    'a laboratory reagent or rapid test listed for professional in-vitro diagnostic use. Confirm the method, analyzer compatibility, storage requirements and expiry from the product label/package insert before ordering.',
  'Respiratory Equipment':
    'a respiratory-care product listed for use as prescribed by a qualified clinician. Confirm accessories and specifications before ordering.',
  'IV & Infusion Therapy':
    'an IV/infusion therapy product listed for clinical use. Confirm the required gauge or size, connector type and pack details before ordering.',
  'Ophthalmology & ENT Equipment':
    'an ophthalmology/ENT instrument listed for professional clinical use. Confirm the exact model, accessories and compatibility before ordering.',
  'Physiotherapy & Rehabilitation':
    'a physiotherapy/rehabilitation product listed for supervised or home use. Confirm the specifications, accessories and instructions before ordering.',
  'Blood Bank Supplies':
    'a blood-bank consumable listed for professional use. Confirm the volume, pack type and sterility details before ordering.',
  Massager:
    'a consumer massage/wellness device (not a medical device) for general relaxation. Confirm included attachments, power requirements and warranty before ordering.',
  'Compression Garments':
    'a compression garment listed for support; confirm the required size, compression level and wear instructions with your clinician before ordering.',
  'Surgical Instruments':
    'a surgical instrument listed for use by trained healthcare professionals in theatres and procedure rooms. Confirm the required size, material and sterilisation instructions before ordering.',
};

const EXTRA_FOCUS = {
  generic:
    'a medical product listed for use by healthcare professionals or suitably instructed home users. Confirm the exact specifications, included accessories and instructions before ordering.',
};

function brandPhrase(name, brandName) {
  const brand = String(brandName || '').trim();
  if (!brand) return '';
  if (/^(generic|non-brand|no brand|n\/?a)$/i.test(brand)) return '';
  if (String(name).toLowerCase().includes(brand.toLowerCase())) return '';
  return ` from ${brand}`;
}

function summarizeSpecs(specs) {
  if (!specs) return '';
  const entries = specs instanceof Map ? [...specs.entries()] : Object.entries(specs);
  const parts = [];
  for (const [rawKey, rawValue] of entries) {
    const key = String(rawKey || '').trim();
    let value = String(rawValue || '').trim();
    if (!key || !value) continue;
    if (/^(price|cost)$/i.test(key)) continue;
    if (/^(certification|certifications|approval|approvals)$/i.test(key)) continue;
    if (/(price on request|contact us for quotation)/i.test(value)) continue;
    value = value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
    if (value.length > 120) value = `${value.slice(0, 117)}...`;
    parts.push(`${key}: ${value}`);
    if (parts.length >= 4) break;
  }
  return parts.join('; ');
}

const NAME_FOCUS = [
  {
    pattern: /(spare|bulb|adapter|adopter)/i,
    focus:
      'a spare part or accessory for the listed equipment. Confirm exact compatibility with your model before ordering.',
  },
  {
    pattern: /\b(ostomy|colostomy|urostomy|ileostomy)\b|(stomahesive|durahesive|sur-?fit|convatec natura)/i,
    focus:
      'an ostomy care product or appliance listed for use with compatible stoma systems. Confirm the required flange size or product variant, compatibility, pack contents and expiry details before ordering.',
  },
  {
    pattern: /(heating pad)/i,
    focus:
      'a heating pad intended for applying local warmth. Follow the product instructions for temperature settings and duration of use, and consult your clinician if you have a medical condition or reduced skin sensation.',
  },
  {
    pattern: /(infrared lamp)/i,
    focus:
      'an infrared lamp intended for local infrared heat application. Follow the product instructions for distance, duration and safety, and consult your clinician if you have a medical condition or reduced skin sensation.',
  },
  {
    pattern: /(nebulizer)/i,
    focus:
      'a nebulizer device or accessory set listed for aerosol therapy as prescribed by a physician. Confirm the included mask or mouthpiece accessories, power/battery requirements and cleaning instructions before ordering.',
  },
  {
    pattern: /(ultrasound transducer)/i,
    focus:
      'an ultrasound transducer for use with compatible ultrasound systems. Confirm compatibility with your system, connector type and probe specifications before ordering.',
  },
  {
    pattern: /(calibration system)/i,
    focus:
      'a calibration system listed for equipment verification and calibration. Confirm compatibility with your equipment model, required accessories and calibration instructions before ordering.',
  },
  {
    pattern: /(disinfect|stabimed)/i,
    focus:
      'a liquid disinfectant product supplied in a 1-litre container. Confirm the intended application area, dilution and contact time, and expiry from the product label and with our team before ordering.',
  },
  {
    pattern: /(tracheostomy)/i,
    focus:
      'a tracheostomy tube listed for use by trained healthcare professionals. Confirm the required size, cuff type, inner cannula details and pack quantity before ordering.',
  },
  {
    pattern: /\bcath(eter)?\b/i,
    focus:
      'a medical catheter or catheter-related product listed for clinical use. Confirm the required type, size or gauge, length, sterility and pack quantity before ordering.',
  },
  {
    pattern: /(bathroom scale|weight scale|digital scale|mechanical scale|body weight and fat analyzer|body composition)/i,
    focus:
      'a weighing scale or body-composition monitor listed for personal weight monitoring. Follow the user manual for placement on a firm flat surface and consistent measurement, and confirm the capacity and power requirements before ordering.',
  },
];

function generateDescription(product) {
  const name = String(product.name || '').trim().replace(/\s+/g, ' ');
  const brandName = typeof product.brand === 'object' && product.brand ? product.brand.name : product.brand;
  const categoryName = typeof product.category === 'object' && product.category ? product.category.name : product.category;
  const nameFocus = NAME_FOCUS.find((rule) => rule.pattern.test(name));
  const focus = nameFocus
    ? nameFocus.focus
    : (CATEGORY_FOCUS[categoryName] || EXTRA_FOCUS.generic);
  const specText = summarizeSpecs(product.specifications);
  const opening = `${name}${brandPhrase(name, brandName)} is ${focus}`;
  const specSentence = specText ? ` Listed product data: ${specText}.` : '';
  const closing = Number(product.price) > 0
    ? ' Ask our team about current price, availability and delivery terms; for bulk or institutional supply, request a written quotation.'
    : ' This item is quote-only; send your requirement for a written quotation.';
  return `${opening}${specSentence}${closing}`;
}

async function invalidateProductCaches(slugs) {
  try {
    const redisCache = require('../src/services/redisCache');
    const client = redisCache.initRedis();
    if (!client) {
      console.warn('Redis not initialised; skip cache invalidation');
      return;
    }
    if (client.status !== 'ready') {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 5000);
        client.once('ready', () => { clearTimeout(timer); resolve(); });
      });
    }
    if (client.status !== 'ready') {
      console.warn('Redis not ready; skip cache invalidation');
      return;
    }
    const slugSet = new Set(slugs);
    const detailKeys = [];
    let cursor = '0';
    do {
      const [next, batch] = await client.scan(cursor, 'MATCH', 'products:detail:*', 'COUNT', 200);
      cursor = next;
      for (const key of batch || []) {
        if ([...slugSet].some((slug) => key.includes(slug))) detailKeys.push(key);
      }
    } while (cursor !== '0');
    for (let i = 0; i < detailKeys.length; i += 100) {
      await client.del(...detailKeys.slice(i, i + 100));
    }
    const listKeys = [];
    cursor = '0';
    do {
      const [next, batch] = await client.scan(cursor, 'MATCH', 'products:list:*', 'COUNT', 200);
      cursor = next;
      if (batch && batch.length) listKeys.push(...batch);
    } while (cursor !== '0');
    for (let i = 0; i < listKeys.length; i += 100) {
      await client.del(...listKeys.slice(i, i + 100));
    }
    console.log(`Cache cleared: ${detailKeys.length} detail key(s), ${listKeys.length} list key(s)`);
    await client.quit();
  } catch (err) {
    console.warn('Cache invalidation skipped:', err.message);
  }
}

function specsEqual(current, target) {
  const currentObj = current instanceof Map ? Object.fromEntries(current.entries()) : (current || {});
  const currentKeys = Object.keys(currentObj);
  const targetKeys = Object.keys(target || {});
  if (currentKeys.length !== targetKeys.length) return false;
  return targetKeys.every((key) => String(currentObj[key]) === String(target[key]));
}

async function main() {
  const apply = process.argv.includes('--apply');
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set (check health-care/backend/.env)');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const products = await Product.find({ isActive: true })
    .populate('category', 'name')
    .populate('brand', 'name')
    .lean();

  const bySlug = new Map(products.map((p) => [p.slug, p]));
  let errors = 0;
  for (const slug of Object.keys(HAND_WRITTEN)) {
    if (!bySlug.has(slug)) {
      console.error(`HAND_WRITTEN slug not found among active products: ${slug}`);
      errors++;
    }
  }

  console.log(`${apply ? 'APPLY' : 'DRY RUN'} — ${products.length} active products scanned`);

  const updates = [];
  for (const product of products) {
    const override = HAND_WRITTEN[product.slug];
    let nextDescription;
    if (override) {
      nextDescription = override.description;
    } else {
      if (!isBoilerplate(product.description)) continue;
      nextDescription = generateDescription(product);
    }

    const update = {};
    if (product.description !== nextDescription) update.description = nextDescription;
    if (override && override.specifications) {
      const current = product.specifications || {};
      if (!specsEqual(current, override.specifications)) {
        update.specifications = new Map(Object.entries(override.specifications));
      }
    }
    if (Object.keys(update).length === 0) continue;
    updates.push({ product, update, mode: override ? 'hand-written' : 'generated' });
  }

  const verbose = process.argv.includes('--verbose');
  const handCount = updates.filter((u) => u.mode === 'hand-written').length;
  const genCount = updates.filter((u) => u.mode === 'generated').length;
  for (const { product, update, mode } of updates) {
    console.log(`  [${mode}] ${product.sku} | ${product.name}`);
    if (update.description) console.log(`     description: ${update.description.length} chars`);
    if (update.specifications) console.log(`     specifications: ${update.specifications.size} fields`);
    if (verbose && update.description) console.log(`     ${update.description}`);
    if (apply) {
      await Product.updateOne({ _id: product._id }, { $set: update }, { runValidators: true });
    }
  }

  console.log('\n--- Summary ---');
  console.log(`Hand-written: ${handCount} | Generated: ${genCount} | Errors: ${errors}`);
  if (!apply) console.log('\nNo changes written. Re-run with --apply to write updates.');
  if (apply && updates.length) {
    await invalidateProductCaches(updates.map((u) => u.product.slug));
  }
  if (errors) process.exitCode = 1;
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Fatal:', err.message);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
