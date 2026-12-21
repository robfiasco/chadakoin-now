// Fenton History Center (Modern Events Calendar RSS) keeps listing exhibits
// after they close: "Timeless Treasures" says it "will run through September
// 5, 2026" but its feed occurrences roll forward into 2027. The proxy drops
// any item whose description names a "run(s) through <date>" that has passed
// (Eastern date). Items without that phrase, such as closures and Vets
// Finding Vets, pass through untouched.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

import { easternDateKey } from './_eastern.js';

export const FENTON_EVENTS_URL = 'https://fentonhistorycenter.org/?post_type=mec-events&feed=rss2';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december'];

const RUNS_THROUGH = /\bruns?\s+through\s+([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/i;

export function isFentonEvents(target) {
  try {
    const u = new URL(target);
    return u.hostname.replace(/^www\./, '') === 'fentonhistorycenter.org'
      && u.searchParams.get('post_type') === 'mec-events'
      && u.searchParams.get('feed') === 'rss2';
  } catch {
    return false;
  }
}

// YYYY-MM-DD from "September 5, 2026" (or "Sept. 5 2026"); null if unclear.
function runsThroughKey(text) {
  const m = RUNS_THROUGH.exec(text);
  if (!m) return null;
  const month = MONTHS.findIndex(name => name.startsWith(m[1].toLowerCase().slice(0, 3)));
  if (month < 0) return null;
  return `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

export function dropEndedFentonExhibits(body, now = new Date()) {
  if (typeof body !== 'string') return body;
  const today = easternDateKey(now);
  let changed = false;
  const out = body.replace(/<item>[\s\S]*?<\/item>\s*/g, item => {
    const desc = /<description>([\s\S]*?)<\/description>/.exec(item)?.[1] ?? '';
    const end = runsThroughKey(desc);
    if (end && end < today) { changed = true; return ''; }
    return item;
  });
  return changed ? out : body;
}

// Closure items are titled just "Closed for Christmas Eve", which on Events
// doesn't say what's closed. Name the Fenton in the title.
export function nameFentonClosures(body) {
  if (typeof body !== 'string') return body;
  return body.replace(/<item>[\s\S]*?<\/item>/g, item =>
    item.replace(/<title>(\s*(?:<!\[CDATA\[)?\s*)Closed\b/i, '<title>$1Fenton History Center closed'));
}
