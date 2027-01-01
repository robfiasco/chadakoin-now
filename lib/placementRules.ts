// Pure rules for Visit tab placements: validating what /api/placements
// sends, dropping anything expired, ordering Featured, and deciding what
// shows as enhanced for the current filters. No React Native imports, so
// `node --test tests/` can run it directly.

export type PlacementType = 'standard' | 'spotlight' | 'featured';
export type CtaLabel = 'View Menu' | 'Visit Website' | 'Book Now' | 'Order Online' | 'View Offer';

export interface Placement {
  placementId: string;
  placementType: 'spotlight' | 'featured';
  businessId: string;
  expiresAt?: number;          // epoch ms; undefined = no end (legacy list)
  displayPriority: number;
  imageUrl?: string;
  imageType?: 'photo' | 'logo';
  devImage?: number;           // bundled asset, development previews only
  shortDescription?: string;
  promotionalText?: string;
  ctaLabel?: CtaLabel;
  ctaUrl?: string;
}

export interface ActivePlacements {
  featured: Placement[];
  spotlight: Placement | null;
}

export const NO_PLACEMENTS: ActivePlacements = { featured: [], spotlight: null };

const CTA_LABELS = new Set<string>(['View Menu', 'Visit Website', 'Book Now', 'Order Online', 'View Offer']);
const isHttps = (u: unknown): u is string => typeof u === 'string' && /^https:\/\/\S+$/.test(u);
const text = (v: unknown, max: number) =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;

// One entry from the server (or the dev preview), or null if it can't be
// shown safely. Malformed fields drop the whole entry rather than render a
// half-configured card.
function cleanOne(raw: any, kind: 'spotlight' | 'featured', known: Set<string>, now: number): Placement | null {
  if (!raw || typeof raw !== 'object') return null;
  const placementId = text(raw.placementId, 80);
  const businessId = text(raw.businessId, 80);
  if (!placementId || !businessId || !known.has(businessId)) return null;

  let expiresAt: number | undefined;
  if (raw.expiresAt !== undefined) {
    const t: number = typeof raw.expiresAt === 'number' ? raw.expiresAt : Date.parse(raw.expiresAt);
    if (!Number.isFinite(t) || t <= now) return null;
    expiresAt = t;
  }

  const hasImage = isHttps(raw.imageUrl) || typeof raw.devImage === 'number';
  const p: Placement = {
    placementId,
    placementType: kind,
    businessId,
    expiresAt,
    displayPriority: Number.isFinite(raw.displayPriority) ? raw.displayPriority : 0,
    imageUrl: isHttps(raw.imageUrl) ? raw.imageUrl : undefined,
    devImage: typeof raw.devImage === 'number' ? raw.devImage : undefined,
    imageType: hasImage ? (raw.imageType === 'logo' ? 'logo' : 'photo') : undefined,
    shortDescription: text(raw.shortDescription, 140),
  };

  if (kind === 'featured') {
    p.promotionalText = text(raw.promotionalText, 140);
    if (CTA_LABELS.has(raw.ctaLabel) && isHttps(raw.ctaUrl)) {
      p.ctaLabel = raw.ctaLabel;
      p.ctaUrl = raw.ctaUrl;
    }
  }
  return p;
}

// The /api/placements body → what can show right now. Anything
// unexpected yields no placements, never an error.
export function cleanPlacements(json: any, known: Set<string>, now: number = Date.now()): ActivePlacements {
  if (!json || typeof json !== 'object') return NO_PLACEMENTS;
  const featured: Placement[] = [];
  const seen = new Set<string>();
  for (const raw of Array.isArray(json.featured) ? json.featured : []) {
    const p = cleanOne(raw, 'featured', known, now);
    if (p && !seen.has(p.businessId)) { seen.add(p.businessId); featured.push(p); }
  }
  const spot = cleanOne(json.spotlight, 'spotlight', known, now);
  return { featured, spotlight: spot && !seen.has(spot.businessId) ? spot : null };
}

// Highest displayPriority first. Within a tie the order rotates by the
// hour (same idea as lib/featuredRotation.ts) so equal partners share the
// top spot fairly. Capped at the number of slots sold.
export function orderFeatured(list: Placement[], slots: number, now: Date = new Date()): Placement[] {
  const hour = Math.floor(now.getTime() / 3_600_000);
  const groups = new Map<number, Placement[]>();
  for (const p of list) groups.set(p.displayPriority, [...(groups.get(p.displayPriority) ?? []), p]);
  return [...groups.keys()]
    .sort((a, b) => b - a)
    .flatMap(k => {
      const g = groups.get(k)!;
      const shift = hour % g.length;
      return [...g.slice(shift), ...g.slice(0, shift)];
    })
    .slice(0, slots);
}

// Given the ids the current search/category/Open filters let through,
// which placements show as enhanced. A placement whose business is
// filtered out simply doesn't show; the caller removes the returned ids
// from the standard list so nothing appears twice.
export function visiblePlacements(visibleIds: Set<string>, active: ActivePlacements) {
  const featured = active.featured.filter(p => visibleIds.has(p.businessId));
  const spotlight = active.spotlight && visibleIds.has(active.spotlight.businessId) ? active.spotlight : null;
  const enhancedIds = new Set([...featured.map(p => p.businessId), ...(spotlight ? [spotlight.businessId] : [])]);
  return { featured, spotlight, enhancedIds };
}
