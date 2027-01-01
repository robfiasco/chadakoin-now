import { useSyncExternalStore } from 'react';
import type { Place } from '../data/places';

// Development-only preview of Visit placements, for reviewing every
// listing variant in the simulator. In a dev build, long-press the
// "Visit Jamestown" title to cycle modes, or set DEV_VISIT below (Metro
// reloads it). Production builds ignore all of this (__DEV__ is false),
// and the sample data only shows what a placement looks like; nothing
// here is a real Spotlight pick or paying advertiser.
//
//   off       real data from /api/placements (empty in production)
//   spotlight one Local Spotlight with a photo
//   both      one paid Featured (photo, promo, CTA) + one Spotlight,
//             plus an expired Featured that must show as a normal row
//   variants  Featured with a logo, Spotlight without an image, and a
//             long-named fixture listing
//   long      only the long-named fixture, no placements

export type PreviewMode = 'off' | 'spotlight' | 'both' | 'variants' | 'long';
const ORDER: PreviewMode[] = ['off', 'spotlight', 'both', 'variants', 'long'];

export const DEV_VISIT: {
  openOnLaunch: boolean;     // start on the Visit tab
  mode: PreviewMode;         // preview mode at launch
  expand: string[];          // Place ids that start expanded
} = {
  openOnLaunch: false,
  mode: 'off',
  expand: [],
};

let mode: PreviewMode = __DEV__ ? DEV_VISIT.mode : 'off';
const listeners = new Set<() => void>();

export function cycleDevVisitPreview(): PreviewMode {
  if (!__DEV__) return 'off';
  mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
  listeners.forEach(l => l());
  return mode;
}

export function useDevVisitPreview(): PreviewMode {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb); },
    () => mode,
  );
}

const HOUR = 3_600_000;

// Shaped like /api/placements output so it runs through the same
// validation, expiry and ordering as real data.
export function devPreviewPlacements(m: PreviewMode): any {
  if (!__DEV__) return {};
  const later = Date.now() + 24 * HOUR;
  const comedy = {
    placementId: 'dev-spotlight-comedy', businessId: 'comedy-center', expiresAt: later,
    devImage: require('../assets/comedy_center.jpg'), imageType: 'photo',
  };
  if (m === 'spotlight') return { spotlight: comedy, featured: [] };
  if (m === 'both') {
    return {
      spotlight: comedy,
      featured: [
        {
          placementId: 'dev-featured-labyrinth', businessId: 'labyrinth-press', expiresAt: later,
          devImage: require('../assets/brazil-lab.jpg'), imageType: 'photo',
          promotionalText: 'Half-price lattes before 10 am, Tuesday through Friday.',
          ctaLabel: 'View Menu', ctaUrl: 'https://www.labpressco.com/',
        },
        // Expired an hour ago: must show as a normal row.
        { placementId: 'dev-featured-expired', businessId: 'crown-street-roasting', expiresAt: Date.now() - HOUR },
      ],
    };
  }
  if (m === 'variants') {
    return {
      // No image: falls back to the category icon.
      spotlight: {
        placementId: 'dev-spotlight-fenton', businessId: 'fenton-history', expiresAt: later,
        shortDescription: 'Local history, rotating exhibits and the Victorian-era Reuben Fenton mansion.',
      },
      featured: [{
        placementId: 'dev-featured-psp', businessId: 'pit-stop-pops', expiresAt: later,
        devImage: require('../assets/psp-logo.png'), imageType: 'logo',
        promotionalText: 'Dirty sodas tuned for max flavor. Pickup and delivery.',
        ctaLabel: 'Order Online', ctaUrl: 'https://www.doordash.com/store/pit-stop-pops-jamestown-42331609/105610547/',
      }],
    };
  }
  return {};
}

// Extra fake listings for the 'variants' and 'long' modes, to check wrapping.
export function devPreviewPlaces(m: PreviewMode): Place[] {
  if (!__DEV__ || (m !== 'variants' && m !== 'long')) return [];
  return [{
    id: 'dev-long-name',
    name: '1 Fixture: Extraordinarily Long-Named Chautauqua Lake Family Restaurant & Tavern',
    categories: ['food', 'drinks'],
    icon: 'restaurant-outline',
    description: 'Preview fixture for long names and addresses.',
    address: '12345 Southwestern Boulevard Extension, Lakewood, NY 14750',
    hours: 'Daily 11am–10pm',
    featured: false,
  }];
}
