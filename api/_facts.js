// GET /api/facts — the Home "Did You Know?" fact of the day.
//
// Served from here (not bundled) so the fact list is a deploy, not an App
// Store build. Underscore-prefixed so Vercel doesn't count it as its own
// function (Hobby caps a deployment at 12): app-config.js serves it, and
// vercel.json rewrites /api/facts there, so the public URL is unchanged.

import { FACTS } from '../content/facts.js';

// Day of the year (Jan 1 = 1) for the America/New_York calendar date, so
// every client gets the same fact for a given Eastern day. Vercel runs in
// UTC, which would otherwise flip the fact ~5 hours early. Same numbering
// as the app's original local-date getTodaysFact().
export function easternDayOfYear(now = new Date()) {
  const key = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  const [y, m, d] = key.split('-').map(Number);
  return { key, day: Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000) };
}

export function factsHandler(req, res) {
  try {
    const { key, day } = easternDayOfYear();
    const facts = FACTS.map(f => f.text);
    const index = day % facts.length;
    // Short TTL: the fact changes at Eastern midnight.
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    // The full list lets the app pick correctly offline on later days.
    return res.status(200).json({ fact: facts[index], index, facts, asOf: key });
  } catch {
    // Client falls back to its cached or bundled list.
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ fact: null, index: null, facts: [], asOf: null });
  }
}
