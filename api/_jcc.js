// JCC's composite RSS leaves <category> empty (<category />) on some
// schedule items, mostly upcoming games, so the Sports tab showed a blank
// sport with the generic 🏅. The sport is in the item's link
// (/sports/cice/2026-27/schedule), so fill the empty ones from that.
// Items that already have a category are left alone.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

export const JCC_FEED_URL = 'https://www.jccjayhawks.com/composite?print=rss';

const SPORT_BY_SLUG = {
  cice: 'Ice Hockey',
  mxc: "Men's Cross Country",
  wxc: "Women's Cross Country",
};

export function isJccFeed(target) {
  try {
    const u = new URL(target);
    return u.hostname.replace(/^www\./, '') === 'jccjayhawks.com' && u.pathname === '/composite'
      && u.searchParams.get('print') === 'rss';
  } catch {
    return false;
  }
}

const EMPTY_CATEGORY = /<category\s*\/>|<category>\s*<\/category>|<category><!\[CDATA\[\s*\]\]><\/category>/;

export function fillJccCategories(body) {
  if (typeof body !== 'string') return body;
  return body.replace(/<item>[\s\S]*?<\/item>/g, item => {
    const slug = /<link>[^<]*\/sports\/([a-z0-9]+)\//.exec(item)?.[1];
    const sport = slug && SPORT_BY_SLUG[slug];
    if (!sport) return item;
    if (EMPTY_CATEGORY.test(item)) return item.replace(EMPTY_CATEGORY, `<category>${sport}</category>`);
    // No <category> tag at all: add one after <link>.
    if (!/<category[\s>/]/.test(item)) return item.replace(/(<\/link>)/, `$1<category>${sport}</category>`);
    return item;
  });
}
