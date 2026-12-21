// Expands recurring events in the City of Jamestown ICS export. The app
// reads each VEVENT's DTSTART as one date and skips anything before today,
// so a series that started in 2025 (Planning Commission, RRULE
// FREQ=MONTHLY;BYDAY=3TU) never showed. The proxy turns every series into
// one plain VEVENT per occurrence from today through about six months out.
//
// Dates are worked out on the wall clock (TZID=America/New_York), so a
// 3:30 PM meeting stays 3:30 PM across DST changes. Any rule part this
// doesn't understand leaves that event exactly as the city sent it.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

import { easternDateKey } from './_eastern.js';

const WINDOW_DAYS = 183;
const MAX_ITERATIONS = 5000;
const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const SUPPORTED_PARTS = new Set(['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'WKST']);

// Property name (before ";" params or ":") of an unfolded line.
const propName = line => /^[A-Za-z0-9-]+/.exec(line)?.[0].toUpperCase() ?? '';
const propValue = line => line.slice(line.indexOf(':') + 1).trim();

// "20250121T153000" / "20250121" / "...Z" -> parts; null if unreadable.
function parseStamp(v) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(v);
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], time: m[4] ? `${m[4]}${m[5]}${m[6]}` : null, utc: !!m[7] };
}

// Calendar-date helpers on plain UTC midnights (no time zones involved).
const dayMs = 86400000;
const toDay = (y, mo, d) => Date.UTC(y, mo - 1, d);
const dayKey = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const daysInMonth = (y, mo) => new Date(Date.UTC(y, mo, 0)).getUTCDate();

function parseRule(value) {
  const rule = {};
  for (const part of value.split(';')) {
    const [k, v] = part.split('=');
    if (!k || v === undefined) return null;
    rule[k.toUpperCase()] = v.toUpperCase();
  }
  if (!rule.FREQ || Object.keys(rule).some(k => !SUPPORTED_PARTS.has(k))) return null;
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(rule.FREQ)) return null;
  const byDay = rule.BYDAY?.split(',').map(s => {
    const m = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(s);
    return m ? { n: m[1] ? Number(m[1]) : 0, wd: WEEKDAYS.indexOf(m[2]) } : null;
  });
  if (byDay?.some(b => !b)) return null;
  // Ordinal weekdays ("3TU") only make sense per month or year.
  if (byDay?.some(b => b.n) && !['MONTHLY', 'YEARLY'].includes(rule.FREQ)) return null;
  const until = rule.UNTIL ? parseStamp(rule.UNTIL) : null;
  if (rule.UNTIL && !until) return null;
  return {
    freq: rule.FREQ,
    interval: Math.max(1, Number(rule.INTERVAL) || 1),
    count: rule.COUNT ? Number(rule.COUNT) : null,
    until: until ? dayKey(toDay(until.y, until.mo, until.d)) : null,
    byDay,
    byMonthDay: rule.BYMONTHDAY?.split(',').map(Number),
    byMonth: rule.BYMONTH?.split(',').map(Number),
  };
}

// Days of one month matching BYDAY / BYMONTHDAY (or DTSTART's day).
function monthDays(y, mo, rule, startDay) {
  const dim = daysInMonth(y, mo);
  if (rule.byDay) {
    const out = [];
    for (const { n, wd } of rule.byDay) {
      const matches = [];
      for (let d = 1; d <= dim; d++) if (new Date(toDay(y, mo, d)).getUTCDay() === wd) matches.push(d);
      if (!n) out.push(...matches);
      else {
        const pick = n > 0 ? matches[n - 1] : matches[matches.length + n];
        if (pick) out.push(pick);
      }
    }
    return out.sort((a, b) => a - b);
  }
  const days = rule.byMonthDay ?? [startDay];
  return days.map(d => (d < 0 ? dim + d + 1 : d)).filter(d => d >= 1 && d <= dim).sort((a, b) => a - b);
}

// Every occurrence date (UTC-midnight ms), in order, from DTSTART up to `endDay`.
function occurrenceDays(start, rule, endDay) {
  const first = toDay(start.y, start.mo, start.d);
  const out = [];
  const push = t => {
    if (t < first) return true;
    if (rule.until && dayKey(t) > rule.until) return false;
    if (t > endDay) return false;
    if (rule.count != null && out.length >= rule.count) return false;
    out.push(t);
    return true;
  };

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    let candidates;
    if (rule.freq === 'DAILY') {
      candidates = [first + i * rule.interval * dayMs];
    } else if (rule.freq === 'WEEKLY') {
      const weekStart = first - new Date(first).getUTCDay() * dayMs + i * rule.interval * 7 * dayMs;
      const wds = rule.byDay ? rule.byDay.map(b => b.wd) : [new Date(first).getUTCDay()];
      candidates = [...new Set(wds)].sort((a, b) => a - b).map(wd => weekStart + wd * dayMs);
    } else if (rule.freq === 'MONTHLY') {
      const idx = start.mo - 1 + i * rule.interval;
      const y = start.y + Math.floor(idx / 12), mo = (idx % 12) + 1;
      candidates = rule.byMonth && !rule.byMonth.includes(mo) ? [] : monthDays(y, mo, rule, start.d).map(d => toDay(y, mo, d));
    } else {
      const y = start.y + i * rule.interval;
      const months = rule.byMonth ?? [start.mo];
      candidates = months.flatMap(mo => monthDays(y, mo, rule, start.d).map(d => toDay(y, mo, d)));
    }
    if (rule.byMonth) candidates = candidates.filter(t => rule.byMonth.includes(new Date(t).getUTCMonth() + 1));
    for (const t of candidates) if (!push(t)) return out;
    if (candidates.length && candidates[candidates.length - 1] > endDay) return out;
  }
  return out;
}

