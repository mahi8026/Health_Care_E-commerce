#!/usr/bin/env node
/**
 * Batch 2 product description cleanup:
 *  - Removes remaining "Healthway" references and unsupported health claims
 *    (blood circulation / fat reduction etc.) from live listings.
 *  - Replaces generic boilerplate on high-impression products with specific,
 *    claims-safe descriptions using product data and verified manufacturer data.
 *
 * Verified sources (checked 16 Dec 2026):
 *  - Romsons Bi-Valve (GS-3040), Romsons Dignity GS-8405, Romsons Mattey
 *    underpads, Romsons Vein-O-Line range: official Romsons product data.
 *  - Accu-Chek Active 25-strip and Instant 25-strip packs: Accu-Chek India
 *    official shop product pages.
 *  - All other products: facts from the current product data only; unstated
 *    details are explicitly marked for confirmation before ordering.
 *
 * Usage:
 *   node scripts/apply-batch2-descriptions.js            # dry run
 *   node scripts/apply-batch2-descriptions.js --apply    # write + clear Redis cache
 *
 * Never changes product names, slugs, prices or stock.
 */

const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Product = require('../src/models/Product');

const UPDATES = [
  {
    slug: 'um-knee-support-comfort-adjustable-knee-pain-relief-m-f-02',
    expectedSku: 'UM-KSC-F02-M',
    description: `United Medicare UM Knee Support Comfort (F-02, size M) is an adjustable neoprene knee support designed to provide compression and support around the knee. It has a slip-on design and an adjustable fit, and is listed in Black, size M.

Knee supports do not replace medical advice or treatment. Confirm sizing, wear instructions and care from the product label, and ask your doctor or physiotherapist whether this support is suitable for your condition.`,
  },
  {
    slug: 'gowell-hijama-cupping-therapy-32-set',
    expectedSku: '01459606',
    description: `Baoyi Hijama Cupping Therapy Set (model BY-3213) is a 32-piece cupping set supplied with glass and plastic cups and a manual suction pump. It is listed for whole-body cupping use, and the product data includes a 1-year manufacturer warranty.

Cupping is a traditional wellness practice and not a substitute for medical diagnosis or treatment. Read the instructions before use, use appropriate hygiene and avoid applying cups to broken, irritated or infected skin. Confirm the exact kit contents and suitability with our team before ordering.`,
  },
  {
    slug: 'pcl-bubble-type-anti-decubitus-mattress',
    expectedSku: 'MC-ME-PCL-0001',
    description: `PCL Bubble Type Anti-Decubitus Mattress is a bubble-type alternating-pressure air mattress listed for bedridden patient support. The product listing describes a bubble-cell surface, an adjustable pump and quiet operation for home and hospital care.

The current product data does not list dimensions, pump specifications, weight capacity, power requirements or warranty. Confirm these details with our team before ordering, and follow the manufacturer's instructions and the care team's pressure-injury prevention protocol.`,
    specifications: {
      Brand: 'PCL',
      'Product Type': 'Anti-decubitus bubble air mattress',
      Use: 'Bedridden patient support (confirm with care team)',
      Pump: 'Adjustable pump (confirm specifications)',
      Warranty: 'Confirm with our team',
    },
  },
  {
    slug: 'tynor-cervical-collar-with-support-b-02',
    expectedSku: 'MC-CO-TYN-0005',
    description: `Tynor Cervical Collar with Support B-02 is a soft cervical collar from Tynor designed to support the neck and limit movement. The product listing describes a high-density foam construction with breathable ventilation.

Confirm the required size, wear schedule and care instructions with your doctor or physiotherapist, and check the product label before use. For clinic or bulk orders, ask our team for availability and a quotation.`,
    specifications: {
      Brand: 'Tynor',
      Model: 'B-02',
      'Product Type': 'Soft cervical collar',
      Material: 'High-density foam with breathable ventilation',
      Use: 'Neck support (confirm size and wear with clinician)',
    },
  },
  {
    slug: 'rossmax-v3-suction-unit',
    expectedSku: 'MC-HM-ROS-0001',
    description: `Rossmax V3 Suction Unit is a portable medical suction unit from Rossmax listed for airway clearance and clinical suction use. It is intended for use by trained healthcare professionals in hospitals, clinics and home-care settings.

The current product data does not list vacuum pressure, flow rate, collection bottle capacity, power/battery details or included accessories. Confirm these specifications, suction settings and training requirements before ordering.`,
    specifications: {
      Brand: 'Rossmax',
      Model: 'V3',
      'Product Type': 'Portable medical suction unit',
      Use: 'Airway clearance / clinical suction (trained users)',
      Specifications: 'Confirm vacuum/flow/bottle/accessories with our team',
    },
  },
  {
    slug: 'rossmax-am30-bubble-type-anti-decubitus-mattress',
    expectedSku: 'MC-ME-ROS-0002',
    description: `Rossmax AM30 Bubble Type Anti-Decubitus Mattress is a bubble-cell alternating-pressure air mattress from Rossmax listed for bedridden patient support to help redistribute pressure. The listing describes an easy-to-set-up design with a quiet pump.

Dimensions, weight capacity, pump specifications, power requirements and warranty are not listed in the current product data. Confirm these details with our team before ordering and follow the manufacturer's instructions and the care team's pressure-injury prevention protocol.`,
    specifications: {
      Brand: 'Rossmax',
      Model: 'AM30',
      'Product Type': 'Anti-decubitus bubble air mattress',
      Pump: 'Quiet pump (confirm specifications)',
      Warranty: 'Confirm with our team',
    },
  },
  {
    slug: 'jms-surgical-tape-50mm-x-9m-6-rolls',
    expectedSku: 'MC-ME-JMS-0002',
    description: `JMS Surgical Tape 50 mm × 9 m is supplied in boxes of 6 rolls for securing dressings and medical devices. It is listed for use in hospitals, clinics, dressing rooms and home-care settings.

Confirm the tape material/type, expiry date, pack condition and suitability for your application from the box label before ordering. For bulk supply, message our team for availability and a quotation.`,
    specifications: {
      Brand: 'JMS',
      Size: '50mm x 9m',
      'Per box': '6 rolls',
    },
  },
  {
    slug: 'jms-medi-tape-25mm-12-rolls',
    expectedSku: 'MC-ME-JMS-0001',
    description: `JMS Medi-Tape 25 mm is supplied in packs of 12 rolls for routine medical taping and securing dressings or devices. It is listed for use in hospitals, clinics, pharmacies and home-care settings.

Confirm the tape material/type, exact roll length, expiry date and pack condition from the label before ordering. For bulk or recurring supply, message our team for availability and a quotation.`,
    specifications: {
      Brand: 'JMS',
      Width: '25 mm',
      Pack: '12 rolls',
    },
  },
  {
    slug: 'pcl-care-ac-301-blood-glucose-test-strips-100pcs',
    expectedSku: 'MC-ME-PCL-0002',
    description: `PCL Care AC-301 Blood Glucose Test Strips are supplied in a pack of 100 strips for use with compatible PCL Care AC-301 blood glucose monitoring systems. Always confirm that the strip matches your glucose meter model before use.

The current listing does not include detailed specifications, sample volume, result time, storage range or expiry information. Confirm compatibility, storage instructions and expiry date from the vial/package insert before ordering or use.`,
    specifications: {
      Brand: 'PCL',
      Model: 'AC-301',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '100 strips',
      Compatibility: 'Confirm meter model before ordering',
    },
  },
  {
    slug: 'yuwell-yh-680b-breathcare-iii-auto-cpap',
    expectedSku: 'MC-HM-YUW-0002',
    description: `Yuwell YH-680B Breathcare III Auto CPAP is an automatic CPAP therapy device from Yuwell listed for home CPAP therapy. The product description states that it provides automatic pressure adjustment, quiet operation and breathing detection.

CPAP therapy should be set up and monitored under medical supervision. The current listing does not state mask/tubing inclusion, pressure range, humidifier details or warranty—request a written quotation and confirm the required accessories, settings and after-sales support before ordering.`,
    specifications: {
      Brand: 'Yuwell',
      Model: 'YH-680B Breathcare III',
      'Product Type': 'Auto CPAP machine',
      Mode: 'Automatic pressure adjustment',
      Use: 'Home CPAP therapy (under medical supervision)',
    },
  },
  {
    slug: 'yuwell-yh-830-bipap-gen-2-with-humidifier',
    expectedSku: 'MC-HM-YUW-0001',
    description: `Yuwell YH-830 BiPAP Gen 2 with Humidifier is a bilevel positive airway pressure device from Yuwell for home respiratory support. The product description lists separate inhale/exhale pressure control and a built-in humidifier.

BiPAP therapy must be prescribed and configured by a qualified clinician. The current listing does not state pressure range, mask/tubing inclusion or warranty—request a quotation and confirm included accessories, settings and after-sales support before ordering.`,
    specifications: {
      Brand: 'Yuwell',
      Model: 'YH-830 BiPAP Gen 2',
      'Product Type': 'Bilevel positive airway pressure device',
      Humidifier: 'Built-in humidifier',
      Use: 'Home respiratory support (under medical supervision)',
    },
  },
  {
    slug: 'dignity-mattey-underpads-60x90cm',
    expectedSku: 'DIGNITY-MATTEY-UNDERPADS-60X90CM',
    description: `Romsons Mattey Underpads (60 × 90 cm) are disposable absorbent underpads from Romsons for protecting beds, mattresses and other surfaces in incontinence, post-operative and home-care use. Per Romsons product data, the Mattey underpad has a 5-layer absorbent core, a soft non-woven top sheet, a PE back sheet and self-releasing silicone adhesive edges to help keep the pad in place.

Confirm the pack quantity and size variant before ordering. For hospital, clinic or home-care bulk supply, message our team for availability and a quotation.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'Disposable absorbent underpad',
      Size: '60 × 90 cm',
      Absorbency: '5-layer absorbent core (per Romsons product data)',
      'Top Sheet': 'Soft non-woven top sheet',
      Backing: 'PE back sheet',
      Fixation: 'Self-releasing silicone adhesive edges',
      'Pack Quantity': 'Confirm pack size before ordering',
    },
  },
  {
    slug: 'romsons-bi-valve-3-way-stop-cock',
    expectedSku: 'ROMSONS-BI-VALVE-3-WAY-STOP-COCK',
    description: `Romsons Bi-Valve 3-Way Stop Cock is a sterile, single-use three-way stopcock from Romsons listed for pressure infusion and invasive blood pressure monitoring. Per Romsons product data, it is made from clear polycarbonate with a lipid-resistant design, two female luer-lock ports and one male luer-lock port with a rotating nut, and is supplied sterile in an individual blister pack.

Specifications (per Romsons product data):
• Residual volume: ≤0.20 ml
• Pressure rating: 5 bar
• Ports: two female luer lock + one male luer lock with rotating nut
• Packaging: sterile, individually packed in blister; box of 50 / master box of 1000

Confirm the required port configuration and pack quantity before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-3040',
      'Product Type': '3-way stopcock (lipid-resistant)',
      Material: 'Clear polycarbonate',
      Ports: '2 female luer lock + 1 male luer lock with rotating nut',
      'Residual Volume': '≤0.20 ml',
      'Pressure Rating': '5 bar',
      Sterility: 'Sterile, individually packed in blister pack',
      Packaging: 'Box of 50 / Master box of 1000',
    },
  },
  {
    slug: 'microlife-mt1981-digital-thermometer',
    expectedSku: 'MICROLIFE-MT1981-DIGITAL-THERMOMETER',
    description: `Microlife MT1981 is a digital thermometer from Microlife for temperature measurement. Digital thermometers are commonly used for home and clinical temperature checks; follow the user manual for the correct measurement method and cleaning instructions.

The current listing does not state measurement time, memory, waterproof rating, battery type or included accessories. Confirm these specifications and the current included items with our team before ordering.`,
    specifications: {
      Brand: 'Microlife',
      Model: 'MT1981',
      'Product Type': 'Digital thermometer',
    },
  },
  {
    slug: 'romsons-vein-o-line-extension-set',
    expectedSku: 'ROMSONS-VEIN-O-LINE-EXTENSION-SET',
    description: `Romsons Vein-O-Line Extension Set is a sterile, single-use IV extension line from Romsons. The Romsons Vein-O-Line range includes low-pressure, large-bore extension lines in multiple lengths and configurations, including sets with an integrated 3-way stopcock.

Because the current listing does not specify the exact length, prime volume, connector type or pack size, confirm the required variant with our team before ordering. For hospitals, OT stores and clinics, bulk supply is available on request.`,
    specifications: {
      Brand: 'Romsons',
      'Product Type': 'IV extension line (low-pressure, large-bore)',
      Variant: 'Confirm length, connector type and pack size',
      Sterility: 'Sterile, single-use (per Romsons Vein-O-Line range data)',
    },
  },
  {
    slug: 'romsons-dignity-adult-diapers-gs-8405',
    expectedSku: 'ROMSONS-DIGNITY-ADULT-DIAPERS-GS-8405',
    description: `Romsons Dignity Adult Diapers GS-8405 are disposable tape-style adult diapers from Romsons, listed for moderate to heavy urinary and faecal incontinence in men and women. Per Romsons product data for the Dignity Premium GS-8405 range, features include a hypoallergenic top sheet, dual core padding, a super-absorbent core, barrier leg cuffs, re-sealable tapes and an ADL (Acquisition Distribution Layer) for rapid fluid dispersion.

Romsons lists GS-8405 in sizes M, L and XL with different waist ranges and pack sizes. Confirm the required size and pack quantity with our team before ordering.`,
    specifications: {
      Brand: 'Romsons',
      'Product Code': 'GS-8405',
      'Product Type': 'Adult diapers (disposable, tape-style)',
      Sizes: 'M, L, XL (confirm size and pack variant)',
      'Waist Size (M)': '28–45 in (71–114 cm)',
      'Waist Size (L)': '38–54 in (96–137 cm)',
      'Waist Size (XL)': '48–57 in (122–145 cm)',
    },
  },
  ...[
    { slug: 'vasofix-iv-cannula-18g', sku: 'VASOFIX-IV-CANNULA-18G', gauge: '18G' },
    { slug: 'vasofix-iv-cannula-20g', sku: 'VASOFIX-IV-CANNULA-20G', gauge: '20G' },
    { slug: 'vasofix-iv-cannula-24g', sku: 'VASOFIX-IV-CANNULA-24G', gauge: '24G' },
  ].map(({ slug, sku, gauge }) => ({
    slug,
    expectedSku: sku,
    description: `Vasofix IV Cannula ${gauge} from B.Braun is a single-use peripheral IV cannula for venous access in hospitals, clinics and emergency care. Always select the gauge according to the patient's need and facility protocol.

The current listing does not state flow rate, colour code, length, radiopacity or packaging details. Confirm these from the product label and with our team before ordering.`,
    specifications: {
      Brand: 'B. Braun',
      'Product Type': 'Peripheral IV cannula (single-use)',
      Gauge: gauge,
      Details: 'Confirm length, flow rate and packaging from pack label',
    },
  })),
  ...[
    { slug: 'b-braun-spinocan-spinal-needle-18g', sku: 'B-BRAUN-SPINOCAN-SPINAL-NEEDLE-18G', gauge: '18G' },
    { slug: 'b-braun-spinocan-spinal-needle-23g', sku: 'B-BRAUN-SPINOCAN-SPINAL-NEEDLE-23G', gauge: '23G' },
  ].map(({ slug, sku, gauge }) => ({
    slug,
    expectedSku: sku,
    description: `B.Braun Spinocan Spinal Needle ${gauge} is a single-use spinal needle from B.Braun used in spinal anaesthesia and lumbar puncture procedures by trained clinicians. Confirm the required gauge, length and needle-tip design for your procedure.

The current listing does not specify length, tip design, stylet details or packaging. Confirm these from the pack label and with our team before ordering.`,
    specifications: {
      Brand: 'B. Braun',
      'Product Type': 'Spinal needle (single-use)',
      Gauge: gauge,
      Details: 'Confirm length, tip design and packaging from pack label',
    },
  })),
  {
    slug: 'jms-blood-transfusion-set',
    expectedSku: 'JMS-BLOOD-TRANSFUSION-SET',
    description: `JMS Blood Transfusion Set is a single-use administration set from JMS for transfusion of blood and blood components. It includes a drip chamber, tubing and a blood filter; confirm the filter and connector specifications on the pack label.

The current listing does not state filter pore size, tubing length, needle gauge, priming volume or DEHP-free status. Confirm these details with our team before ordering.`,
    specifications: {
      Brand: 'JMS',
      'Product Type': 'Blood transfusion administration set (single-use)',
      Use: 'Transfusion of blood and blood components',
      Details: 'Confirm filter pore size, tubing and gauge from pack label',
    },
  },
  {
    slug: 'jms-micro-burette-set',
    expectedSku: 'JMS-MICRO-BURETTE-SET',
    description: `JMS Micro Burette Set is a single-use IV administration set with a graduated micro-burette chamber for measured fluid delivery, commonly used for paediatric or fluid-restricted infusions. Confirm the chamber volume, tubing length, filter and needle/cannula connection details on the pack label.

The current listing does not state burette volume, graduation, priming volume, filter or DEHP-free details. Confirm these specifications and the required variant with our team before ordering.`,
    specifications: {
      Brand: 'JMS',
      'Product Type': 'Micro-burette IV administration set (single-use)',
      Use: 'Measured fluid delivery',
      Details: 'Confirm volume, filter and gauge from pack label',
    },
  },
  {
    slug: 'accu-chek-active-blood-glucose-test-strip-25-pcs',
    expectedSku: 'ACCU-CHEK-ACTIVE-BLOOD-GLUCOSE-TEST-STRIP-25-PCS',
    description: `Accu-Chek Active Blood Glucose Test Strips (25 strips per pack) are for use with the Accu-Chek Active blood glucose meter. Each pack contains 25 test strips in a vial; the strips are stable until the expiry date printed on the vial, even after opening, provided the vial is kept tightly closed after each strip is removed.

Key features (per Accu-Chek India product information):
• Pack of 25 test strips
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
      'Pack Size': '25 test strips per pack',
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
    slug: 'accu-chek-instant-blood-glucose-test-strips-25pc',
    expectedSku: 'ACCU-CHEK-INSTANT-BLOOD-GLUCOSE-TEST-STRIPS-25PC',
    description: `Accu-Chek Instant Blood Glucose Test Strips (25 strips per pack) are for use with the Accu-Chek Instant and Accu-Chek Instant S blood glucose meters. Each pack contains 25 test strips; keep the vial closed after removing a strip.

Key features (per Accu-Chek India product information):
• Pack of 25 test strips
• For use with Accu-Chek Instant and Accu-Chek Instant S meters
• Easy-edge dosing: apply a small blood drop anywhere on the wide yellow edge of the strip
• Suitable for capillary, venous, arterial and neonatal blood samples (per product information)
• No manual coding required with compatible meters
• Manufactured at Roche Diabetes Care, Inc., USA (manufacturer: Roche Diagnostics GmbH, Germany)

Confirm meter compatibility and expiry date before use. These strips are not interchangeable with other Accu-Chek meter systems.`,
    specifications: {
      Brand: 'Accu-Chek (Roche)',
      Model: 'Instant',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '25 test strips per pack',
      Compatibility: 'Accu-Chek Instant and Accu-Chek Instant S meters',
      'Dosing': 'Easy-edge blood dosing (wide yellow edge)',
      'Coding': 'No manual coding required with compatible meters',
      Manufacturer: 'Roche Diagnostics GmbH, Germany',
      'Manufactured at': 'Roche Diabetes Care, Inc., USA',
      'Country of Origin': 'United States',
    },
  },
  {
    slug: 'microlife-neb-200-compressor-nebulizer-machine',
    expectedSku: 'MICROLIFE-NEB-200-COMPRESSOR-NEBULIZER-MACHINE',
    description: `Microlife NEB 200 is a compressor nebulizer machine from Microlife for aerosol therapy at home and in clinics. It uses compressor-driven jet nebulization to convert prescribed liquid medication into an aerosol for inhalation; always use as prescribed by a physician.

The current listing does not specify particle size, nebulization rate, sound level, included masks/tubing or warranty. Confirm the full accessories list and specifications with our team before ordering.`,
    specifications: {
      Brand: 'Microlife',
      Model: 'NEB 200',
      'Product Type': 'Compressor nebulizer machine',
      Use: 'Aerosol therapy (as prescribed)',
      Accessories: 'Confirm included masks/tubing with our team',
    },
  },
  {
    slug: 'omnitest-plus-glucose-test-strip-50-strips',
    expectedSku: 'OMNITEST-PLUS-GLUCOSE-TEST-STRIP-50-STRIPS',
    description: `Omnitest Plus Glucose Test Strips (50 strips) from B.Braun are for use with compatible Omnitest Plus blood glucose meters. Confirm your meter model before use; test strips are not interchangeable between different glucose meter systems.

The current listing does not state sample volume, result time, storage range or expiry details. Follow the vial/package insert and confirm compatibility and expiry before ordering or use.`,
    specifications: {
      Brand: 'B. Braun',
      Model: 'Omnitest Plus',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '50 strips',
      Compatibility: 'Compatible Omnitest Plus meter (confirm model)',
    },
  },
  {
    slug: 'accu-chek-performa-blood-glucose-test-strips-100pc',
    expectedSku: 'ACCU-CHEK-PERFORMA-BLOOD-GLUCOSE-TEST-STRIPS-100PC',
    description: `Accu-Chek Performa Blood Glucose Test Strips (100 strips) are for use with the Accu-Chek Performa blood glucose meter. Confirm your meter model before use; test strips are not interchangeable between different Accu-Chek systems.

The current listing does not state sample volume, result time, storage range or expiry details. Follow the vial/package insert and confirm compatibility and expiry before ordering or use.`,
    specifications: {
      Brand: 'Accu-Chek (Roche)',
      Model: 'Performa',
      'Product Type': 'Blood glucose test strips',
      'Pack Size': '100 test strips per pack',
      Compatibility: 'Accu-Chek Performa blood glucose meter (confirm model)',
    },
  },
  {
    slug: 'rossmax-z1-digital-blood-pressure-monitor',
    expectedSku: 'ROSSMAX-Z1-DIGITAL-BLOOD-PRESSURE-MONITOR',
    description: `Rossmax Z1 is an automatic upper-arm blood pressure monitor from Rossmax for home blood pressure monitoring. It displays systolic and diastolic blood pressure along with pulse rate; follow the user manual for correct cuff placement and measurement timing.

The current listing does not state cuff size, memory capacity, power/battery details or warranty. Confirm these specifications with our team before ordering. Home readings support monitoring and do not replace a doctor's diagnosis or treatment advice.`,
    specifications: {
      Brand: 'Rossmax',
      Model: 'Z1',
      'Product Type': 'Automatic upper-arm blood pressure monitor',
      Use: 'Home blood pressure monitoring',
      Details: 'Confirm cuff size, memory and warranty with our team',
    },
  },
  {
    slug: 'rossmax-gb-series-aneroid-sphygmomanometer-with-stethoscope',
    expectedSku: 'ROSSMAX-GB-SERIES-ANEROID-SPHYGMOMANOMETER-WITH-ST',
    description: `Rossmax GB Series Aneroid Sphygmomanometer with Stethoscope is a manual blood pressure measuring kit from Rossmax for use by trained healthcare professionals and suitably instructed home users. The kit includes an aneroid sphygmomanometer and a stethoscope.

The current listing does not state cuff size, pressure range, bladder/valve details or warranty. Confirm the required cuff size and included components with our team before ordering. Follow the user manual for proper technique and calibration checks.`,
    specifications: {
      Brand: 'Rossmax',
      'Product Type': 'Manual aneroid sphygmomanometer with stethoscope',
      Use: 'Manual blood pressure measurement',
      Details: 'Confirm cuff size, pressure range and warranty',
    },
  },
];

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
    const detailKeys = [];
    let cursor = '0';
    do {
      const [next, batch] = await client.scan(cursor, 'MATCH', 'products:detail:*', 'COUNT', 200);
      cursor = next;
      for (const key of batch || []) {
        if (slugs.some((slug) => key.includes(slug))) detailKeys.push(key);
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

async function main() {
  const apply = process.argv.includes('--apply');
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set (check health-care/backend/.env)');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`${apply ? 'APPLY' : 'DRY RUN'} — ${UPDATES.length} batch-2 product descriptions`);

  let errors = 0;
  const updatedSlugs = [];
  for (const entry of UPDATES) {
    const existing = await Product.findOne({ slug: entry.slug });
    if (!existing) {
      console.error(`NOT FOUND: ${entry.slug}`);
      errors++;
      continue;
    }
    if (existing.sku !== entry.expectedSku) {
      console.error(`MISMATCH for ${entry.slug}: found "${existing.sku}", expected "${entry.expectedSku}"`);
      errors++;
      continue;
    }

    const update = {};
    if (existing.description !== entry.description) update.description = entry.description;
    if (entry.specifications) {
      const current = existing.specifications instanceof Map
        ? Object.fromEntries(existing.specifications.entries())
        : (existing.specifications || {});
      if (JSON.stringify(current) !== JSON.stringify(entry.specifications)) {
        update.specifications = new Map(Object.entries(entry.specifications));
      }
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
      updatedSlugs.push(entry.slug);
    }
  }

  console.log('\n--- Summary ---');
  console.log(`Processed: ${UPDATES.length} | Errors: ${errors}`);
  if (!apply) console.log('\nNo changes written. Re-run with --apply to write updates.');
  if (apply && updatedSlugs.length) {
    await invalidateProductCaches(updatedSlugs);
  }
  if (errors) process.exitCode = 1;
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Fatal:', err.message);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
