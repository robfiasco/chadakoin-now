import AsyncStorage from '@react-native-async-storage/async-storage';
import { RECYCLING_MATERIALS, RECYCLING_WEEKS, RecyclingMaterialId } from '../data/recyclingSchedule2026';
import { BPU_HOLIDAYS, BpuHoliday, CALENDAR_URL } from '../data/bpuHolidays';
import { apiUrl } from './api';

// The recycling schedule the app uses: the built-in calendar with the
// server's additions from /api/recycling merged on top (server wins for a
// date both have). Lets a new BPU calendar ship as a deploy.
export interface RecyclingSchedule {
  weeks: Record<string, RecyclingMaterialId>;
  holidays: BpuHoliday[];
  calendarUrl: string;
}

const BUILT_IN: RecyclingSchedule = { weeks: RECYCLING_WEEKS, holidays: BPU_HOLIDAYS, calendarUrl: CALENDAR_URL };
const CACHE_KEY = 'recycling_schedule_v1';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

let current: RecyclingSchedule = BUILT_IN;

export function getRecyclingSchedule(): RecyclingSchedule {
  return current;
}

// Drops anything malformed rather than trusting the payload: a bad entry
// must never blank a week the built-in calendar already covers.
function merge(extra: any): RecyclingSchedule {
  const weeks = { ...BUILT_IN.weeks };
  for (const [date, id] of Object.entries(extra?.weeks ?? {})) {
    if (DATE_RE.test(date) && typeof id === 'string' && id in RECYCLING_MATERIALS) {
      weeks[date] = id as RecyclingMaterialId;
    }
  }
  const byDate = new Map(BUILT_IN.holidays.map(h => [h.date, h]));
  for (const h of Array.isArray(extra?.holidays) ? extra.holidays : []) {
    if (DATE_RE.test(h?.date) && typeof h?.name === 'string' && h.name) byDate.set(h.date, { date: h.date, name: h.name });
  }
  const holidays = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const url = typeof extra?.calendarUrl === 'string' && /^https:\/\//.test(extra.calendarUrl) ? extra.calendarUrl : BUILT_IN.calendarUrl;
  return { weeks, holidays, calendarUrl: url };
}

function apply(extra: any): boolean {
  const next = merge(extra);
  const changed = JSON.stringify(next) !== JSON.stringify(current);
  current = next;
  return changed;
}

// Cached copy first (offline launches keep the last schedule this device
// saw), then the server. Resolves true if the schedule changed, so the
// caller can recompute recycling and refresh the widget.
export async function loadRecyclingSchedule(): Promise<boolean> {
  let changed = false;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) changed = apply(JSON.parse(raw)) || changed;
  } catch {}
  try {
    const res = await fetch(apiUrl('/api/recycling'));
    if (res.ok) {
      const json = await res.json();
      changed = apply(json) || changed;
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(json)).catch(() => {});
    }
  } catch {}
  return changed;
}
