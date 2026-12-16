#!/usr/bin/env node
/**
 * Enrich the flagged products with manufacturer-verified specifications and
 * consolidate the duplicate Accu-Chek Active test-strip listing.
 *
 * Sources (checked 16 Dec 2026):
 *  - Tynor Posture Corrector (A-33):
 *    https://www.tynorstore.com/products/posture-corrector
 *    (official Tynor store product data, variants, size chart and description)
 *  - Romsons Tracheostomy Tube Plain (GS 2008):
 *    https://www.romsons.com/productdetail/665afacaf695e25ac64e31af/
 *    (official Romsons product page / catalogue data)
 *  - HEINE mini 3000 direct ophthalmoscope (2.5 V halogen, with handle):
 *    HEINE Master Catalogue 2025 (pp. 34, 42, 149, 159) and HEINE IFU
 *    https://www.heine.com/en/service-support/resources/downloads
 *  - TANITA BF-680W:
 *    Tanita US product page (archived 18 Jan 2026) and official instruction
 *    manual BF-679F / BF-680W (hosted by Tanita US)
 *    https://tanita.com/products/bf-680w-multi-frequency-body-fat-water-monitor-scale
 *  - Accu-Chek Active Test Strips (50 strips):
 *    https://shop.accu-chek.in/product/accu-chek-active-test-strips-pack-of-50s/
 *    https://www.accu-chek.in/meter-systems/active-0
 *
 * Usage:
 *   node scripts/enrich-flagged-products.js            # dry run (no writes)
 *   node scripts/enrich-flagged-products.js --apply    # write changes
 *
 * Never changes product names, slugs, prices or stock. The duplicate generic
 * Accu-Chek test-strip listing is deactivated (not deleted); its old URL is
 * redirected to the canonical 50-strip listing in next.config.mjs.
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Product = require('../src/models/Product');

const UPDATES = [
  {
    slug: 'tynor-posture-corrector-a-33',
    expectedName: 'Tynor Posture Corrector A-33',
    expectedSku: 'TYNOR-POSTURE-CORRECTOR-A-33',
    description: `Tynor Posture Corrector (A-33) is a posture support designed for daily activities and long periods of sitting. It uses a cross-strap design with back splints and adjustable hook-and-loop panels to provide gentle shoulder retraction and support upper-back, shoulder and neck posture. The elastic materials and adjustable straps are intended for a personalised, comfortable fit.

Size guide (measure chest circumference below the underarms):
• Child: 22–28 in (56–71 cm)
• S: 28–34 in (71–86 cm)
• M: 34–40 in (86–102 cm)
• L: 40–46 in (102–117 cm)
• XL: 46–52 in (117–132 cm)
If your measurement is at the upper limit, choose one size larger. Please confirm the required size before ordering.

Key Features:
• Cross-strap design with back splints
• Adjustable hook-and-loop panels and straps
• Lightweight elastic materials
• Available in Grey, sizes S, M, L, XL and Child
• Made in India (Tynor Orthotics Pvt. Ltd., Mohali, Punjab)`,
    specifications: {
      Brand: 'Tynor',
      Model: 'A-33 (Posture Corrector)',
      'Product Type': 'Posture corrector / upper-back posture support',
      Colour: 'Grey',
      'Available Sizes': 'S, M, L, XL, Child',
      'Size Chart (Chest)':
        'Child 22–28 in (56–71 cm); S 28–34 in (71–86 cm); M 34–40 in (86–102 cm); L 40–46 in (102–117 cm); XL 46–52 in (117–132 cm)',
      'Sizing Note':
        'Measure chest circumference below the underarms; choose one size larger if at the upper limit',
      Design: 'Cross-strap design with back splints; broad hook-and-loop panels and adjustable straps',
      Material: 'Elastic materials (composition not specified on official listing)',
      'Approx Unit Weight':
        'Child 0.284 kg; S 0.327 kg; M 0.340 kg; L 0.343 kg; XL 0.354 kg',
      'Variant SKUs':
        'S A33ABZ; M A33BBZ; L A33CBZ; XL A33DBZ; Child A33IBZ',
      'Country of Origin': 'India',
    },
  },
  {
    slug: 'romsons-tracheostomy-tube-plain',
    expectedName: 'Romsons Tracheostomy Tube (Plain)',
    expectedSku: 'ROMSONS-TRACHEOSTOMY-TUBE-PLAIN',
    description: `Romsons Tracheostomy Tube (Plain) — product code GS 2008 — is a plain (uncuffed) tracheostomy tube made of thermosensitive medical-grade PVC. Per Romsons official product data, it is supplied sterile in individual blister packs with a peelable lid and is intended for airway management, including positive-pressure ventilation and access to the lower respiratory tract for airway clearance.

Key Features:
• Plain (uncuffed) tracheostomy tube, product code GS 2008
• Thermosensitive medical-grade PVC construction
• Soft, flexible flange helps fixation
• 15 mm connector rotates 360° for connection to a breathing system
• Supplied with cotton neck tape
• Sterile, individually blister packed with peelable lid

Official sizes: 4.0, 4.5, 5.0, 6.0, 7.0, 7.5, 8.0, 9.0 and 10.0 mm (confirm the required size before ordering).
Packaging per Romsons product data: box of 10 / master box of 100.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS 2008',
      'Product Type': 'Tracheostomy Tube (Plain / uncuffed)',
      Sizes: '4.0, 4.5, 5.0, 6.0, 7.0, 7.5, 8.0, 9.0, 10.0 mm',
      Material: 'Thermosensitive medical-grade PVC',
      Connector: '15 mm connector, rotates 360°',
      Flange: 'Soft, flexible flange',
      Fixation: 'Supplied with cotton neck tape',
      Sterility: 'Sterile, individually blister packed with peelable lid',
      Packaging: 'Box of 10 / Master box of 100',
    },
  },
  {
    slug: 'heine-mini-3000-direct-ophthalmoscope-with-handle-made-in-germany',
    expectedName: 'Heine Mini 3000 Direct Ophthalmoscope with Handle (Made in Germany)',
    expectedSku: 'HEINE-MINI-3000-DIRECT-OPHTHALMOSCOPE-WITH-HANDLE',
    description: `HEINE mini 3000 direct ophthalmoscope with mini 3000 battery handle — a compact pocket ophthalmoscope made in Germany. This listing corresponds to the 2.5 V halogen version (uses HEINE XHL xenon halogen spare bulb #106 / X-001.88.106), not the LED version.

Key Features (per HEINE catalogue and IFU):
• 18 lenses ranging from -20 D to +20 D
• 5 apertures: fixation star with grey filter, large spot, small spot, hemispot and red-free filter
• Compact two-part design: instrument head and mini 3000 battery handle
• Mini 3000 battery handle with threaded metal connector, attachment clip and integrated on/off switch
• Handle uses 2 × AA (IEC LR6) dry batteries
• Made in Germany

Please confirm the version, included accessories and bulb type before ordering. Spare bulbs are listed separately.`,
    specifications: {
      Brand: 'HEINE',
      Model: 'mini 3000 (direct ophthalmoscope)',
      'Product Type': 'Direct ophthalmoscope (pocket)',
      Version: 'Halogen, 2.5 V (uses HEINE XHL bulb #106 / X-001.88.106)',
      'Lens Range': '-20 D to +20 D',
      Lenses: '18 lenses (18 diopter steps)',
      Apertures:
        '5 apertures: fixation star with grey filter, large spot, small spot, hemispot, red-free filter',
      Handle: 'HEINE mini 3000 2.5 V battery handle',
      'Power Supply': '2 × AA (IEC LR6) dry batteries via handle',
      'Handle Features':
        'Threaded metal connector; attachment clip with integrated on/off switch',
      Construction: 'Instrument head and handle in two parts',
      'Spare Bulb': 'HEINE XHL 2.5 V xenon halogen bulb #106 (X-001.88.106)',
      'Country of Origin': 'Germany',
    },
  },
  {
    slug: 'tanita-bf-680w-multi-frequency-body-fatwater-monitor-scale',
    expectedName: 'TANITA BF-680W Multi-Frequency Body Fat/Water Monitor Scale',
    expectedSku: 'TANITA-BF-680W-MULTI-FREQUENCY-BODY-FATWATER-MONIT',
    description: `TANITA BF-680W is a body fat/water monitor scale that measures weight, body fat percentage and total body water percentage using foot-to-foot bioelectrical impedance analysis (BIA). Per the Tanita instruction manual, it is intended for home use only and is not intended for professional use in hospitals or other medical facilities.

Key Features (per Tanita instruction manual):
• Measures weight, body fat percentage and total body water percentage
• Adult and Child (ages 7–17) settings; Male/Female selection; Adult Athlete mode
• 2 personal memories plus Guest mode and Weight-Only key
• Healthy Range Indicator for body fat percentage
• Weight mode switch: kg / lb / st-lb
• Auto shut-down function
• Maximum capacity 136 kg (300 lb); weight increments 0.1 kg (0.2 lb)

Safety notes from the manufacturer: persons with implanted electronic medical devices such as a pacemaker should not use the body fat monitor feature. The body fat monitor function is not intended for pregnant women, professional athletes or bodybuilders.

Please read the instruction manual supplied with the unit before use.`,
    specifications: {
      Brand: 'Tanita',
      Model: 'BF-680W',
      'Product Type': 'Body fat/water monitor scale',
      'Measurement Method': 'Bioelectrical Impedance Analysis (BIA), foot-to-foot',
      Measurements: 'Weight, body fat percentage, total body water percentage',
      'Maximum Weight Capacity': '136 kg (300 lb / 21 st 6 lb)',
      'Weight Increment': '0.1 kg (0.2 lb)',
      'Body Fat Increment': '0.1%',
      'Total Body Water Increment': '0.5%',
      'User Memory': '2 personal memories plus Guest mode',
      Modes: 'Adult; Child (7–17 years); Male/Female; Adult Athlete',
      'Power Supply': '4 × AA batteries (per instruction manual)',
      'Measuring Current': '50 kHz, 500 μA',
      'Dimensions (per Tanita US listing)': '13 × 12 × 1.2 in',
      Material: 'Plastic',
      'Intended Use': 'Home use only; not for professional use in hospitals or medical facilities',
      'Country of Origin': 'Japan',
    },
  },
  {
    slug: 'accu-chek-active-test-strips-50pc',
    expectedName: 'Accu-Chek Active Test Strips 50/Pc',
    expectedSku: 'ACCU-CHEK-ACTIVE-TEST-STRIPS-50PC',
    description: `Accu-Chek Active Test Strips (50 strips per pack) are for use with the Accu-Chek Active blood glucose meter. Each pack contains 50 test strips in a vial. The strips are stable until the expiry date printed on the vial, even after opening, provided the vial is kept tightly closed after each strip is removed.

Key Features (per Accu-Chek India official product information):
• Pack of 50 test strips
• For use with the Accu-Chek Active blood glucose meter
• Blood sample volume: 1–2 μL
• Results in about 5 seconds with the Accu-Chek Active meter
• Fulfils ISO 15197:2013 accuracy requirements
• Manufactured by Roche Diagnostics GmbH, Germany

Store and use according to the package insert. Confirm meter compatibility and expiry date before use.`,
    specifications: {
      Brand: 'Accu-Chek (Roche)',
      Model: 'Active',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '50 test strips per pack',
      Compatibility: 'Accu-Chek Active blood glucose meter',
      'Sample Volume': '1–2 μL',
      'Result Time': 'About 5 seconds (with Accu-Chek Active meter)',
      'Accuracy Standard': 'ISO 15197:2013',
      'Shelf Life':
        'Until expiry date printed on vial, even after opening; keep vial tightly closed after each strip is removed',
      Manufacturer: 'Roche Diagnostics GmbH, Germany',
      'Country of Origin': 'Germany',
    },
  },
  {
    slug: 'accu-chek-active-blood-glucose-test-strips',
    expectedName: 'Accu-Chek Active Blood Glucose Test Strips',
    expectedSku: 'ACCU-CHEK-ACTIVE-BLOOD-GLUCOSE-TEST-STRIPS',
    duplicateOfSlug: 'accu-chek-active-test-strips-50pc',
    isActive: false,
    description:
      'Duplicate Accu-Chek Active test-strip listing — consolidated into the canonical 50-strip product (Accu-Chek Active Test Strips 50/Pc, SKU ACCU-CHEK-ACTIVE-TEST-STRIPS-50PC). This listing is hidden and its URL redirects to the canonical product page.',
  },
];

function isSameValue(a, b) {
  if (a && typeof a === 'object' && typeof a.get === 'function') {
    a = Object.fromEntries(a.entries());
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

async function main() {
  const apply = process.argv.includes('--apply');
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set (check health-care/backend/.env)');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`${apply ? 'APPLY' : 'DRY RUN'} — ${UPDATES.length} flagged products`);

  let errors = 0;
  for (const entry of UPDATES) {
    const existing = await Product.findOne({ slug: entry.slug });
    if (!existing) {
      console.error(`NOT FOUND: ${entry.slug}`);
      errors++;
      continue;
    }
    if (existing.name !== entry.expectedName || existing.sku !== entry.expectedSku) {
      console.error(
        `MISMATCH for ${entry.slug}: found name="${existing.name}" sku="${existing.sku}", expected name="${entry.expectedName}" sku="${entry.expectedSku}"`
      );
      errors++;
      continue;
    }

    const update = {};
    if (existing.description !== entry.description) update.description = entry.description;

    if (entry.specifications) {
      const currentSpecs = existing.specifications && typeof existing.specifications === 'object'
        ? Object.fromEntries(
            existing.specifications instanceof Map
              ? existing.specifications.entries()
              : Object.entries(existing.specifications)
          )
        : {};
      if (JSON.stringify(currentSpecs) !== JSON.stringify(entry.specifications)) {
        update.specifications = new Map(Object.entries(entry.specifications));
      }
    }

    if (entry.isActive !== undefined && existing.isActive !== entry.isActive) {
      update.isActive = entry.isActive;
    }

    if (Object.keys(update).length === 0) {
      console.log(`UNCHANGED ${existing.sku} | ${existing.name}`);
      continue;
    }

    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${existing.sku} | ${existing.name}`);
    for (const key of Object.keys(update)) {
      if (key === 'specifications') {
        console.log(`   specifications: ${Object.keys(entry.specifications).length} fields`);
      } else if (key === 'description') {
        console.log(`   description: ${entry.description.length} chars`);
      } else {
        console.log(`   ${key}: ${update[key]}`);
      }
    }

    if (apply) {
      // $set only touches the fields above — name, slug, price and stock stay untouched.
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
