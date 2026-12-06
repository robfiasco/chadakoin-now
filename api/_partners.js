// GET /api/partners — this week's "With thanks" partner (content/partners.js).
//
// Underscore-prefixed so Vercel doesn't count it as its own function (Hobby
// caps a deployment at 12): app-config.js serves it, and vercel.json
// rewrites /api/partners there, so the public URL is unchanged.

import { PARTNERS } from '../content/partners.js';
import { easternDateKey } from './_eastern.js';

// Whole weeks since Monday 1970-01-05, counted on Eastern calendar dates so
// the card turns over at Eastern midnight Sunday into Monday.
function easternWeekIndex(now = new Date()) {
  const [y, m, d] = easternDateKey(now).split('-').map(Number);
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1970, 0, 5)) / 86400000);
  return Math.floor(days / 7);
}

export function partnersHandler(req, res) {
  try {
    const week = easternWeekIndex();
    const partner = PARTNERS.length ? PARTNERS[week % PARTNERS.length] : null;
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json({ partner, week });
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ partner: null, week: null });
  }
}
