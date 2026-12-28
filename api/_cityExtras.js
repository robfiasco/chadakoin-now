// City events the City of Jamestown has announced but not put on its
// All-in-One Event Calendar ICS feed. The proxy appends these to that feed
// so they reach Events (and Home's next-event card) without an app rebuild:
// the client's curated list (hooks/useCivicData.ts) is compiled into the
// native bundle, but the city ICS is fetched live through /api/proxy.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

import { easternDateKey } from './_eastern.js';

export const CITY_EVENTS_URL =
  'https://www.jamestownny.gov/?plugin=all-in-one-event-calendar&controller=ai1ec_exporter_controller&action=export_events&no_html=true';

const EXTRAS = [
  {
    uid: 'chadakoin-now-2026-christmas-parade@chadakoindigital.com',
    // If the city later posts it, their copy wins and this one is skipped.
    // Both words are required, so the "Gingerbread & Candy Land Holiday
    // Parade" entry doesn't count as a match.
    alreadyListed: /SUMMARY:[^\r\n]*christmas[^\r\n]*parade/i,
    day: '20261205',
    // Stop sending it once the day is over (Eastern date).
    lastDay: '2026-12-05',
    summary: 'Jamestown Christmas Parade & Tree Lighting',
    dtstart: '20261205T180000',
    dtend: '20261205T200000',
    location: 'City Hall / Tracy Plaza, 200 East Third Street, Jamestown, NY 14701',
    description:
      "Floats, Santa and fireworks. The city's Christmas tree on Tracy Plaza is officially lit during the parade.",
    url: 'https://www.jamestownny.gov/holiday-season-takes-shape-as-jamestowns-annual-christmas-tree-is-set-to-arrive-at-city-hall/',
  },
  {
    uid: 'chadakoin-now-2026-12-28-local-law-4-hearing@chadakoindigital.com',
    // The city's own listing for this hearing is still dated Nov 30, so it
    // only counts as "already listed" if the city re-posts it for Dec 28.
    // Separate from the 7:30 voting session the feed already carries.
    alreadyListed: /SUMMARY:[^\r\n]*local law 4/i,
    day: '20261228',
    lastDay: '2026-12-28',
    summary: 'Public Hearing – Local Law 4 of 2026',
    dtstart: '20261228T184500',
    dtend: '20261228T193000',
    location: 'City Council Chambers, 2nd Floor, City Hall',
    description:
      'Hearing on raising the senior citizen property-tax exemption income limit to $28,000 for the 2027 tax year.',
    url: 'https://ecode360.com/JA1371/documents/Agendas',
  },
  {
    uid: 'chadakoin-now-2027-boe-reorganization@chadakoindigital.com',
    // County event, so the city feed won't normally carry it; skip ours if
    // it ever does on the same day.
    alreadyListed: /SUMMARY:[^\r\n]*board of elections[^\r\n]*reorgani/i,
    day: '20270104',
    lastDay: '2027-01-04',
    summary: 'Chautauqua County Board of Elections Reorganization Meeting',
    dtstart: '20270104T090000',
    dtend: '20270104T100000',
    location: 'Chautauqua County Board of Elections, 7 N. Erie St., Mayville, NY 14757',
    description:
      'Annual public reorganizational meeting for commissioners Luz E. Torres and Nacole L. Ellis to select a president and secretary for 2027.',
    url: 'https://chautauquacountyny.gov/board-of-elections/Board-of-Elections',
  },
];

// ICS text escaping (RFC 5545 §3.3.11). The client unescapes "\,".
function esc(s) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function toVevent(e) {
  return [
    'BEGIN:VEVENT',
    `UID:${e.uid}`,
    `DTSTART;TZID=America/New_York:${e.dtstart}`,
    `DTEND;TZID=America/New_York:${e.dtend}`,
    `SUMMARY:${esc(e.summary)}`,
    `LOCATION:${esc(e.location)}`,
    `DESCRIPTION:${esc(e.description)}`,
    `URL:${e.url}`,
    'END:VEVENT',
  ].join('\r\n');
}

// Returns the body with any still-relevant extras added just before
// END:VCALENDAR. Anything that doesn't look like a calendar comes back
// unchanged, so an upstream error page is never altered.
export function withCityExtras(body) {
  if (typeof body !== 'string') return body;
  const endIdx = body.lastIndexOf('END:VCALENDAR');
  if (endIdx === -1) return body;

  const today = easternDateKey();
  const add = EXTRAS.filter(e => {
    if (today > e.lastDay) return false;
    if (body.includes(e.uid)) return false;
    // Match the city's own listing only on the same day. Read the day from
    // DTSTART: every block's DTSTAMP carries the feed's build date, so a
    // plain includes() matched any listing on the day the feed was fetched.
    const listedSameDay = body.split('BEGIN:VEVENT').some(block => {
      const start = block.match(/^DTSTART[^:\r\n]*:(\d{8})/m);
      return e.alreadyListed.test(block) && start?.[1] === e.day;
    });
    return !listedSameDay;
  });
  if (add.length === 0) return body;

  return body.slice(0, endIdx) + add.map(toVevent).join('\r\n') + '\r\n' + body.slice(endIdx);
}
