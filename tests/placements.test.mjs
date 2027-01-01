// Visit placements: server scheduling (api/_placements.js) and the app's
// validation/ordering rules (lib/placementRules.ts). Run: npm test
// (Node 22.18+ runs the .ts imports directly by stripping types.)

import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePlacements } from '../api/_placements.js';
import { cleanPlacements, orderFeatured, visiblePlacements } from '../lib/placementRules.ts';
import { shortAddress } from '../lib/shortAddress.ts';

const at = iso => new Date(iso);
const spot = (id, startsAt, endsAt, extra = {}) =>
  ({ placementId: id, businessId: 'comedy-center', startsAt, endsAt, ...extra });

// ─── Server: scheduling on the Eastern calendar ───────────────────

test('nothing configured → no placements', () => {
  const r = resolvePlacements([], [], at('2027-02-10T12:00:00Z'));
  assert.equal(r.spotlight, null);
  assert.deepEqual(r.featured, []);
});

test('spotlight starts at midnight Eastern, not UTC', () => {
  const s = [spot('feb', '2027-02-01', '2027-02-28')];
  // 11:59 pm Jan 31 Eastern (EST, UTC-5)
  assert.equal(resolvePlacements(s, [], at('2027-02-01T04:59:00Z')).spotlight, null);
  assert.equal(resolvePlacements(s, [], at('2027-02-01T05:00:00Z')).spotlight.placementId, 'feb');
});

test('spotlight runs through its last Eastern day, then expires', () => {
  const s = [spot('feb', '2027-02-01', '2027-02-28')];
  const last = resolvePlacements(s, [], at('2027-03-01T04:59:00Z'));
  assert.equal(last.spotlight.placementId, 'feb');
  assert.equal(last.spotlight.expiresAt, '2027-03-01T05:00:00.000Z');
  assert.equal(resolvePlacements(s, [], at('2027-03-01T05:00:00Z')).spotlight, null);
});

test('expiresAt follows daylight saving time', () => {
  // Mar 14 2027 is the DST switch; the day after ends at 04:00 UTC (EDT).
  const s = [spot('mar', '2027-03-01', '2027-03-14')];
  assert.equal(resolvePlacements(s, [], at('2027-03-10T12:00:00Z')).spotlight.expiresAt, '2027-03-15T04:00:00.000Z');
});

test('future and disabled placements are not sent', () => {
  const s = [spot('next', '2027-03-01', '2027-03-31'), spot('off', '2027-02-01', '2027-02-28', { enabled: false })];
  const r = resolvePlacements(s, [], at('2027-02-10T12:00:00Z'));
  assert.equal(r.spotlight, null);
});

test('overlapping spotlights: later start wins, overlap reported', () => {
  const s = [spot('feb', '2027-02-01', '2027-02-28'), spot('late-feb', '2027-02-20', '2027-03-10', { businessId: 'fenton-history' })];
  const early = resolvePlacements(s, [], at('2027-02-10T12:00:00Z'));
  assert.equal(early.spotlight.placementId, 'feb');
  assert.equal(early.overlaps.length, 1);
  assert.equal(resolvePlacements(s, [], at('2027-02-21T12:00:00Z')).spotlight.placementId, 'late-feb');
});

test('a business both Featured and Spotlight shows once, as Featured', () => {
  const s = [spot('feb', '2027-02-01', '2027-02-28')];
  const f = [{ placementId: 'paid', businessId: 'comedy-center', startsAt: '2027-02-01', endsAt: '2027-02-28' }];
  const r = resolvePlacements(s, f, at('2027-02-10T12:00:00Z'));
  assert.equal(r.spotlight, null);
  assert.equal(r.featured.length, 1);
});

test('malformed entries are dropped and reported', () => {
  const f = [
    { placementId: 'http', businessId: 'a', startsAt: '2027-02-01', endsAt: '2027-02-28', imageUrl: 'http://x.com/a.jpg' },
    { placementId: 'cta', businessId: 'b', startsAt: '2027-02-01', endsAt: '2027-02-28', ctaLabel: 'Buy Now', ctaUrl: 'https://x.com' },
    { placementId: 'half', businessId: 'c', startsAt: '2027-02-01', endsAt: '2027-02-28', ctaLabel: 'View Menu' },
    { placementId: 'dates', businessId: 'd', startsAt: '2027-02-28', endsAt: '2027-02-01' },
    { placementId: 'good', businessId: 'e', startsAt: '2027-02-01', endsAt: '2027-02-28', ctaLabel: 'View Menu', ctaUrl: 'https://x.com/menu' },
  ];
  const s = [spot('promo', '2027-02-01', '2027-02-28', { promotionalText: 'Sale!' })];
  const r = resolvePlacements(s, f, at('2027-02-10T12:00:00Z'));
  assert.deepEqual(r.featured.map(p => p.placementId), ['good']);
  assert.equal(r.spotlight, null);
  assert.equal(r.problems.length, 5);
});

