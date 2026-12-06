// GET /api/partners — the "With thanks" carousel sources (content/partners.js).
//
// Underscore-prefixed so Vercel doesn't count it as its own function (Hobby
// caps a deployment at 12): app-config.js serves it, and vercel.json
// rewrites /api/partners there, so the public URL is unchanged.

import { PARTNERS } from '../content/partners.js';

export function partnersHandler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).json({ partners: PARTNERS });
}
