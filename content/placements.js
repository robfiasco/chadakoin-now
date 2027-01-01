// Visit tab placements: the monthly Local Spotlight and paid Featured
// listings. Served by /api/placements (api/_placements.js), so adding,
// rotating or ending one is an edit here plus a push to main — no App
// Store build. How-to: docs/runbooks/visit-placements.md.
//
// Both lists reference businesses by their id in data/places.ts. A
// placement never creates a listing; it only changes how an existing one
// is presented. Anything missing, expired or malformed simply shows as a
// standard listing.
//
// Dates are America/New_York calendar days, inclusive on both ends:
// startsAt '2027-02-01', endsAt '2027-02-28' runs from midnight Feb 1
// through 11:59 pm Feb 28 Eastern. Future entries stay on the server
// until their start day; the app never sees them early.
//
// Fields (all but businessId, placementId, startsAt, endsAt optional):
//   placementId      stable unique id, e.g. 'spotlight-2027-02'
//   businessId       Place.id from data/places.ts
//   startsAt/endsAt  'YYYY-MM-DD' (Eastern)
//   enabled          false hides it without deleting it (default true)
//   imageUrl         https URL of an image you have permission to use;
//                    host it under public/visit/ so it's served from
//                    https://now.chadakoindigital.com/visit/<file>
//   imageType        'photo' (cropped to fill) or 'logo' (shown whole)
//   shortDescription up to ~110 characters, shown on the card (2 lines)
//   displayPriority  higher first; ties rotate hourly (Featured only)
// Featured only:
//   promotionalText  optional line shown instead of shortDescription
//   ctaLabel         'View Menu' | 'Visit Website' | 'Book Now' |
//                    'Order Online' | 'View Offer'
//   ctaUrl           https URL the button opens (both or neither)
//
// Local Spotlight is complimentary and editorial. It is not advertising,
// carries no price and no promo/CTA fields. One shows at a time; if two
// schedules overlap, the one with the later startsAt wins and
// `npm run check:placements` reports the overlap.

export const SPOTLIGHTS = [];

export const FEATURED = [];
