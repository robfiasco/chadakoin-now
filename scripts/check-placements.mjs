// npm run check:placements — run before pushing a change to
// content/placements.js. Reports malformed entries, overlapping
// Spotlights, businesses that aren't in data/places.ts, and what the app
// will show today and on any date you pass: npm run check:placements -- 2027-03-01

import { SPOTLIGHTS, FEATURED } from '../content/placements.js';
import { resolvePlacements } from '../api/_placements.js';
import { PLACES } from '../data/places.ts';

const FEATURED_SLOTS = 5; // lib/adPricing.ts
const ids = new Set(PLACES.map(p => p.id));
const arg = process.argv[2];
const when = arg ? new Date(`${arg}T12:00:00-05:00`) : new Date();
if (Number.isNaN(when.getTime())) { console.error(`Not a date: ${arg}`); process.exit(2); }

const r = resolvePlacements(SPOTLIGHTS, FEATURED, when);
const errors = [...r.problems];
for (const p of [...SPOTLIGHTS, ...FEATURED]) {
  if (p?.businessId && !ids.has(p.businessId)) errors.push(`${p.placementId}: businessId "${p.businessId}" is not in data/places.ts`);
}
const warnings = [...r.overlaps];
if (r.featured.length > FEATURED_SLOTS) warnings.push(`${r.featured.length} Featured active; only ${FEATURED_SLOTS} will show`);

const name = id => PLACES.find(p => p.id === id)?.name ?? id;
console.log(`Placements on ${r.asOf} (Eastern):`);
console.log(`  Local Spotlight: ${r.spotlight ? `${name(r.spotlight.businessId)} (${r.spotlight.placementId})` : 'none'}`);
console.log(`  Featured: ${r.featured.length ? r.featured.map(f => `${name(f.businessId)} (${f.placementId})`).join(', ') : 'none'}`);
for (const w of warnings) console.log(`warning: ${w}`);
for (const e of errors) console.log(`error: ${e}`);
process.exit(errors.length ? 1 : 0);
