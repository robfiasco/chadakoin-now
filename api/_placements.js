// GET /api/placements — the Visit tab's Local Spotlight and paid Featured
// listings (content/placements.js). Served through app-config.js and a
// vercel.json rewrite, like /api/partners, so it adds no function.
//
// Scheduling is decided HERE on the Eastern calendar, not on the device:
// future placements never leave the server, and a wrong phone clock can't
// start one early. Each returned entry carries expiresAt (the instant its
// last Eastern day ends) so a cached copy on the phone still lapses on time.

import { SPOTLIGHTS, FEATURED } from '../content/placements.js';
import { easternDateKey } from './_eastern.js';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const CTA_LABELS = new Set(['View Menu', 'Visit Website', 'Book Now', 'Order Online', 'View Offer']);
const IMAGE_TYPES = new Set(['photo', 'logo']);

const HOUR_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23',
});

// The UTC instant of midnight Eastern at the start of `key`. Eastern is
// UTC-4 or UTC-5 depending on DST; whichever candidate lands on hour 0 of
// that same Eastern date is the right one.
function easternMidnight(key) {
  const [y, m, d] = key.split('-').map(Number);
  for (const h of [4, 5]) {
    const t = new Date(Date.UTC(y, m - 1, d, h));
    if (easternDateKey(t) === key && Number(HOUR_FORMAT.format(t)) === 0) return t;
  }
  return new Date(Date.UTC(y, m - 1, d, 5));
}

function nextDayKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

const isHttps = u => typeof u === 'string' && /^https:\/\/[^\s]+$/.test(u);
const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

// Returns [entry, problem]. An entry with a problem is left out entirely;
// it's never shown half-configured.
function clean(raw, kind) {
  if (!raw || typeof raw !== 'object') return [null, 'not an object'];
  const { placementId, businessId, startsAt, endsAt } = raw;
  if (!str(placementId, 80)) return [null, 'missing placementId'];
  if (!str(businessId, 80)) return [null, `${placementId}: missing businessId`];
  if (!DATE_KEY.test(startsAt ?? '') || !DATE_KEY.test(endsAt ?? '')) return [null, `${placementId}: startsAt/endsAt must be YYYY-MM-DD`];
  if (endsAt < startsAt) return [null, `${placementId}: endsAt is before startsAt`];
  if (raw.imageUrl !== undefined && !isHttps(raw.imageUrl)) return [null, `${placementId}: imageUrl must be https`];
  if (raw.imageType !== undefined && !IMAGE_TYPES.has(raw.imageType)) return [null, `${placementId}: imageType must be photo or logo`];

  const entry = {
    placementId: placementId.trim(),
    placementType: kind,
    businessId: businessId.trim(),
    startsAt, endsAt,
    enabled: raw.enabled !== false,
    displayPriority: Number.isFinite(raw.displayPriority) ? raw.displayPriority : 0,
    imageUrl: raw.imageUrl,
    imageType: raw.imageUrl ? (raw.imageType ?? 'photo') : undefined,
    shortDescription: str(raw.shortDescription, 140),
  };

  if (kind === 'featured') {
    const hasLabel = raw.ctaLabel !== undefined, hasUrl = raw.ctaUrl !== undefined;
    if (hasLabel !== hasUrl) return [null, `${placementId}: ctaLabel and ctaUrl go together`];
    if (hasLabel && !CTA_LABELS.has(raw.ctaLabel)) return [null, `${placementId}: unknown ctaLabel "${raw.ctaLabel}"`];
    if (hasUrl && !isHttps(raw.ctaUrl)) return [null, `${placementId}: ctaUrl must be https`];
    entry.promotionalText = str(raw.promotionalText, 140);
    entry.ctaLabel = raw.ctaLabel;
    entry.ctaUrl = raw.ctaUrl;
  } else if (raw.promotionalText || raw.ctaLabel || raw.ctaUrl) {
    return [null, `${placementId}: Local Spotlight has no promotionalText or CTA`];
  }
  return [entry, null];
}

function cleanAll(list, kind, problems) {
  const out = [];
  const ids = new Set();
  for (const raw of Array.isArray(list) ? list : []) {
    const [entry, problem] = clean(raw, kind);
    if (problem) { problems.push(problem); continue; }
    if (ids.has(entry.placementId)) { problems.push(`${entry.placementId}: duplicate placementId`); continue; }
    ids.add(entry.placementId);
    out.push(entry);
  }
  return out;
}

// Pairs of enabled spotlights whose date ranges share at least one day.
function spotlightOverlaps(list) {
  const on = list.filter(s => s.enabled);
  const pairs = [];
  for (let i = 0; i < on.length; i++) {
    for (let j = i + 1; j < on.length; j++) {
      const a = on[i], b = on[j];
      if (a.startsAt <= b.endsAt && b.startsAt <= a.endsAt) pairs.push(`${a.placementId} overlaps ${b.placementId}`);
    }
  }
  return pairs;
}

const publicShape = e => {
  const out = { ...e, expiresAt: easternMidnight(nextDayKey(e.endsAt)).toISOString() };
  delete out.enabled;
  delete out.startsAt;
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
};

// Pure, so tests and the check script can run it for any date.
export function resolvePlacements(spotlights, featured, now = new Date()) {
  const today = easternDateKey(now);
  const problems = [];
  const s = cleanAll(spotlights, 'spotlight', problems);
  const f = cleanAll(featured, 'featured', problems);
  const overlaps = spotlightOverlaps(s);
  const live = e => e.enabled && e.startsAt <= today && today <= e.endsAt;

  // One Spotlight at a time. On overlap the newer schedule (later start)
  // wins, so booking next month's pick early never bumps this month's
  // until its own start day.
  const spotlight = s.filter(live)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt) || b.displayPriority - a.displayPriority)[0] ?? null;

  // A business that is both Featured and Spotlight shows once, as Featured.
  const activeFeatured = f.filter(live).sort((a, b) => b.displayPriority - a.displayPriority);
  const featuredIds = new Set(activeFeatured.map(e => e.businessId));

  return {
    asOf: today,
    spotlight: spotlight && !featuredIds.has(spotlight.businessId) ? publicShape(spotlight) : null,
    featured: activeFeatured.map(publicShape),
    problems,
    overlaps,
  };
}

export function placementsHandler(req, res) {
  const { asOf, spotlight, featured, problems, overlaps } = resolvePlacements(SPOTLIGHTS, FEATURED);
  if (problems.length || overlaps.length) console.warn('placements:', [...problems, ...overlaps].join('; '));
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).json({ asOf, spotlight, featured });
}
