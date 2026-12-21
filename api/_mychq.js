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

// Weekly and other repeating myCHQ listings keep their usual slot on Dec 24
// and 25 (trivia, karaoke, story time, the library MakerSpace) even though
// almost none of them meet on Christmas Eve or Day. Repeats are the
// occurrences whose link ends in their date (/event/<slug>/2026-12-24/);
// one-off events and anything holiday-themed stay.
const CHRISTMAS_DAYS = new Set(['12-24', '12-25']);
const SERIES_URL = /\/\d{4}-\d{2}-\d{2}\/?$/;
const HOLIDAY_TITLE = /christmas|xmas|holiday|santa|festiv|december/i;

function isChristmasRepeat(e) {
  const day = String(e?.start_date ?? '').slice(5, 10);
  return CHRISTMAS_DAYS.has(day) && SERIES_URL.test(String(e?.url ?? '')) && !HOLIDAY_TITLE.test(String(e?.title ?? ''));
}

export function dropChristmasRepeats(body) {
  if (typeof body !== 'string') return body;
  let json;
  try { json = JSON.parse(body); } catch { return body; }
  if (!json || !Array.isArray(json.events)) return body;
  const kept = json.events.filter(e => !isChristmasRepeat(e));
  if (kept.length === json.events.length) return body;
  json.events = kept;
  return JSON.stringify(json);
}
