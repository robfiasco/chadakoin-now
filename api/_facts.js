// GET /api/facts — the Home "Did You Know?" fact of the day.
//
// Served from here (not bundled) so the fact list is a deploy, not an App
// Store build. Underscore-prefixed so Vercel doesn't count it as its own
// function (Hobby caps a deployment at 12): app-config.js serves it, and
// vercel.json rewrites /api/facts there, so the public URL is unchanged.

import { FACTS } from '../content/facts.js';
import { easternDayOfYear } from './_eastern.js';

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
