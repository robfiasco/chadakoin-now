import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CITY_EVENTS_URL, withCityExtras } from './_cityExtras.js';
import { isMychqEvents, normalizeMychqVenues, dropChristmasRepeats } from './_mychq.js';
import { isFentonEvents, dropEndedFentonExhibits, nameFentonClosures } from './_fenton.js';
import { expandRecurringEvents } from './_rrule.js';
import { isJccFeed, fillJccCategories } from './_jcc.js';
import { CITY_SNAPSHOT_AT, citySnapshotIcs, isCityCalendar } from './_citySnapshot.js';

// CORS proxy for RSS/JSON feeds.
// Add new sources to ALLOWED_HOSTS when integrating new data feeds.
const ALLOWED_HOSTS = new Set([
  'wrfalp.com',
  'www.wrfalp.com',
  'jamestownny.gov',
  'www.jamestownny.gov',
  // No BPU hosts: jamestownnybpu.gov is reached only by the relay on the
  // chadakoindigital.com server, and the app reads its copies via api/bpu.js.
  'www.roberthjackson.org',
  'roberthjackson.org',
  'jccjayhawks.com',
  'www.jccjayhawks.com',
  'www.dec.ny.gov',
  'dec.ny.gov',
  'www.dot.ny.gov',
  'dot.ny.gov',
  'www.wgrz.com',
  'wgrz.com',
  'api.weather.gov',
  'jfmny.org',
  'www.jfmny.org',
  'prendergastlibrary.org',
  'www.prendergastlibrary.org',
  'rss.libsyn.com',
  'reglenna.com',
  'www.reglenna.com',
  'chautauquacountyny.gov',
  'www.chautauquacountyny.gov',
  'wnynewsnow.com',
  'www.wnynewsnow.com',
  'wjtn.com',
  'www.wjtn.com',
  'mediaonegroupradio.com',
  'www.mediaonegroupradio.com',
  'mychq.org',
  'www.mychq.org',
  // Fenton History Center events feed. Both forms: FEEDS.fenton uses the
  // bare host, the hardcoded detail links elsewhere use www.
  'fentonhistorycenter.org',
  'www.fentonhistorycenter.org',
]);

const rateLimitMap = new Map();
const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;
const CLEANUP_INTERVAL = 5 * 60_000;

const UPSTREAM_TIMEOUT_MS = 8_000;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);

const MAX_REDIRECTS = 5;

function isAllowedUrl(u) {
  return u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname);
}

// Redirects are followed by hand so every hop is checked against the
// allowlist; letting fetch follow them would let an approved host bounce
// the proxy to any address.
async function fetchUpstream(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    let current = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const r = await fetch(current, {
        signal: ctrl.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'ChadakoinNow/1.0',
          'Accept': 'text/calendar, application/rss+xml, application/xml, application/json, text/xml, */*',
        },
      });
      const location = r.status >= 300 && r.status < 400 ? r.headers.get('location') : null;
      if (!location) return r;
      const next = new URL(location, current);
      if (!isAllowedUrl(next)) throw new Error(`redirect to non-allowlisted ${next.protocol}//${next.hostname}`);
      current = next.toString();
    }
    throw new Error('too many redirects');
  } finally {
    clearTimeout(t);
  }
}

// Last-good-response cache. Civic hosts sometimes drop connections from
// Vercel's IP ranges for hours at a time, so a hard 502 blanks the section. Serving the last good copy keeps it populated.
// Memory covers a warm instance; /tmp survives instance reuse but not cold
// starts on a new box — best effort, never authoritative.
const lastGood = new Map();
const LAST_GOOD_MAX_ENTRIES = 100;
const LAST_GOOD_MAX_BYTES = 1_000_000;
const DISK_CACHE_DIR = path.join(os.tmpdir(), 'proxy-last-good');

