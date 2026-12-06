import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTodaysFact } from '../data/jamestown-facts';
import { apiUrl } from './api';

// Home "Did You Know?" fact. Same flow as OldJamestownContext: show the
// bundled pick immediately, swap in the last cached server list, then the
// server's own pick. The server chooses by Eastern date, so every device
// shows the same fact, and the list can change without an App Store build.
const CACHE_KEY = 'facts_list_v1';

export function useTodaysFact(): string {
  const [fact, setFact] = useState(() => getTodaysFact());

  useEffect(() => {
    let cancelled = false;
    let gotServer = false;

    // Cached list: an offline launch still uses the newest list this device
    // saw rather than whatever was bundled at build time.
    AsyncStorage.getItem(CACHE_KEY)
      .then(raw => {
        if (cancelled || gotServer || !raw) return;
        const cached = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length > 0) setFact(getTodaysFact(cached));
      })
      .catch(() => {});

    fetch(apiUrl('/api/facts'))
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (cancelled || !json || typeof json.fact !== 'string' || !json.fact) return;
        gotServer = true;
        setFact(json.fact);
        if (Array.isArray(json.facts) && json.facts.length > 0) {
          AsyncStorage.setItem(CACHE_KEY, JSON.stringify(json.facts)).catch(() => {});
        }
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  return fact;
}
