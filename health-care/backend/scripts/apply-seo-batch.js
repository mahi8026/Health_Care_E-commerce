#!/usr/bin/env node
/**
 * Apply SEO title/meta description batches to products WITHOUT changing
 * product names or slugs.
 *
 * Usage:
 *   node scripts/apply-seo-batch.js <csv-file>            # dry run (no writes)
 *   node scripts/apply-seo-batch.js <csv-file> --apply    # write changes
 *
 * CSV must contain: id (or sku/slug), recommended_seo_title,
 * recommended_meta_description (matches files in marketing/06_outputs/seo-titles-meta/).
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Product = require('../src/models/Product');

function parseCsv(text) {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field); field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && cleaned[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0].trim() !== '') rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.length > 1 || row[0].trim() !== '') rows.push(row);
  }
  if (rows.length === 0) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1).map(cols => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = (cols[i] ?? '').trim(); });
    return obj;
  });
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const file = args.find(a => !a.startsWith('--'));
  if (!file) {
    console.error('Usage: node scripts/apply-seo-batch.js <csv-file> [--apply]');
    process.exit(1);
  }
  const csvPath = path.resolve(process.cwd(), file);
  if (!fs.existsSync(csvPath)) {
    console.error('CSV not found:', csvPath);
    process.exit(1);
  }
  const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
  console.log(`${apply ? 'APPLY' : 'DRY RUN'} — ${rows.length} rows from ${csvPath}`);

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set (check health-care/backend/.env)');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);

  let matched = 0, toUpdate = 0, unchanged = 0;
  const errors = [];

  for (const row of rows) {
    const title = row.recommended_seo_title || '';
    const meta = row.recommended_meta_description || '';
    if (!title && !meta) continue;
    if (title.length > 70) { errors.push(`${row.sku}: seoTitle ${title.length} > 70 chars`); continue; }
    if (meta.length > 160) { errors.push(`${row.sku}: metaDescription ${meta.length} > 160 chars`); continue; }

    const query = row.id && mongoose.isValidObjectId(row.id)
      ? { _id: row.id }
      : row.sku ? { sku: row.sku } : { slug: row.slug };
    const existing = await Product.findOne(query).select('_id sku name seoTitle metaDescription').lean();
    if (!existing) {
      errors.push(`NOT FOUND: ${row.sku || row.slug || row.id}`);
      continue;
    }
    matched++;

    const update = {};
    if (title && title !== (existing.seoTitle || '')) update.seoTitle = title;
    if (meta && meta !== (existing.metaDescription || '')) update.metaDescription = meta;
    if (Object.keys(update).length === 0) {
      unchanged++;
      continue;
    }

    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${existing.sku} | ${existing.name}`);
    console.log(`   seoTitle: ${title}`);
    console.log(`   metaDescription: ${meta}`);
    if (apply) {
      await Product.updateOne({ _id: existing._id }, { $set: update }, { runValidators: true });
    }
    toUpdate++;
  }

  console.log('\n--- Summary ---');
  console.log(`Matched: ${matched} | ${apply ? 'Updated' : 'Would update'}: ${toUpdate} | Unchanged: ${unchanged} | Errors: ${errors.length}`);
  if (errors.length) {
    console.log('Errors:');
    errors.forEach(e => console.log('  -', e));
    process.exitCode = 1;
  }
  if (!apply && toUpdate > 0) {
    console.log('\nNo changes were written. Re-run with --apply to write these updates.');
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Fatal:', err.message);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
