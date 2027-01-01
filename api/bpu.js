// BPU feeds, served only from the relay's saved copies.
//
// jamestownnybpu.gov drops connections from Vercel, so the relay on the
// chadakoindigital.com server (tools/bpu-relay/, cron every 10 min) is the
// only thing that ever contacts BPU. It writes each feed to a static file and
// only replaces it after a good fetch, plus bpu-status.json with the time of
// each feed's last success. This endpoint reads those files and never calls
// BPU itself, so opening the app sends nothing to jamestownnybpu.gov.
//
//   /api/bpu-alerts   → ?feed=alerts    AlertsData + fetchedAt
//   /api/bpu-meetings → ?feed=meetings  { items, fetchedAt }
// (rewrites in vercel.json)

import { XMLParser } from 'fast-xml-parser';

// Overridable only for local testing of the "relay unreadable" path.
const RELAY_BASE = () => process.env.BPU_RELAY_BASE || 'https://chadakoindigital.com/feeds/';
export const FEEDS = {
  alerts: { file: 'bpu-alerts.xml', statusKey: 'alerts' },
  meetings: { file: 'bpu-meetings.xml', statusKey: 'meetings' },
};
const RELAY_TIMEOUT_MS = 5_000;
const ALERT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // same 7-day window the app used

// Alerts posted within the window. Shared with /api/notices so Home's BPU
// notices and /api/bpu-alerts agree on what counts as active.
export function activeAlerts(items, now = Date.now()) {
  const cutoff = now - ALERT_WINDOW_MS;
  return items.filter(a => Date.parse(a.pubDate) >= cutoff);
}

const parser = new XMLParser({ ignoreAttributes: true, processEntities: true });

async function fetchWithTimeout(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), RELAY_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'ChadakoinNow/1.0' } });
  } finally {
    clearTimeout(t);
  }
}

const text = v => (v == null ? '' : typeof v === 'object' ? String(v['#text'] ?? '') : String(v));

function stripHtml(s) {
  return text(s)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
}

// Reads one relay feed: its RSS items and when the relay last fetched it
// successfully. Throws if the copy can't be read or isn't RSS.
export async function readRelay({ file, statusKey }) {
  const base = RELAY_BASE();
  const [feedRes, statusRes] = await Promise.all([
    fetchWithTimeout(base + file),
    fetchWithTimeout(base + 'bpu-status.json').catch(() => null),
  ]);
  if (!feedRes.ok) throw new Error(`relay ${file}: HTTP ${feedRes.status}`);
  const body = await feedRes.text();
  const doc = parser.parse(body);
  if (!doc?.rss?.channel) throw new Error(`relay ${file}: not RSS`);
  const raw = doc.rss.channel.item;
  const items = (Array.isArray(raw) ? raw : raw ? [raw] : []).map(i => ({
    title: stripHtml(i.title),
    description: stripHtml(i.description ?? i['content:encoded'] ?? ''),
    pubDate: text(i.pubDate),
    link: text(i.link),
  }));

  // The relay only rewrites a file after a good fetch, so its last-success
  // time is the copy's age; the file's Last-Modified is the fallback.
  let fetchedAt = null;
  try {
    if (statusRes?.ok) fetchedAt = Number((await statusRes.json())?.[statusKey]?.lastSuccessMs) || null;
  } catch {}
  if (!fetchedAt) fetchedAt = Date.parse(feedRes.headers.get('last-modified') ?? '') || null;
  return { items, fetchedAt };
}

export default async function handler(req, res) {
  const feed = FEEDS[req.query?.feed];
  if (!feed) return res.status(400).json({ error: 'Unknown feed' });

  try {
    const { items, fetchedAt } = await readRelay(feed);
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    if (req.query.feed === 'meetings') {
      return res.status(200).json({ items: items.map(({ title, pubDate }) => ({ title, pubDate })), fetchedAt });
    }
    const active = activeAlerts(items);
    return res.status(200).json({ hasActiveAlerts: active.length > 0, activeAlerts: active, fetchedAt });
  } catch (err) {
    console.error(`[bpu] ${feed.file} unreadable: ${err?.name ?? 'Error'}: ${err?.message ?? err}`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'BPU relay copy unavailable' });
  }
}
