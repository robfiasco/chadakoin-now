import { fillJccCategories } from './_jcc.js';

// JCC's feed mostly uses "W, 6-5" but some sports post "6-5 Win" or
// "4-7 Loss" (and ties as "T, 2-2"). Anything that isn't a W/L/T game
// result — meet placings like "100th", bare "WIN" — returns wl: null.
function parseJCCScore(score) {
  const comma = /^([WLT])\s*,\s*(.*)$/i.exec(score);
  if (comma) return { wl: comma[1].toUpperCase(), final: comma[2].trim() };
  const word = /^(\d+-\d+)\s+(win|loss|tie)$/i.exec(score);
  if (word) return { wl: word[2][0].toUpperCase(), final: word[1] };
  return { wl: null, final: '' };
}

async function fetchJCC(signal) {
  try {
    const res = await fetch('https://jccjayhawks.com/composite?print=rss', { signal });
    if (!res.ok) return { results: [], upcoming: [], records: {} };
    const text = fillJccCategories(await res.text());

    const results = [];
    const upcoming = [];
    const itemRx = /<item>([\s\S]*?)<\/item>/g;
    let m;
    while ((m = itemRx.exec(text)) !== null) {
      const block = m[1];
      // Precompiled regexes — avoids dynamic RegExp construction (ReDoS risk)
      const RX = {
        'ps:score':    /<ps:score[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/ps:score>|<ps:score[^>]*>([^<]*)<\/ps:score>/,
        'pubDate':     /<pubDate[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/pubDate>|<pubDate[^>]*>([^<]*)<\/pubDate>/,
        'ps:opponent': /<ps:opponent[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/ps:opponent>|<ps:opponent[^>]*>([^<]*)<\/ps:opponent>/,
        'category':    /<category[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/category>|<category[^>]*>([^<]*)<\/category>/,
        'link':        /<link[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/link>|<link[^>]*>([^<]*)<\/link>/,
      };
      const get = (tag) => { const match = RX[tag]?.exec(block); return match ? (match[1] ?? match[2] ?? '').trim() : ''; };

      const score    = get('ps:score');
      const pubDate  = get('pubDate');
      const opponent = get('ps:opponent');
      const category = get('category');
      const link     = get('link');

      if (!pubDate) continue;
      const date = new Date(pubDate);
      const now  = new Date();

      const decode = (s) => s
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
      const opponentClean = decode(opponent).replace(/^(at|vs\.?)\s*/i, '');
      // Category is entity-encoded too ("Swimming &amp; Diving").
      const sport = decode(category);

      const hasResult = score && score.trim() !== '';

      if (hasResult && date < now) {
        const { wl, final } = parseJCCScore(score);
        if (!wl) continue;               // placings ("100th"), meet scores, etc.
        if (final === '0-0') continue; // postponed/cancelled/bad data
        results.push({
          date:     date.toISOString(),
          sport:    sport,
          opponent: opponentClean,
          isHome:   !opponent.toLowerCase().startsWith('at '),
          result:   wl,
          score:    final,
          won:      wl === 'W',
          link,
        });
      } else if (!hasResult && date >= now) {
        upcoming.push({
          date:     date.toISOString(),
          sport:    sport,
          opponent: opponentClean,
          isHome:   !opponent.toLowerCase().startsWith('at '),
          link,
        });
      }
    }

    results.sort((a, b) => new Date(b.date) - new Date(a.date));
    upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Per-sport CURRENT-season records. The feed reaches back ~14 months, so
    // counting every result merged two soccer/basketball seasons (men's soccer
    // showed 27-16). Walk each sport newest-first and stop at the first long
    // gap between games — that's the offseason boundary.
    const SEASON_GAP_MS = 60 * 24 * 60 * 60 * 1000;
    const records = {};
    const lastSeen = {};
    for (const r of results) {
      const t = new Date(r.date).getTime();
      const rec = records[r.sport] ??= { w: 0, l: 0, t: 0, done: false };
      if (rec.done) continue;
      if (lastSeen[r.sport] != null && lastSeen[r.sport] - t > SEASON_GAP_MS) { rec.done = true; continue; }
      lastSeen[r.sport] = t;
      if (r.result === 'W') rec.w++;
      else if (r.result === 'L') rec.l++;
      else rec.t++;
    }
    for (const rec of Object.values(records)) delete rec.done;

    // Only show genuinely recent results — otherwise a quiet offseason keeps
    // last season's final score pinned as "recent" indefinitely.
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentResults = results.filter(r => new Date(r.date) >= sevenDaysAgo);

    return {
      results:  recentResults.slice(0, 8),
      upcoming: upcoming.slice(0, 8),
      records,
    };
  } catch {
    return { results: [], upcoming: [], records: {} };
  }
}

async function fetchPlayoffSeries(signal) {
  try {
    const now = new Date();
    const year = now.getFullYear();
    // NHL season ID format: "{startYear}{startYear+1}" e.g. "20262027" for the
    // season that opens in Oct 2026. The season flips over at the draft/free
    // agency in late June/July, well after the prior season's playoffs end —
    // using a fixed "${year-1}${year}" broke every Jul-Dec by pointing at the
    // ALREADY-FINISHED prior season's carousel (which stays queryable forever,
    // so it kept returning BUF's last completed, decided series as if live).
    const seasonStartYear = now.getMonth() >= 6 ? year : year - 1; // getMonth() 6 = July
    const seasonId = `${seasonStartYear}${seasonStartYear + 1}`;
    const res = await fetch(`https://api-web.nhle.com/v1/playoff-series/carousel/${seasonId}`, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    // Pick the highest round BUF appears in — earlier rounds remain in the carousel
    // after they end, so a first-match return would stay stuck on round 1.
    let latest = null;
    for (const round of (data.rounds ?? [])) {
      for (const series of (round.series ?? [])) {
        const top = series.topSeed ?? {};
        const bot = series.bottomSeed ?? {};
        if (top.abbrev !== 'BUF' && bot.abbrev !== 'BUF') continue;
        if (series.winningTeamId != null) continue; // decided — don't show a final score as if it's live
        if (latest && round.roundNumber <= latest.round) continue;
        const bufWins = top.abbrev === 'BUF' ? top.wins : bot.wins;
        const oppWins = top.abbrev === 'BUF' ? bot.wins : top.wins;
        const oppAbbrev = top.abbrev === 'BUF' ? bot.abbrev : top.abbrev;
        latest = {
          round: round.roundNumber,
          roundLabel: round.roundLabel ?? `Round ${round.roundNumber}`,
          opponent: oppAbbrev,
          bufWins,
          oppWins,
          neededToWin: series.neededToWin ?? 4,
        };
      }
    }
    return latest;
  } catch { return null; }
}

export default async function handler(req, res) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let schedRes, standRes, statsRes, jccResults, playoffSeries;
    try {
      [schedRes, standRes, statsRes, jccResults, playoffSeries] = await Promise.all([
        fetch('https://api-web.nhle.com/v1/club-schedule-season/BUF/now', { signal: controller.signal }),
        fetch('https://api-web.nhle.com/v1/standings/now', { signal: controller.signal }),
        fetch('https://api-web.nhle.com/v1/club-stats/BUF/now', { signal: controller.signal }),
        fetchJCC(controller.signal),
        fetchPlayoffSeries(controller.signal),
      ]);
    } finally {
      clearTimeout(timeout);
    }

    if (!schedRes.ok) {
      return res.status(502).json({ error: 'NHL API failed', status: schedRes.status });
    }

    const schedJson = await schedRes.json();
    const standJson = standRes.ok ? await standRes.json() : null;
    const statsJson = statsRes.ok ? await statsRes.json() : null;

    const topScorers = (statsJson?.skaters ?? [])
      .sort((a, b) => (b.points ?? 0) - (a.points ?? 0))
      .slice(0, 5)
      .map(p => ({
        name:     `${p.firstName?.default ?? ''} ${p.lastName?.default ?? ''}`.trim(),
        position: p.positionCode ?? '',
        goals:    p.goals ?? 0,
        assists:  p.assists ?? 0,
        points:   p.points ?? 0,
        headshot: p.headshot ?? '',
      }));

    const games = schedJson.games ?? [];

    // Second gate on top of fetchPlayoffSeries' own season/decided-series checks:
    // only trust a playoff series if BUF's own season schedule currently has a
    // playoff game (gameType 3) near "now" — regular season (gameType 2) and
    // preseason (gameType 1) games never satisfy this.
    const nowMs = Date.now();
    const twoWeeksMs = 14 * 24 * 60 * 60 * 1000;
    const isCurrentlyPlayoffs = games.some(g => {
      if (g.gameType !== 3) return false;
      const t = new Date(g.startTimeUTC ?? g.gameDate).getTime();
      return Math.abs(t - nowMs) <= twoWeeksMs;
    });

    const past = games
      .filter(g => g.gameState === 'FINAL' || g.gameState === 'OFF')
      .sort((a, b) => new Date(b.gameDate) - new Date(a.gameDate));

    const upcoming = games
      .filter(g => g.gameState === 'FUT' || g.gameState === 'PRE')
      .sort((a, b) => new Date(a.gameDate) - new Date(b.gameDate));

    const live = games.filter(g => g.gameState === 'LIVE' || g.gameState === 'CRIT');
    const liveGameRaw = live[0] ?? null;

    // Fetch period/clock for live game from gamecenter endpoint
    let liveDetails = null;
    if (liveGameRaw?.id) {
      try {
        const lgRes = await fetch(
          `https://api-web.nhle.com/v1/gamecenter/${liveGameRaw.id}/landing`,
          { signal: controller.signal }
        );
        if (lgRes.ok) {
          const lg = await lgRes.json();
          liveDetails = {
            period:          lg.periodDescriptor?.number       ?? 1,
            periodType:      lg.periodDescriptor?.periodType   ?? 'REG',
            timeRemaining:   lg.clock?.timeRemaining           ?? '',
            inIntermission:  lg.clock?.inIntermission          ?? false,
          };
        }
      } catch {}
    }

    let record = '';
    let standing = '';
    if (standJson?.standings) {
      const sabres = standJson.standings.find(t => t.teamAbbrev?.default === 'BUF');
      if (sabres) {
        record = `${sabres.wins}-${sabres.losses}-${sabres.otLosses}`;
        standing = sabres.wildCardSequence
          ? `${sabres.conferenceName} WC${sabres.wildcardSequence ?? ''}`
          : `${sabres.divisionName} · ${sabres.divisionSequence ?? ''}`;
      }
    }

    function parseGame(g) {
      if (!g) return null;
      const isBufHome = g.homeTeam?.abbrev === 'BUF';
      const us   = isBufHome ? g.homeTeam : g.awayTeam;
      const them = isBufHome ? g.awayTeam : g.homeTeam;
      const state = g.gameState ?? '';
      const status = (state === 'FINAL' || state === 'OFF') ? 'final'
                   : (state === 'LIVE' || state === 'CRIT') ? 'live'
                   : 'upcoming';
      const ourScore   = us?.score   != null ? String(us.score)   : '';
      const theirScore = them?.score != null ? String(them.score) : '';
      const won = status === 'final' ? Number(ourScore) > Number(theirScore) : null;

      return {
        date:         g.startTimeUTC ?? `${g.gameDate}T19:00:00Z`,
        status,
        opponentAbbr: them?.abbrev ?? '???',
        opponentName: them?.commonName?.default ?? them?.placeName?.default ?? 'Opponent',
        opponentLogo: them?.logo ?? '',
        ourScore,
        theirScore,
        isHome:       isBufHome,
        won,
        venue:        g.venue?.default ?? '',
        broadcast:    g.tvBroadcasts?.[0]?.network ?? '',
      };
    }

    const liveGame = liveGameRaw
      ? { ...parseGame(liveGameRaw), ...(liveDetails ?? {}) }
      : null;

    const result = {
      record,
      standing,
      liveGame,
      recentGame:    parseGame(past[0]),
      nextGame:      parseGame(upcoming[0]),
      topScorers,
      jcc:           jccResults,
      playoffSeries: isCurrentlyPlayoffs ? (playoffSeries ?? null) : null,
    };

    // Tighter cache during live games so scores refresh quickly
    const cacheMaxAge = liveGame ? 30 : 120;
    const cacheSwr    = liveGame ? 15 : 60;
    res.setHeader('Cache-Control', `public, s-maxage=${cacheMaxAge}, stale-while-revalidate=${cacheSwr}`);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200).json(result);

  } catch {
    res.status(502).json({ error: 'Sports data fetch failed' });
  }
}
