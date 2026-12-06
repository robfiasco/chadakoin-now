import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl } from './api';

// "With thanks" carousel sources from /api/partners. The last list is cached
// so an offline launch still shows it; with nothing cached the carousel stays
// hidden. Entries that fail validation are dropped rather than rendered.
export interface PartnerTheme {
  accent: string;
  shell: [string, string];
  orbs: [string, string];
  pill: string;
  glow: number;
}

export interface Partner {
  id: string;
  name: string;
  subtitle: string;
  readout: string;
  body: string;
  url: string;
  label: string;
  feature: string;
  frequency?: number;
  tiles?: string[];
  theme: PartnerTheme;
}

const CACHE_KEY = 'partners_v2';
const HEX = /^#[0-9a-f]{6}$/i;

function isPartner(p: any): p is Partner {
  const t = p?.theme;
  return !!p && typeof p.id === 'string' && typeof p.name === 'string'
    && typeof p.subtitle === 'string' && typeof p.readout === 'string'
    && typeof p.body === 'string' && typeof p.label === 'string'
    && typeof p.url === 'string' && /^https:\/\//.test(p.url)
    && typeof p.feature === 'string' && !!t && HEX.test(t.accent)
    && Array.isArray(t.shell) && t.shell.length === 2 && t.shell.every((c: any) => HEX.test(c))
    && Array.isArray(t.orbs) && t.orbs.length === 2 && t.orbs.every((c: any) => HEX.test(c))
    && HEX.test(t.pill) && typeof t.glow === 'number';
}

function clean(list: any): Partner[] {
  return Array.isArray(list) ? list.filter(isPartner) : [];
}

export function usePartners(): Partner[] {
  const [partners, setPartners] = useState<Partner[]>([]);

  useEffect(() => {
    let cancelled = false;
    let gotServer = false;

    AsyncStorage.getItem(CACHE_KEY)
      .then(raw => {
        if (cancelled || gotServer || !raw) return;
        const cached = clean(JSON.parse(raw));
        if (cached.length) setPartners(cached);
      })
      .catch(() => {});

    fetch(apiUrl('/api/partners'))
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        const fresh = clean(json?.partners);
        if (cancelled || !fresh.length) return;
        gotServer = true;
        setPartners(fresh);
        AsyncStorage.setItem(CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  return partners;
}
