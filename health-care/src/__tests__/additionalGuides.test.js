/**
 * Approved December 2026 buying guides + Accu-Chek duplicate consolidation.
 *
 * These pin the published guide registry wiring (unique slugs, resolving
 * related links, dated price snapshots and claims-safe wording) and the
 * 301 redirect from the duplicate generic Accu-Chek test-strip URL to the
 * canonical 50-strip listing.
 */
import fs from 'fs';
import path from 'path';
import { GUIDES, getGuideBySlug } from '@/config/guides';
import { ADDITIONAL_GUIDES } from '@/config/guidesAdditional';

const EXPECTED_SLUGS = [
  'nebulizer-price-bangladesh-2026',
  'lab-reagent-price-guide-bangladesh',
  'blood-pressure-monitor-price-bangladesh-2026',
  'clinic-consumables-checklist-bangladesh',
];

const flattenGuide = (guide) =>
  [
    guide.title,
    guide.metaTitle,
    guide.metaDescription,
    guide.excerpt,
    guide.quickAnswer,
    ...guide.sections.flatMap((section) => [
      section.heading,
      ...(section.paragraphs || []),
      ...(section.bullets || []),
      ...(section.table ? section.table.rows.flat() : []),
    ]),
    ...guide.faqs.flatMap((faq) => [faq.q, faq.a]),
  ].join('\n');

describe('Approved December 2026 buying guides', () => {
  it('registers all four approved guides with unique, resolvable slugs', () => {
    const allSlugs = GUIDES.map((guide) => guide.slug);
    expect(new Set(allSlugs).size).toBe(allSlugs.length);
    expect(ADDITIONAL_GUIDES.map((guide) => guide.slug)).toEqual(EXPECTED_SLUGS);
    for (const slug of EXPECTED_SLUGS) {
      expect(getGuideBySlug(slug)).toBeTruthy();
    }
  });

  it('every related guide referenced by the new guides exists', () => {
    for (const guide of ADDITIONAL_GUIDES) {
      expect(guide.sections.length).toBeGreaterThan(0);
      expect(guide.faqs.length).toBeGreaterThan(0);
      expect(guide.metaDescription.length).toBeLessThanOrEqual(160);
      for (const related of guide.relatedGuides || []) {
        expect(getGuideBySlug(related)).toBeTruthy();
      }
    }
  });

  it('keeps dated price snapshots and claims-safe delivery wording', () => {
    const text = ADDITIONAL_GUIDES.map(flattenGuide).join('\n');
    expect(text).toContain('15 Dec 2026');
    expect(text).toContain('Cold-chain delivery is not currently offered');
    expect(text).not.toMatch(/nationwide delivery/i);
    expect(text).not.toMatch(/cold[- ]chain delivery (is )?(now )?available/i);
    expect(text).not.toMatch(/Gowell/i);
  });

  it('redirects the duplicate Accu-Chek test-strip URL to the canonical 50-strip product', () => {
    const config = fs.readFileSync(path.join(process.cwd(), 'next.config.mjs'), 'utf8');
    expect(config).toContain("source: '/products/accu-chek-active-blood-glucose-test-strips'");
    expect(config).toContain("destination: '/products/accu-chek-active-test-strips-50pc'");
    expect(config).toContain('statusCode: 301');
  });
});