test('response carries no schedule internals', () => {
  const r = resolvePlacements([spot('feb', '2027-02-01', '2027-02-28')], [], at('2027-02-10T12:00:00Z'));
  assert.equal(r.spotlight.startsAt, undefined);
  assert.equal(r.spotlight.enabled, undefined);
});

// ─── App: validation, expiry and ordering ─────────────────────────

const known = new Set(['comedy-center', 'fenton-history', 'labyrinth-press', 'crown-street-roasting']);
const NOW = Date.parse('2027-02-10T12:00:00Z');
const later = '2027-03-01T05:00:00.000Z';

test('bad or missing data falls back to no placements', () => {
  for (const body of [null, 'oops', 42, {}, { featured: 'x', spotlight: 7 }]) {
    assert.deepEqual(cleanPlacements(body, known, NOW), { featured: [], spotlight: null });
  }
});

test('unknown businesses and expired cached entries are dropped', () => {
  const r = cleanPlacements({
    spotlight: { placementId: 's', businessId: 'comedy-center', expiresAt: '2027-02-01T05:00:00Z' },
    featured: [
      { placementId: 'f1', businessId: 'no-such-place', expiresAt: later },
      { placementId: 'f2', businessId: 'labyrinth-press', expiresAt: later },
    ],
  }, known, NOW);
  assert.equal(r.spotlight, null);
  assert.deepEqual(r.featured.map(p => p.placementId), ['f2']);
});

test('no image means no imageType; a CTA needs an https URL', () => {
  const r = cleanPlacements({ featured: [
    { placementId: 'f', businessId: 'labyrinth-press', expiresAt: later, imageType: 'logo', ctaLabel: 'View Menu', ctaUrl: 'javascript:alert(1)' },
  ] }, known, NOW);
  assert.equal(r.featured[0].imageType, undefined);
  assert.equal(r.featured[0].ctaLabel, undefined);
});

test('the same business is never enhanced twice', () => {
  const r = cleanPlacements({
    spotlight: { placementId: 's', businessId: 'labyrinth-press', expiresAt: later },
    featured: [
      { placementId: 'a', businessId: 'labyrinth-press', expiresAt: later },
      { placementId: 'b', businessId: 'labyrinth-press', expiresAt: later },
    ],
  }, known, NOW);
  assert.equal(r.featured.length, 1);
  assert.equal(r.spotlight, null);
});

test('Featured order: priority first, capped at the slot count', () => {
  const list = [0, 5, 1, 0, 0, 0, 0].map((displayPriority, i) => ({ placementId: `p${i}`, placementType: 'featured', businessId: `b${i}`, displayPriority }));
  const out = orderFeatured(list, 5, new Date(NOW));
  assert.equal(out.length, 5);
  assert.deepEqual(out.slice(0, 2).map(p => p.placementId), ['p1', 'p2']);
});

test('Featured ties rotate by the hour', () => {
  const list = ['a', 'b', 'c'].map(id => ({ placementId: id, placementType: 'featured', businessId: id, displayPriority: 0 }));
  const h0 = orderFeatured(list, 5, new Date(3 * 3_600_000)).map(p => p.placementId);
  const h1 = orderFeatured(list, 5, new Date(4 * 3_600_000)).map(p => p.placementId);
  assert.deepEqual(h0, ['a', 'b', 'c']);
  assert.deepEqual(h1, ['b', 'c', 'a']);
});

test('placements follow the current filters and are removed from the list', () => {
  const active = cleanPlacements({
    spotlight: { placementId: 's', businessId: 'comedy-center', expiresAt: later },
    featured: [{ placementId: 'f', businessId: 'labyrinth-press', expiresAt: later }],
  }, known, NOW);
  const shown = visiblePlacements(new Set(['labyrinth-press', 'crown-street-roasting']), active);
  assert.deepEqual(shown.featured.map(p => p.businessId), ['labyrinth-press']);
  assert.equal(shown.spotlight, null); // filtered out → not shown, no empty section
  assert.deepEqual([...shown.enhancedIds], ['labyrinth-press']);
});

// ─── Address display ──────────────────────────────────────────────

test('short address drops Jamestown only, keeps other towns', () => {
  assert.equal(shortAddress('16 W 3rd St, Jamestown'), '16 W 3rd St');
  assert.equal(shortAddress('1065 E 2nd St, Jamestown, NY 14701'), '1065 E 2nd St');
  assert.equal(shortAddress('398 E Fairmount Ave, Lakewood, NY'), '398 E Fairmount Ave, Lakewood');
  assert.equal(shortAddress('10 Dunham Ave, Celoron, NY'), '10 Dunham Ave, Celoron');
  assert.equal(shortAddress('Jamestown'), 'Jamestown');
  assert.equal(shortAddress('Chadakoin River, Jamestown'), 'Chadakoin River, Jamestown');
  assert.equal(shortAddress('Chautauqua, NY (20 min from Jamestown)'), 'Chautauqua (20 min from Jamestown)');
  assert.equal(shortAddress(undefined), '');
});
