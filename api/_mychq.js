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

// Some events are posted against a "Multiple Venues (See Event
// Description)" placeholder, or no venue at all, with no city, so the app
// drops them (Doors Open Jamestown 2027). When the TITLE says Jamestown we
// can place it there. Only the title counts: descriptions mention
// Jamestown in passing all the time. Online events (venue "Online Event")
// also have no city and must stay out, as must JCC, whose name says
// Jamestown but has campuses in Olean and Dunkirk too.
const JAMESTOWN_TITLE = /\bjamestown\b/i;
const NOT_A_PLACE_TITLE = /jamestown community college/i;
const ONLINE = /\b(online|virtual|zoom|livestream)\b/i;
const MULTI_VENUE = /^multiple venues\b/i;

function placeInJamestown(e) {
  const v = e?.venue;
  if (Array.isArray(v) && v.length) return false; // foldVenue's job
  const venue = v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  if (String(venue?.city ?? '').trim()) return false;
  const title = String(e?.title ?? '');
  if (!JAMESTOWN_TITLE.test(title) || NOT_A_PLACE_TITLE.test(title)) return false;
  const name = String(venue?.venue ?? '');
  if (ONLINE.test(name) || ONLINE.test(title)) return false;
  // No venue at all: leave the name blank so the app shows just "Jamestown".
  const readable = MULTI_VENUE.test(name) ? 'Multiple venues' : name;
  e.venue = { ...(venue ?? {}), venue: readable, city: 'Jamestown' };
  return true;
}

// Returns the body with multi-venue events folded and city-less Jamestown
// events placed; anything that isn't the expected JSON comes back unchanged.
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
    if (placeInJamestown(e)) changed = true;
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
const HOLIDAY_TITLE = /christmas|xmas|santa/i;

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
