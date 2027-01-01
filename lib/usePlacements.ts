import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl } from './api';
import { FEATURED_PARTNERS } from '../data/featuredPartners';
import { FEATURED_SLOTS } from './adPricing';
import { ActivePlacements, cleanPlacements, orderFeatured } from './placementRules';
import { useDevVisitPreview, devPreviewPlacements } from './devVisitPreview';

// Visit tab placements from /api/placements. The last good response is
// cached so an offline launch keeps its Spotlight/Featured until they
// expire; with nothing usable every business shows as a standard listing.
// Failures are silent by design: placements are optional decoration.

const CACHE_KEY = 'placements_v1';

// The bundled paid-partner list predates the server file. Entries there
// still count as Featured (no end date) so nothing already configured
// stops working.
const LEGACY_FEATURED = FEATURED_PARTNERS.map(fp => ({
  placementId: `legacy-${fp.placeId}`,
  businessId: fp.placeId,
  shortDescription: fp.tagline,
}));

export function usePlacements(knownIds: Set<string>): ActivePlacements {
  const [raw, setRaw] = useState<any>(null);
  const [tick, setTick] = useState(0);
  const preview = useDevVisitPreview();

  useEffect(() => {
    let cancelled = false;
    let gotServer = false;

    AsyncStorage.getItem(CACHE_KEY)
      .then(s => { if (!cancelled && !gotServer && s) setRaw(JSON.parse(s)); })
      .catch(() => {});

    fetch(apiUrl('/api/placements'))
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (cancelled || !json || typeof json !== 'object') return;
        gotServer = true;
        setRaw(json);
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify(json)).catch(() => {});
      })
      .catch(() => {});

    // Re-check expiry when the app comes back to the foreground, so a
    // placement that ended overnight reverts without a relaunch.
    const sub = AppState.addEventListener('change', s => { if (s === 'active') setTick(t => t + 1); });
    return () => { cancelled = true; sub.remove(); };
  }, []);

  return useMemo(() => {
    const source = __DEV__ && preview !== 'off'
      ? devPreviewPlacements(preview)
      : { ...(raw ?? {}), featured: [...LEGACY_FEATURED, ...(Array.isArray(raw?.featured) ? raw.featured : [])] };
    const active = cleanPlacements(source, knownIds);
    return { ...active, featured: orderFeatured(active.featured, FEATURED_SLOTS) };
    // tick forces the expiry re-check on foreground.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw, knownIds, preview, tick]);
}
