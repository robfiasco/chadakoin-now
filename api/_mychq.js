// myCHQ (The Events Calendar REST API) returns `venue` as an ARRAY when an
// event has more than one venue. The app keeps an event only when
// venue.city is a local town, so multi-venue events (e.g. a holiday art
// market split across two Jamestown venues) silently disappeared. The proxy
// folds the array back into the single venue object the app expects.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

// Same list as LOCAL_TOWNS in hooks/useCivicData.ts; keep them in sync.
const LOCAL_TOWNS = new Set([
  'jamestown', 'lakewood', 'falconer', 'celoron', 'busti', 'ashville',
  'bemus point', 'mayville', 'frewsburg', 'gerry', 'chautauqua', 'stow',
]);

export function isMychqEvents(target) {
  try {
    const u = new URL(target);
    return u.hostname === 'mychq.org' && u.pathname.replace(/\/$/, '') === '/wp-json/tribe/events/v1/events';
  } catch {
    return false;
  }
}

const isLocal = v => !!v && typeof v === 'object' && LOCAL_TOWNS.has(String(v.city ?? '').toLowerCase().trim());

// One in-area venue: use it. Several: the first one, named after all of
// them ("A & B"). None in-area: leave the array, so the app still skips it.
function foldVenue(venues) {
  const local = venues.filter(isLocal);
  if (!local.length) return venues;
  if (local.length === 1) return local[0];
  return { ...local[0], venue: local.map(v => v.venue).filter(Boolean).join(' & ') };
}

// Returns the body with multi-venue events folded; anything that isn't the
// expected JSON comes back unchanged.
export function normalizeMychqVenues(body) {
  if (typeof body !== 'string') return body;
  let json;
  try { json = JSON.parse(body); } catch { return body; }
  if (!json || !Array.isArray(json.events)) return body;
  let changed = false;
  for (const e of json.events) {
    if (Array.isArray(e?.venue)) {
      const folded = foldVenue(e.venue);
      if (folded !== e.venue) { e.venue = folded; changed = true; }
    }
  }
  return changed ? JSON.stringify(json) : body;
}
