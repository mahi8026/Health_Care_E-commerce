#!/usr/bin/env node
/**
 * Apply verified hero product descriptions (and verified specs where missing)
 * for high-impression / thin-listing products.
 *
 * Sources used (checked 16 Dec 2026):
 *  - Romsons Epidural Catheter Kit (GS-2026): official Romsons product data
 *    https://www.romsons.com/productdetail/665afacaf695e25ac64e31af/ (API catalogue)
 *  - Accu-Chek Guide Blood Glucose Test Strips (50): Accu-Chek India official shop
 *    https://shop.accu-chek.in/product/accu-chek-guide-50s-test-strips-2/
 *  - Accu-Chek Instant S Blood Glucose Test Meter: official Accu-Chek India page
 *    https://www.accu-chek.in/meter-systems/instant-s
 *  - 3M Littmann Classic III: official Littmann product page
 *    https://www.littmann.com/en-us/home/classic-iii-stethoscope/
 *  - Human Diagnostics reagent specs: live product data (CE IVD, ISO 13485/9001,
 *    pack sizes, storage and shelf-life fields already in DB)
 *  - Other consumer/consumable listings: live product data only; unverified
 *    details are left for confirmation on the pack label/with our team.
 *
 * Usage:
 *   node scripts/apply-hero-descriptions.js            # dry run
 *   node scripts/apply-hero-descriptions.js --apply    # write changes
 *
 * Never changes product names, slugs, prices or stock.
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Product = require('../src/models/Product');

const reagentDescription = ({ name, code, pack, storage, material }) =>
  `${name} (Code ${code}) is a clinical chemistry reagent from Human Diagnostics, Germany, supplied as ${pack}. The product data lists CE IVD, ISO 13485 and ISO 9001 certification details, a shelf life of 18–24 months and a 1-year manufacturer warranty.

Storage: ${storage}.
${material ? `\n${material}\n` : ''}
Confirm the reagent method, open-vial stability and analyzer application parameters from the package insert before ordering. For laboratory quantities, ask our team for a quotation.`;

const UPDATES = [
  {
    slug: 'romsons-epidural-catheter-kit-epi-kit-gs-2026',
    expectedName: 'Romsons Epidural Catheter Kit (EPI KIT) GS-2026',
    expectedSku: 'ROMSONS-EPIDURAL-CATHETER-KIT-EPI-KIT-GS-2026',
    description: `Romsons Epidural Catheter Kit (EPI Kit) GS-2026 is a sterile, single-use epidural kit from Romsons, supplied individually in a blister tray and box. Per Romsons official product data, it is listed for continuous epidural anaesthesia and pain therapy procedures and is available in 16G and 18G needle sizes.

Kit contents (per Romsons official product data):
• Epidural/Tuohy needle with depth markings
• Epidural catheter with closed round tip and three lateral eyes
• Loss-of-resistance (LOR) syringe
• Threading assist guide
• Detachable twist-lock connector
• 0.2 micron fluid filter
• Sterile, individually packed in a blister tray and boxed

Packaging: Box of 1 / master box of 50 (per Romsons product data).
Confirm the required needle gauge, exact kit contents and sterility details on the pack label before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-2026',
      'Product Type': 'Epidural catheter kit (EPI kit)',
      'Needle Sizes': '16G, 18G',
      'Kit Contents':
        'Tuohy/epidural needle; epidural catheter (closed round tip, three lateral eyes); LOR syringe; threading assist guide; detachable connector; 0.2 micron filter',
      Sterility: 'Sterile, individually packed in blister tray and boxed',
      Packaging: 'Box of 1 / Master box of 50',
    },
  },
  {
    slug: '6x6-duoderm-extra-thin-hydrocolloid-dressing',
    expectedName: '6X6 Duoderm Extra Thin Hydrocolloid Dressing',
    expectedSku: '6X6-DUODERM-EXTRA-THIN-HYDROCOLLOID-DRESSING',
    description: `ConvaTec DuoDERM Extra Thin is a thin hydrocolloid dressing listed in a 6 × 6 cm size. It is used in wound-care settings where a low-profile hydrocolloid dressing is selected by the clinician according to the individual wound and facility protocol.

The current listing does not state the pack configuration (single dressing or box), product code or expiry details. Confirm these details with our team before ordering, and follow the manufacturer's dressing instructions and local wound-care protocol.`,
    specifications: {
      Brand: 'ConvaTec',
      'Product Type': 'Hydrocolloid wound dressing (extra thin)',
      Size: '6 × 6 cm',
      'Pack Configuration': 'Confirm single dressing vs box before ordering',
      Storage: "Follow the manufacturer's label",
    },
  },
  {
    slug: '4x4-duoderm-extra-thin-hydrocolloid-dressing',
    expectedName: '4X4 Duoderm Extra Thin Hydrocolloid Dressing',
    expectedSku: '4X4-DUODERM-EXTRA-THIN-HYDROCOLLOID-DRESSING',
    description: `ConvaTec DuoDERM Extra Thin is a thin hydrocolloid dressing listed in a 4 × 4 cm size. It is used in wound-care settings where a low-profile hydrocolloid dressing is selected by the clinician according to the individual wound and facility protocol.

The current listing does not state the pack configuration (single dressing or box), product code or expiry details. Confirm these details with our team before ordering, and follow the manufacturer's dressing instructions and local wound-care protocol.`,
    specifications: {
      Brand: 'ConvaTec',
      'Product Type': 'Hydrocolloid wound dressing (extra thin)',
      Size: '4 × 4 cm',
      'Pack Configuration': 'Confirm single dressing vs box before ordering',
      Storage: "Follow the manufacturer's label",
    },
  },
  {
    slug: 'jms-infusion-set',
    expectedName: 'JMS Infusion Set',
    expectedSku: 'JMS-INFUSION-SET',
    description: `JMS Infusion Set is a single-use IV administration set from JMS for routine fluid and medication administration in hospitals, clinics and other healthcare settings. The set connects an IV container to a patient's IV access line and includes a drip chamber and tubing.

Details such as tubing length, needle gauge, spike type, filter and DEHP-free status are not stated in the current listing. Confirm these from the pack label and with our team before ordering, including for bulk quantities.`,
    specifications: {
      Brand: 'JMS',
      'Product Type': 'IV administration set (single-use)',
    },
  },
  {
    slug: 'accu-chek-guide-blood-glucose-test-strips-50pc',
    expectedName: 'Accu-Chek Guide Blood Glucose Test Strips 50/Pc',
    expectedSku: 'ACCU-CHEK-GUIDE-BLOOD-GLUCOSE-TEST-STRIPS-50PC',
    description: `Accu-Chek Guide Blood Glucose Test Strips are for use with the Accu-Chek Guide blood glucose meter. Each pack contains 50 test strips in a spill-resistant oval vial designed to make it easy to remove one strip at a time.

Key features (per Accu-Chek India product information):
• Easy-edge dosing: apply a small blood drop anywhere along the edge of the strip
• Test result in less than 4 seconds with the Accu-Chek Guide system
• No manual coding required (automatic coding)
• The Accu-Chek Guide system fulfils ISO 15197:2013 / EN ISO 15197:2015 accuracy requirements
• 50 strips per pack
• Manufactured at Roche Diabetes Care, Inc., USA (manufacturer: Roche Diagnostics GmbH, Germany)

Use only with the compatible Accu-Chek Guide meter and follow the vial and package insert instructions. Confirm the expiry date and pack condition before use.`,
    specifications: {
      Brand: 'Accu-Chek (Roche)',
      Model: 'Guide',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '50 test strips per pack',
      Compatibility: 'Accu-Chek Guide blood glucose meter',
      'Result Time': 'Less than 4 seconds (with Accu-Chek Guide system)',
      'Accuracy Standard': 'ISO 15197:2013 / EN ISO 15197:2015',
      Coding: 'Automatic; no manual coding required',
      Vial: 'Spill-resistant oval vial',
      Manufacturer: 'Roche Diagnostics GmbH, Germany',
      'Manufactured at': 'Roche Diabetes Care, Inc., Indianapolis, USA',
      'Country of Origin': 'United States',
    },
  },
  {
    slug: 'alcohol-pad-100pcs',
    expectedName: 'Alcohol Pad 100pcs',
    expectedSku: 'ALC-PAD-100',
    description: `Alcohol Pad 100 pcs is a box of individually foil-wrapped, single-use prep pads containing 70% isopropyl alcohol. They are intended for skin preparation before injections or capillary blood sampling and for cleaning small surfaces or equipment.

The box contains 100 individually wrapped pads. Product data lists the pads as sterile alcohol prep pads with CE certification. For external use only; follow the pack directions, allow the skin to dry and discard each pad after a single use.

Confirm pack details and suitability for your specific use before ordering. For clinic, pharmacy or bulk quantities, message our team for a quotation.`,
  },
  {
    slug: 'glucose-liquicolor-complete-kit',
    expectedName: 'Glucose liquicolor Complete Kit',
    expectedSku: 'HN1101',
    description: reagentDescription({
      name: 'Glucose liquicolor Complete Kit',
      code: 'HN1101',
      pack: '4 × 100 ml (400 tests)',
      storage: '2–8°C (refrigerated)',
    }),
  },
  {
    slug: 'glucose-liquicolor-reagent-btl',
    expectedName: 'Glucose liquicolor Reagent Btl.',
    expectedSku: 'HN1105',
    description: reagentDescription({
      name: 'Glucose liquicolor Reagent Btl.',
      code: 'HN1105',
      pack: '1000 ml (1000 tests)',
      storage: '2–8°C (refrigerated)',
    }),
  },
  {
    slug: 'calcium-liquicolor-complete-kit',
    expectedName: 'Calcium liquicolor Complete Kit',
    expectedSku: 'HN1801',
    description: reagentDescription({
      name: 'Calcium liquicolor Complete Kit',
      code: 'HN1801',
      pack: '2 × 100 ml (200 tests)',
      storage: '15–25°C (room temperature)',
    }),
  },
  {
    slug: 'cholesterol-liquicolor-complete-kit',
    expectedName: 'Cholesterol liquicolor Complete Kit',
    expectedSku: 'HN1301',
    description: reagentDescription({
      name: 'Cholesterol liquicolor Complete Kit',
      code: 'HN1301',
      pack: '4 × 30 ml (120 tests)',
      storage: '2–8°C (refrigerated)',
    }),
  },
  {
    slug: 'hemoglobin-liquicolor',
    expectedName: 'Hemoglobin liquicolor',
    expectedSku: 'HN3001',
    description: reagentDescription({
      name: 'Hemoglobin liquicolor',
      code: 'HN3001',
      pack: '10 × 500 ml (1000 tests)',
      storage: '15–25°C (room temperature)',
    }),
  },
  {
    slug: 'imtec-ana-lia-xl',
    expectedName: 'Imtec ANA-LIA XL',
    expectedSku: 'HN1021',
    description: `Imtec ANA-LIA XL (Code HN1021) is a line immunoassay (LIA) test kit from Human Diagnostics, Germany, supplied as 24 tests. The product data lists storage at 2–8°C (refrigerated), a shelf life of 18–24 months, CE IVD / ISO 13485 / ISO 9001 certification details and a 1-year manufacturer warranty.

Confirm the exact antigen profile, required equipment and analyzer/reader compatibility from the package insert for your laboratory setup before ordering. For institutional quantities, ask our team for a quotation.`,
  },
  {
    slug: 'relax-spin-tone-body-massager',
    expectedName: 'Relax & Spin Tone Body Massager',
    expectedSku: 'MC-CO-NON-0002',
    description: `Relax & Spin Tone Body Massager is a compact handheld body massager intended for general body massage and relaxation at home. The product listing describes interchangeable massage heads and adjustable speed settings.

This is a consumer wellness device, not a medical device and not a substitute for medical treatment. Included attachments, power/charging method and warranty terms should be confirmed with our team before ordering.`,
    specifications: {
      'Product Type': 'Handheld body massager (consumer wellness device)',
      Use: 'General body massage and relaxation',
      Attachments: 'Interchangeable massage heads (confirm included items)',
      'Speed Settings': 'Adjustable speeds (confirm settings)',
    },
  },
  {
    slug: 'nittonova-fascia-massage-gun-lm-130-with-9-multi-head-attachment',
    expectedName: 'Fascia Massage Gun LM-130 With 9 Multi-Head Attachment',
    expectedSku: 'LM-130',
    description: `NittoNova LM-130 is a percussion-style fascia massage gun for post-exercise muscle relaxation and general body massage at home or at the gym. The product data lists 6 adjustable speed settings, 9 interchangeable massage heads, a 1200 mAh battery, 24 W rated power (5 V / 1 A), a 364 g net weight and an ABS body. A charging cable is included.

It is a consumer wellness device and not a substitute for medical advice or treatment. Confirm charging details, included accessories and warranty terms with our team before ordering.`,
  },
  {
    slug: 'nichipore-surgical-tape-25mm-x-6m-12-rolls',
    expectedName: 'Nichipore Surgical Tape 25mm X 6m (12 Rolls)',
    expectedSku: 'MED-N25-001',
    description: `Nichipore Surgical Tape (25 mm × 6 m) from Nichiban is supplied in a box of 12 rolls. It is listed as a CE-marked surgical tape for securing dressings, tubing and devices in hospitals, clinics and dressing rooms.

Confirm the tape material/type, expiry date and batch details from the box label before ordering. For bulk or recurring supply, message our team for availability and a quotation.`,
    specifications: {
      Brand: 'Nichiban',
      Size: '25mm x 6m',
      'Per box': '12',
      Certification: 'CE',
    },
  },
  {
    slug: 'romsons-colo-bag',
    expectedName: 'Romsons Colo Bag',
    expectedSku: 'ROMSONS-COLO-BAG',
    description: `Romsons Colo Bag is a colostomy care bag from Romsons listed for stool collection after colostomy. The current product data does not state the bag type (drainable or closed), capacity, adhesive/wafer or coupling details, or pack contents.

Please confirm the exact Romsons variant you need with our team before ordering, especially for repeat or bulk supply.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Colostomy care bag',
    },
  },
  {
    slug: 'gowell-blueidea-neck-massager-pillow-bld118',
    expectedName: 'Blueidea Neck Massager Pillow BLD118',
    expectedSku: '39719019',
    description: `Blueidea BLD-118 is a rechargeable neck massager pillow with a U-shaped design that wraps around the neck and shoulders. It is intended for relaxation of tired neck and shoulder muscles during everyday use at home, in the office or while travelling.

The product data lists a compact, portable design and a 1-year manufacturer warranty. It is a consumer wellness device, not a medical device; confirm charging details, modes and included accessories with our team before ordering.`,
  },
  {
    slug: 'accu-chek-instant-s-blood-glucose-test-meter',
    expectedName: 'Accu-Chek Instant S Blood Glucose Test Meter',
    expectedSku: 'ACCU-CHEK-INSTANT-S-BLOOD-GLUCOSE-TEST-METER',
    description: `Accu-Chek Instant S is a hand-held blood glucose meter for use with Accu-Chek Instant test strips. It is designed for simple everyday blood glucose testing without setup: insert a strip, apply a small blood sample and read the result on the display.

Key features (per Accu-Chek India product information):
• Results in less than 4 seconds
• Target range indicator and one-button navigation
• Stores at least 720 blood glucose results, with 7, 30 and 90-day averages viewable on the meter
• Test strip compatibility: Accu-Chek Instant test strips
• Dimensions: 77.1 × 48.6 × 15.3 mm; weight approx. 40 g (with batteries)
• USB micro-B interface

Test strips and lancing device are listed separately — confirm box contents and included accessories with our team before ordering. Follow the user manual and your doctor's guidance for testing.`,
    specifications: {
      Brand: 'Accu-Chek (Roche)',
      Model: 'Instant S',
      'Product Type': 'Blood glucose meter (hand-held)',
      'Test Strip Compatibility': 'Accu-Chek Instant test strips',
      'Result Time': 'Less than 4 seconds',
      Memory: 'Stores at least 720 blood glucose results; 7/30/90-day averages viewable on meter',
      Features: 'Target range indicator; one-button navigation; no setup required',
      Dimensions: '77.1 × 48.6 × 15.3 mm',
      Weight: 'Approx. 40 g (with batteries)',
      Interface: 'USB micro-B',
      'Lancing Device Compatibility': 'Accu-Chek Softclix (listed separately)',
    },
  },
  {
    slug: '3m-littmann-classic-iii-stethoscope-blackgrey',
    expectedName: '3M Littmann Classic III Stethoscope (Black/Grey)',
    expectedSku: 'MC-ME-MLI-0002',
    description: `3M Littmann Classic III Stethoscope (Black/Grey) is a clinical stethoscope for general physical assessment and auscultation. It uses Littmann tunable diaphragm technology: light pressure on the chestpiece helps you hear low-frequency sounds, while firmer pressure helps you hear higher-frequency sounds.

The Black/Grey colour option is listed here. Confirm box contents and warranty terms with our team before ordering, and follow the user manual for use and care.`,
    specifications: {
      Brand: '3M Littmann',
      Model: 'Classic III',
      'Product Type': 'Clinical stethoscope',
      Colour: 'Black/Grey',
      'Chestpiece Technology': 'Tunable diaphragm (adjust pressure for low or higher frequency sounds)',
    },
  },
];

function specsEqual(existing, next) {
  if (!existing) return false;
  const current = existing instanceof Map ? Object.fromEntries(existing.entries()) : existing;
  return JSON.stringify(current) === JSON.stringify(next);
}

async function main() {
  const apply = process.argv.includes('--apply');
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set (check health-care/backend/.env)');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`${apply ? 'APPLY' : 'DRY RUN'} — ${UPDATES.length} hero product descriptions`);

  let errors = 0;
  for (const entry of UPDATES) {
    const existing = await Product.findOne({ slug: entry.slug });
    if (!existing) {
      console.error(`NOT FOUND: ${entry.slug}`);
      errors++;
      continue;
    }
    if (existing.name !== entry.expectedName || existing.sku !== entry.expectedSku) {
      console.error(`MISMATCH for ${entry.slug}: found "${existing.name}" / "${existing.sku}"`);
      errors++;
      continue;
    }

    const update = {};
    if (existing.description !== entry.description) update.description = entry.description;
    if (entry.specifications && !specsEqual(existing.specifications, entry.specifications)) {
      update.specifications = new Map(Object.entries(entry.specifications));
    }
    if (Object.keys(update).length === 0) {
      console.log(`UNCHANGED ${existing.sku} | ${existing.name}`);
      continue;
    }

    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${existing.sku} | ${existing.name}`);
    if (update.description) console.log(`   description: ${entry.description.length} chars`);
    if (update.specifications) console.log(`   specifications: ${Object.keys(entry.specifications).length} fields`);
    if (apply) {
      await Product.updateOne({ _id: existing._id }, { $set: update }, { runValidators: true });
    }
  }

  console.log('\n--- Summary ---');
  console.log(`Processed: ${UPDATES.length} | Errors: ${errors}`);
  if (!apply) console.log('\nNo changes written. Re-run with --apply to write updates.');
  if (errors) process.exitCode = 1;
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Fatal:', err.message);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
