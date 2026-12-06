import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl } from './api';

// This week's "With thanks" partner from /api/partners. The server picks it,
// so everyone sees the same partner all week. The last one is cached so an
// offline launch still shows it; with nothing cached the card stays hidden.
export interface Partner {
  id: string;
  name: string;
  kind: string;
  credit: string;
  cta: string;
  url: string;
  accent: string;
}

const CACHE_KEY = 'partner_spotlight_v1';

function isPartner(p: any): p is Partner {
  return p && typeof p.name === 'string' && typeof p.credit === 'string'
    && typeof p.url === 'string' && /^https:\/\//.test(p.url)
    && typeof p.accent === 'string' && /^#[0-9a-f]{6}$/i.test(p.accent);
}

export function usePartnerSpotlight(): Partner | null {
  const [partner, setPartner] = useState<Partner | null>(null);

  useEffect(() => {
    let cancelled = false;
    let gotServer = false;

    AsyncStorage.getItem(CACHE_KEY)
      .then(raw => {
        if (cancelled || gotServer || !raw) return;
        const cached = JSON.parse(raw);
        if (isPartner(cached)) setPartner(cached);
      })
      .catch(() => {});

    fetch(apiUrl('/api/partners'))
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (cancelled || !json || !isPartner(json.partner)) return;
        gotServer = true;
        setPartner(json.partner);
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify(json.partner)).catch(() => {});
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  return partner;
}
