// GET /api/recycling — recycling schedule additions (see content/recycling.js).
//
// Underscore-prefixed so Vercel doesn't count it as its own function (Hobby
// caps a deployment at 12): app-config.js serves it, and vercel.json rewrites
// /api/recycling there, so the public URL is unchanged.

import { RECYCLING } from '../content/recycling.js';

export function recyclingHandler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).json(RECYCLING);
}