// Date keys ("20261225") from EXDATE / RDATE / RECURRENCE-ID lines.
const stampDays = lines => lines.flatMap(l => propValue(l).split(',')).map(v => v.slice(0, 8));

function addMinutes(day, time, minutes) {
  const t = day + (+time.slice(0, 2) * 60 + +time.slice(2, 4)) * 60000 + +time.slice(4, 6) * 1000 + minutes * 60000;
  const d = new Date(t);
  const p = n => String(n).padStart(2, '0');
  return `${dayKey(t)}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

// Expanded copies of one recurring VEVENT (unfolded lines, without BEGIN/END),
// or null to keep it unchanged.
function expandEvent(lines, overridden, todayKey, endDay) {
  const get = name => lines.find(l => propName(l) === name);
  const rruleLine = get('RRULE');
  const startLine = get('DTSTART');
  if (!rruleLine || !startLine) return null;
  const rule = parseRule(propValue(rruleLine));
  const start = parseStamp(propValue(startLine));
  if (!rule || !start || start.utc) return null;

  const endLine = get('DTEND');
  const end = endLine ? parseStamp(propValue(endLine)) : null;
  const firstDay = toDay(start.y, start.mo, start.d);
  const startMin = start.time ? +start.time.slice(0, 2) * 60 + +start.time.slice(2, 4) : 0;
  const durationMin = end && !end.utc && !!end.time === !!start.time
    ? (toDay(end.y, end.mo, end.d) - firstDay) / 60000 + (end.time ? +end.time.slice(0, 2) * 60 + +end.time.slice(2, 4) : 0) - startMin
    : null;

  const excluded = new Set(stampDays(lines.filter(l => propName(l) === 'EXDATE')));
  const uid = propValue(get('UID') ?? 'UID:') || 'event';
  const days = new Set(occurrenceDays(start, rule, endDay).map(dayKey));
  for (const d of stampDays(lines.filter(l => propName(l) === 'RDATE'))) days.add(d);

  const startParams = startLine.slice(0, startLine.indexOf(':'));
  const endParams = endLine ? endLine.slice(0, endLine.indexOf(':')) : null;
  const kept = lines.filter(l => !['UID', 'DTSTART', 'DTEND', 'RRULE', 'EXDATE', 'RDATE', 'DURATION'].includes(propName(l)));

  return [...days].sort()
    .filter(d => d >= todayKey && !excluded.has(d) && !overridden.has(`${uid}|${d}`))
    .map(d => {
      const t = toDay(+d.slice(0, 4), +d.slice(4, 6), +d.slice(6, 8));
      const startVal = start.time ? `${d}T${start.time}` : d;
      const out = [`UID:${uid}-${d}`, `${startParams}:${startVal}`];
      if (durationMin != null) {
        out.push(`${endParams}:${start.time ? addMinutes(t, start.time, durationMin) : dayKey(t + durationMin * 60000)}`);
      }
      return [...out, ...kept];
    });
}

export function expandRecurringEvents(body, now = new Date()) {
  if (typeof body !== 'string' || !/^RRULE[:;]/m.test(body)) return body;
  const nl = body.includes('\r\n') ? '\r\n' : '\n';
  const todayKey = easternDateKey(now).replace(/-/g, '');
  const endDay = toDay(+todayKey.slice(0, 4), +todayKey.slice(4, 6), +todayKey.slice(6, 8)) + WINDOW_DAYS * dayMs;

  const blockRx = /BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g;
  const unfold = s => s.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).filter(Boolean);

  // Occurrences the export overrides with their own VEVENT (RECURRENCE-ID).
  const overridden = new Set();
  for (const [, inner] of body.matchAll(blockRx)) {
    const lines = unfold(inner);
    const rid = lines.find(l => propName(l) === 'RECURRENCE-ID');
    const uid = lines.find(l => propName(l) === 'UID');
    if (rid && uid) overridden.add(`${propValue(uid)}|${propValue(rid).slice(0, 8)}`);
  }

  return body.replace(blockRx, (whole, inner) => {
    const lines = unfold(inner);
    const rid = lines.find(l => propName(l) === 'RECURRENCE-ID');
    if (rid) {
      // An override: plain event for its own date, with a UID of its own.
      return ['BEGIN:VEVENT', ...lines.map(l =>
        propName(l) === 'UID' ? `UID:${propValue(l)}-${propValue(rid).slice(0, 8)}` : l,
      ).filter(l => propName(l) !== 'RECURRENCE-ID'), 'END:VEVENT'].join(nl);
    }
    const copies = expandEvent(lines, overridden, todayKey, endDay);
    if (!copies) return whole;
    return copies.map(c => ['BEGIN:VEVENT', ...c, 'END:VEVENT'].join(nl)).join(nl);
  });
}