function cacheFile(url) {
  return path.join(DISK_CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex') + '.json');
}

async function saveLastGood(url, entry) {
  if (entry.body.length > LAST_GOOD_MAX_BYTES) return;
  lastGood.delete(url);
  lastGood.set(url, entry);
  if (lastGood.size > LAST_GOOD_MAX_ENTRIES) lastGood.delete(lastGood.keys().next().value);
  try {
    await fs.mkdir(DISK_CACHE_DIR, { recursive: true });
    await fs.writeFile(cacheFile(url), JSON.stringify(entry));
  } catch {}
}

async function loadLastGood(url) {
  const mem = lastGood.get(url);
  if (mem) return mem;
  try {
    return JSON.parse(await fs.readFile(cacheFile(url), 'utf8'));
  } catch {
    return null;
  }
}

// Per-feed fixes, applied to fresh and stale responses alike; every other
// feed passes through as-is.
function finalBody(target, body) {
  if (target === CITY_EVENTS_URL) return withCityExtras(expandRecurringEvents(body));
  if (isMychqEvents(target)) return dropChristmasRepeats(normalizeMychqVenues(body));
  if (isFentonEvents(target)) return nameFentonClosures(dropEndedFentonExhibits(body));
  if (isJccFeed(target)) return fillJccCategories(body);
  return body;
}

// Whether a 200 body is really the feed. The city calendar export has
// answered 200 with its HTML homepage, which must count as a failure so it
// never replaces the last good ICS; other feeds accept any 200.
function isUsableBody(target, body) {
  return target === CITY_EVENTS_URL ? isCityCalendar(body) : true;
}

function sendStale(res, entry, target) {
  res.setHeader('Content-Type', entry.contentType);
  res.setHeader('X-Proxy-Stale', '1');
  res.setHeader('X-Proxy-Stale-As-Of', String(entry.fetchedAt));
  // Short edge cache: spares every visitor the upstream timeout wait while
  // the host is down, but rechecks every few minutes.
  res.setHeader('Cache-Control', 'public, s-maxage=300');
  return res.status(200).send(finalBody(target, entry.body));
}

let lastCleanup = Date.now();
function isRateLimited(ip) {
  const now = Date.now();
  if (now - lastCleanup > CLEANUP_INTERVAL) {
    for (const [key, val] of rateLimitMap) {
      if (now > val.resetAt) rateLimitMap.delete(key);
    }
    lastCleanup = now;
  }
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

export default async function handler(req, res) {
  // Responses carry other sites' content under our origin. The app only
  // reads them with fetch(), so tell browsers never to render or run them:
  // a proxied HTML page opened directly would otherwise execute its scripts
  // as now.chadakoindigital.com.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() ?? 'unknown';
  if (isRateLimited(ip)) {
    return res.status(429).send('Too many requests');
  }

  const { url } = req.query;
  if (!url) return res.status(400).send('Missing url param');

  let parsed;
  try {
    parsed = new URL(decodeURIComponent(url));
  } catch {
    return res.status(400).send('Invalid url');
  }

  if (parsed.protocol !== 'https:') {
    return res.status(403).send('Only https URLs are allowed');
  }

  if (!ALLOWED_HOSTS.has(parsed.hostname)) {
    return res.status(403).send('Host not permitted');
  }

  const target = parsed.toString();
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Expose-Headers', 'X-Proxy-Stale, X-Proxy-Stale-As-Of');

  let upstream = null;
  let body = '';
  try {
    try {
      upstream = await fetchUpstream(target);
      if (RETRYABLE_STATUSES.has(upstream.status)) {
        console.warn(`[proxy] ${parsed.hostname} returned ${upstream.status}, retrying once`);
        upstream = await fetchUpstream(target);
      }
    } catch (err) {
      // Network/TLS/timeout error on the first attempt — one retry after a
      // short backoff before giving up.
      console.warn(`[proxy] ${parsed.hostname} fetch failed (${err?.name ?? 'Error'}: ${err?.message ?? err}), retrying once`);
      await new Promise(r => setTimeout(r, 300));
      upstream = await fetchUpstream(target);
    }
    body = await upstream.text();
  } catch (err) {
    console.error(`[proxy] ${parsed.hostname} fetch failed after retry: ${err?.name ?? 'Error'}: ${err?.message ?? err}`);
    upstream = null;
  }

  if (upstream?.ok && !isUsableBody(target, body)) {
    console.warn(`[proxy] ${parsed.hostname} returned ${upstream.status} without a calendar, using fallback`);
  } else if (upstream?.ok) {
    const contentType = upstream.headers.get('content-type') ?? 'text/plain';
    await saveLastGood(target, { body, contentType, fetchedAt: Date.now() });
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    return res.status(upstream.status).send(finalBody(target, body));
  }

  if (upstream) console.warn(`[proxy] ${parsed.hostname} final status ${upstream.status}`);

  const cached = await loadLastGood(target);
  if (cached && isUsableBody(target, cached.body)) return sendStale(res, cached, target);
  if (target === CITY_EVENTS_URL) {
    return sendStale(res, { body: citySnapshotIcs(), contentType: 'text/calendar; charset=utf-8', fetchedAt: CITY_SNAPSHOT_AT }, target);
  }

  // No good copy yet — pass through the upstream's own error status, or 502
  // when it never answered.
  if (upstream) {
    res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'text/plain');
    return res.status(upstream.status).send(body);
  }
  return res.status(502).send('Proxy fetch failed');
}
