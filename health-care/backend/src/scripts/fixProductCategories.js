#!/usr/bin/env node
/**
 * Product category audit & repair for MediportBD.
 *
 * Applies the verified SKU -> category mapping for products that were
 * previously filed under the wrong category, activates the categories that
 * hold live products, deactivates the empty duplicate "Physiotherapy
 * Equipment" category, and recalculates every Category.productCount from
 * active products.
 *
 * Safe to run repeatedly: products already in their target category are
 * skipped, category state changes are only applied when needed, and counts
 * are only written when they differ from the live count.
 *
 * Usage (from health-care/backend):
 *   node src/scripts/fixProductCategories.js            # dry run (default)
 *   node src/scripts/fixProductCategories.js --apply    # write changes
 *   npm run fix:categories -- --apply
 *
 * After --apply, clear the API cache:
 *   node clear-product-cache.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');

const APPLY = process.argv.includes('--apply');
const SHOW_HELP = process.argv.includes('--help') || process.argv.includes('-h');

// Authoritative product assignments, grouped by destination category.
const PRODUCTS_BY_TARGET = {
  'Diabetes Care': [
    // Blood glucose meters, test strips and lancets previously in Diagnostic Equipment
    'BH-LMPD-BGS-50',
    'CNTR-PLUS-BGM',
    'CNTR-PLUS-STRIP-50',
    'MDRN-BGS-25',
    'MDRN-LANC-31G-100',
    'MDRN-BGM-EXCEL',
  ],
  'Hospital Machines': [
    // Surgical headlamp grouped with surgical lighting
    '01514079',
  ],
  'Consumables': [
    // Disposable syringes
    'JMI-SYR-10ML',
    'JMI-SYR-1ML',
    'JMI-SYR-3ML',
    // Suction and urinary catheters
    'ROMSONS-CLOSE-SUCK-CATH',
    'ROMSONS-SUPRA-CATH-PLUS-GS-1006S',
    // Vacuum blood collection tubes (not laboratory reagents)
    'SEC-RED-CLOT-3ML',
    'SEC-RED-CLOT-5ML',
    'SEC-ESR-LONG-5ML',
    'SEC-ESR-SHORT-2ML',
    'SEC-GEL-CLOT-3ML',
    'SEC-GEL-CLOT-5ML',
    'SEC-K3EDTA-3ML',
    'SEC-K3EDTA-5ML',
    'SEC-PT-2.7ML',
  ],
  'Respiratory Equipment': [
    // Nebulizers and nebulizer sets
    'BEURER-IH50-PORTABLE-MESH-NEBULIZER',
    'BSMI-NEB-HOSPYNEB',
    'BEURER-IH-18-NEBULIZER',
    'BEURER-IH-21-NEBULIZER',
    'BEURER-IH-26-NEBULIZER',
    'BEURER-IH-55-MESH-NEBULIZER',
    'BEURER-IH-60-RECHARGEABLE-PORTABLE-COMPRESSOR-NEBU',
    'CON-CONTECNEM0',
    'MICROLIFE-NEB-200-COMPRESSOR-NEBULIZER-MACHINE',
    'MC-ME-MMD-0001',
    'MC-ME-OMR-7036',
    'ROMSONS-AERO-MIST-NEBULIZER-SET',
    'ROSSMAX-NB500-HEAVY-DUTY-PISTON-NEBULIZER',
    'ROSSMAX-NB80-COMPACT-PISTON-NEBULIZER',
    'ROSSMAX-NC200-PORTABLE-MESH-NEBULIZER',
    'ROSSMAX-NE100-PISTON-NEBULIZER',
    'MC-ME-ROS-0001',
    'ROSSMAX-NL100-PISTON-NEBULIZER',
    'CON-TABLETOPNE',
    'MC-ME-YUW-0001',
    // Anaesthesia breathing circuit and tracheostomy tubes
    'ROMSONS-ROMO-VENTE-BAIN-CIRCUIT-ADULT',
    'ROMSONS-TRACHEOSTOMY-TUBE-CUFFED',
    'ROMSONS-TRACHEOSTOMY-TUBE-PLAIN',
    // CPAP / BiPAP therapy machines
    'MC-HM-YUW-0002',
    'MC-HM-YUW-0001',
  ],
  'Surgical & Wound Care': [
    // Ostomy skin barrier, crepe bandage and colostomy bag
    'CONVATEC-DURAHESIVE-SUR-FIT-NATURA-MOLDABLE-CONVEX',
    'TYNOCREPE-COTTON-CREPE-BANDAGE',
    'ROMSONS-COLO-BAG',
  ],
  'Medical Supplies': [
    // Underpads and adult diapers
    'DIGNITY-MATTEY-UNDERPADS-60X90CM',
    'ROMSONS-DIGNITY-ADULT-DIAPERS-GS-8405',
    'ROMSONS-MAJESTY-ADULT-DIAPERS',
  ],
  'IV & Infusion Therapy': [
    // Micro burette set, three-way stopcock and CVP manometer
    'JMS-MICRO-BURETTE-SET',
    'ROMSONS-BI-VALVE-3-WAY-STOP-COCK',
    'ROMSONS-CVP-MANOMETER-GS-3008',
  ],
  'Diagnostic Equipment': [
    // BP monitor adapter and Rossmax BP monitor calibration system
    'MICROLIFE-6V-AC-ADAPTER-AD-1024C',
    'CALPRO-ROSSMAX-MOBILE-CALIBRATION-SYSTEM',
  ],
  'PPE & Safety': [
    // Surface disinfectant
    'STABIMED-FRESH-1L',
  ],
  'Physiotherapy & Rehabilitation': [
    // Heating pads and exercise gel ball
    'TYNOR-HEATING-PAD-EXTRA-LARGE',
    'TYNOR-HEATING-PAD-REGULAR',
    'UM-EGB-I08-UNI',
    'IRIS-ELEC-HEATPAD',
  ],
  'Mobility Aids': [
    // Crutches, walking sticks, walker boots and cast shoe
    'TYNOR-AUXILIARY-CRUTCH-PAIR-L-21',
    'TYNOR-ELBOW-CRUTCH-L-13',
    'TYNOR-WALKING-STICK-L-07',
    'TYNOR-WALKING-STICK-QUADRA-L-36',
    'TYNOR-WALKER-BOOT-CHILD-D-32',
    'TYNOR-WALKER-BOOT-AIR-LONG-D-51',
    'TYNOR-WALKER-BOOT-AIR-SHORT-D-52',
    'TYNOR-CAST-SHOE-C-08',
  ],
  'Massager': [
    // Body massager and massage guns
    'MC-CO-NON-0002',
    '59371455',
    'LM-130',
  ],
  'Baby & Mom Care': [
    // Infant mucus extractor, manual breast pumps and umbilical cord clamp
    'ROMSONS-MUCUS-EXTRACTOR-INFANT-WITHOUT-FILTER',
    '01452064',
    '03307679',
    'ROMSONS-UMBILICAL-CORD-CLAMP-GS-5084',
  ],
  'Diagnostic Devices': [
    // Fingertip pulse oximeters consolidated with the existing oximeter listing
    'CON-CONTECCMS5',
    'CON-CONTECCMS5-2',
    'JMP-PULSEOX-500D',
    'JMP-PULSEOX-SPA30',
  ],
};

const ACTIVATE_CATEGORIES = ['PPE & Safety', 'Mobility Aids'];
const DEACTIVATE_EMPTY_CATEGORIES = ['Physiotherapy Equipment'];

function buildTargetMap() {
  const map = new Map();
  for (const [target, skus] of Object.entries(PRODUCTS_BY_TARGET)) {
    for (const sku of skus) {
      if (map.has(sku)) {
        throw new Error(`Duplicate SKU in category mapping: ${sku}`);
      }
      map.set(sku, target);
    }
  }
  return map;
}

function printHelp() {
  console.log(`Usage: node src/scripts/fixProductCategories.js [--apply]

Without --apply the script only reports what would change.
With --apply it writes a backup to the OS temp directory, updates product
categories, category activation state and Category.productCount, then exits.

After applying, run: node clear-product-cache.js`);
}

async function main() {
  if (SHOW_HELP) {
    printHelp();
    return;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  const targetBySku = buildTargetMap();

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 });

  try {
    const categories = await Category.find({}).lean();
    const categoryById = new Map(categories.map((c) => [String(c._id), c]));
    const categoryByName = new Map(categories.map((c) => [c.name, c]));

    for (const target of new Set(targetBySku.values())) {
      if (!categoryByName.has(target)) {
        throw new Error(`Target category not found: ${target}`);
      }
    }
    for (const name of [...ACTIVATE_CATEGORIES, ...DEACTIVATE_EMPTY_CATEGORIES]) {
      if (!categoryByName.has(name)) {
        throw new Error(`Category not found: ${name}`);
      }
    }

    const skus = [...targetBySku.keys()];
    const products = await Product.find({ sku: { $in: skus } })
      .select('_id sku name category isActive')
      .lean();
    const productBySku = new Map(products.map((p) => [p.sku, p]));

    const missingSkus = skus.filter((sku) => !productBySku.has(sku));
    const moves = [];
    for (const [sku, target] of targetBySku) {
      const product = productBySku.get(sku);
      if (!product) {
        continue;
      }
      const current = categoryById.get(String(product.category))?.name || '<MISSING>';
      if (current !== target) {
        moves.push({
          id: product._id,
          sku,
          name: product.name,
          from: current,
          to: target,
          targetId: categoryByName.get(target)._id,
        });
      }
    }

    // Guard: never deactivate a category that still has active products.
    const deactivatePlan = [];
    for (const name of DEACTIVATE_EMPTY_CATEGORIES) {
      const category = categoryByName.get(name);
      const activeProducts = await Product.countDocuments({ category: category._id, isActive: true });
      if (activeProducts > 0) {
        throw new Error(`Refusing to deactivate "${name}": it still has ${activeProducts} active product(s)`);
      }
      if (category.isActive) {
        deactivatePlan.push(category);
      }
    }

    const activatePlan = ACTIVATE_CATEGORIES
      .map((name) => categoryByName.get(name))
      .filter((category) => !category.isActive);

    const activeCounts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countByCategoryId = new Map(activeCounts.map((row) => [String(row._id), row.count]));
    const countPlan = categories
      .map((category) => ({
        category,
        actual: countByCategoryId.get(String(category._id)) || 0,
      }))
      .filter(({ category, actual }) => (category.productCount || 0) !== actual);

    console.log(`Products mapped: ${skus.length}`);
    if (missingSkus.length) {
      console.warn(`Warning: ${missingSkus.length} SKU(s) not found and skipped: ${missingSkus.join(', ')}`);
    }
    console.log(`Product moves needed: ${moves.length}`);
    for (const move of moves) {
      console.log(`  - ${move.name} (${move.sku}): ${move.from} -> ${move.to}`);
    }

    console.log(`Categories to activate: ${activatePlan.length}`);
    for (const category of activatePlan) {
      console.log(`  - ${category.name}`);
    }
    console.log(`Empty categories to deactivate: ${deactivatePlan.length}`);
    for (const category of deactivatePlan) {
      console.log(`  - ${category.name}`);
    }
    console.log(`Category counts to correct: ${countPlan.length}`);
    for (const { category, actual } of countPlan) {
      console.log(`  - ${category.name}: ${category.productCount || 0} -> ${actual}`);
    }

    if (!APPLY) {
      console.log('\nDry run complete. No changes written. Re-run with --apply to apply.');
      return;
    }

    if (!moves.length && !activatePlan.length && !deactivatePlan.length && !countPlan.length) {
      console.log('\nAlready up to date. No changes written.');
      return;
    }

    const backupPath = path.join(os.tmpdir(), `hc-category-fix-backup-${Date.now()}.json`);
    const affectedIds = new Set(moves.map((move) => String(move.id)));
    fs.writeFileSync(
      backupPath,
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          products: products
            .filter((product) => affectedIds.has(String(product._id)))
            .map((product) => ({
              _id: String(product._id),
              sku: product.sku,
              name: product.name,
              categoryId: String(product.category),
              categoryName: categoryById.get(String(product.category))?.name || null,
            })),
          categories: categories.map((category) => ({
            _id: String(category._id),
            name: category.name,
            isActive: category.isActive,
            productCount: category.productCount || 0,
          })),
        },
        null,
        2
      )
    );
    console.log(`\nBackup written: ${backupPath}`);

    for (const category of activatePlan) {
      await Category.updateOne({ _id: category._id }, { $set: { isActive: true } });
    }
    for (const category of deactivatePlan) {
      await Category.updateOne({ _id: category._id }, { $set: { isActive: false } });
    }

    const movesByTarget = new Map();
    for (const move of moves) {
      const ids = movesByTarget.get(move.to) || [];
      ids.push(move.id);
      movesByTarget.set(move.to, ids);
    }
    let moved = 0;
    for (const [target, ids] of movesByTarget) {
      const result = await Product.updateMany(
        { _id: { $in: ids } },
        { $set: { category: categoryByName.get(target)._id } }
      );
      moved += result.modifiedCount || 0;
    }

    for (const { category, actual } of countPlan) {
      await Category.updateOne({ _id: category._id }, { $set: { productCount: actual } });
    }

    console.log(
      `Applied: ${moved} product(s) moved, ${activatePlan.length} activated, ` +
      `${deactivatePlan.length} deactivated, ${countPlan.length} category count(s) corrected.`
    );
    console.log('Next: run "node clear-product-cache.js" to invalidate Redis caches.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error('Category repair failed:', error.message);
  process.exitCode = 1;
});
