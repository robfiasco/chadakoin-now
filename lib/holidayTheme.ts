import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

// Christmas touches on the Home header (Santa hat + header snow). Runs on the
// Eastern calendar date so it flips at Jamestown midnight, not UTC, and turns
// itself off on Dec 26 with nothing to clean up.
const START = '2026-12-16';
const END = '2026-12-25';

function easternDateKey(now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(now);
  } catch {
    // No Intl time zones: fall back to the device's local date.
    const p = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }
}

// Web testing override: ?holiday=1 forces it on, ?holiday=0 forces it off.
function webOverride(): boolean | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('holiday');
  return v === '1' ? true : v === '0' ? false : null;
}

export function isHolidayTheme(now: Date = new Date()): boolean {
  const forced = webOverride();
  if (forced !== null) return forced;
  const key = easternDateKey(now);
  return key >= START && key <= END;
}

// Rechecks when the app returns to the foreground, so a phone left open
// overnight on Dec 25 drops the theme the next time it's opened.
export function useHolidayTheme(): boolean {
  const [on, setOn] = useState(() => isHolidayTheme());
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') setOn(isHolidayTheme());
    });
    return () => sub.remove();
  }, []);
  return on;
}
