// National Weather Service day/night temperatures for the weather card.
//
// WeatherKit's daily temperatureMax/Min cover midnight to midnight, so a warm
// 1 AM showed up as the day's "High" on days that cool off. NWS forecast
// periods are 6 AM–6 PM (day) and 6 PM–6 AM (night), which is what people
// mean by the high and the overnight low. Anything NWS can't answer keeps
// the WeatherKit value; if NWS is down with nothing recent cached, the
// WeatherKit response goes out unchanged.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

const POINTS_URL = 'https://api.weather.gov/points/42.097,-79.235';
const HEADERS = {
  'User-Agent': 'ChadakoinNow (contact via chadakoindigital.com)',
  Accept: 'application/geo+json',
};
const TIMEZONE = 'America/New_York';
const FRESH_MS = 30 * 60 * 1000;
const STALE_OK_MS = 3 * 60 * 60 * 1000;

let gridUrls = null;      // { forecast, hourly }: fixed for a location
let lastGood = null;      // { periods, hourly, fetchedAt }
// Daytime highs seen per Eastern date, so after 6 PM (when NWS drops today's
// daytime period) the card keeps today's high. Hourly temps per Eastern
// hour, so the morning stays known after those hours leave the forecast.
const dayHighByDate = new Map();
const hourlyByHour = new Map();

const dateKey = d => new Date(d).toLocaleDateString('en-CA', { timeZone: TIMEZONE });
function hourOf(d) {
  const h = new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, hour: 'numeric', hour12: false })
    .formatToParts(new Date(d)).find(p => p.type === 'hour');
  return h ? Number(h.value) % 24 : new Date(d).getUTCHours();
}

async function getJson(url) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`NWS ${r.status}`);
  return r.json();
}

// Latest NWS forecast + hourly, or null when there's nothing usable.
export async function fetchNws(now = Date.now()) {
  if (lastGood && now - lastGood.fetchedAt < FRESH_MS) return lastGood;
  try {
    if (!gridUrls) {
      const p = (await getJson(POINTS_URL)).properties;
      if (!p?.forecast) throw new Error('NWS points: no forecast URL');
      gridUrls = { forecast: p.forecast, hourly: p.forecastHourly };
    }
    const forecast = await getJson(gridUrls.forecast);
    const periods = forecast?.properties?.periods;
    if (!Array.isArray(periods) || !periods.length) throw new Error('NWS: no periods');
    // Hourly only feeds the "falling" note; the card works without it.
    const hourly = gridUrls.hourly
      ? await getJson(gridUrls.hourly).then(h => h?.properties?.periods ?? []).catch(() => [])
      : [];
    lastGood = { periods, hourly, fetchedAt: now };
    return lastGood;
  } catch (err) {
    console.error('NWS error:', err.message);
    return lastGood && now - lastGood.fetchedAt < STALE_OK_MS ? lastGood : null;
  }
}

const dayPeriod = (periods, date) =>
  periods.find(p => p.isDaytime && dateKey(p.startTime) === date);
// The night that begins on `date` (6 PM onward), not the overnight hours
// before dawn that also carry that date.
const nightPeriod = (periods, date) =>
  periods.find(p => !p.isDaytime && dateKey(p.startTime) === date && hourOf(p.startTime) >= 12);

function fallingNote(dayText, today) {
  const m = /temperatures?\s+falling\s+to\s+(?:around\s+|near\s+)?(-?\d+)(?:\s+by\s+([a-z ]+?))?\s*[.,;]/i.exec(dayText ?? '');
  if (m) return `Falling to ${m[1]}${m[2] ? ` by ${m[2].trim()}` : ''}`;
  // Warmest hour before 6 AM vs warmest from 6 AM–6 PM, from every hourly
  // forecast seen today (the current one starts at this hour).
  let early = -Infinity, day = -Infinity;
  for (const [key, t] of hourlyByHour) {
    if (!key.startsWith(today)) continue;
    const h = Number(key.slice(11));
    if (h < 6) early = Math.max(early, t);
    else if (h < 18) day = Math.max(day, t);
  }
  return early > -Infinity && day > -Infinity && early - day >= 5 ? 'Falling through the day' : null;
}

// Returns a copy of the WeatherKit-built response with NWS highs/lows (and
// today's falling note). Same keys and types as the input.
export function applyNws(data, nws, now = new Date()) {
  if (!nws) return data;
  const { periods, hourly } = nws;
  const today = dateKey(now);
  const hour = hourOf(now);

  for (const p of periods) if (p.isDaytime) dayHighByDate.set(dateKey(p.startTime), p.temperature);
  for (const h of hourly) {
    const t = new Date(h.startTime);
    hourlyByHour.set(`${dateKey(t)}T${String(hourOf(t)).padStart(2, '0')}`, h.temperature);
  }
  for (const k of dayHighByDate.keys()) if (k < today) dayHighByDate.delete(k);
  for (const k of hourlyByHour.keys()) if (k.slice(0, 10) < today) hourlyByHour.delete(k);

  const todayDay = dayPeriod(periods, today);
  const todayHigh = todayDay?.temperature ?? dayHighByDate.get(today) ?? null;
  // Tonight's low at any hour, so midnight–6 AM matches the rest of the day
  // (no "H 40 · L 48" from a warm overnight). Only if tonight isn't listed,
  // fall back to the overnight we're in now.
  const todayNight = nightPeriod(periods, today)
    ?? (hour < 6
      ? periods.find(p => !p.isDaytime && new Date(p.startTime) <= now && now < new Date(p.endTime))
      : undefined);
  const todayLow = todayNight?.temperature ?? null;

  const out = { ...data };
  if (todayHigh != null) out.high = `${todayHigh}°`;
  if (todayLow != null) out.low = `${todayLow}°`;

  out.forecast = (data.forecast ?? []).map(f => {
    const isToday = f.date === today;
    const high = isToday ? todayHigh : dayPeriod(periods, f.date)?.temperature;
    const low = isToday ? todayLow : nightPeriod(periods, f.date)?.temperature;
    return { ...f, high: high ?? f.high, low: low ?? f.low };
  });

  if (hour < 18) {
    const note = fallingNote(todayDay?.detailedForecast, today);
    if (note && data.condition) out.condition = `${data.condition} · ${note}`;
  }
  return out;
}

// Test hook: clears module state between simulated runs.
export function _resetNws() {
  gridUrls = null; lastGood = null; dayHighByDate.clear(); hourlyByHour.clear();
}
