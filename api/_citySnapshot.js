// Fallback for the City of Jamestown calendar export. Since Dec 18, 2026 the
// export URL answers 200 with the city's HTML homepage instead of ICS, and
// the proxy's last-good copy was overwritten by that page. When the export
// isn't real ICS and no good copy is cached, the proxy serves this snapshot
// so city meetings stay on Events. Once the city export returns ICS again it
// is served live and this file is never used.
//
// Holds the upcoming timed meetings Events listed from the Dec 17, 2026
// export (all-day closures are skipped by the app anyway). Ended meetings
// drop off by Eastern time.
//
// Underscore prefix: Vercel doesn't count this as a function (Hobby cap).

export const CITY_SNAPSHOT_AT = Date.parse('2026-12-17T12:00:00-05:00');

const MEETINGS = [
  {
    uid: 'city-snapshot-20261228-council-voting@chadakoindigital.com',
    summary: 'City Council Voting Session',
    dtstart: '20261228T193000',
    dtend: '20261228T203000',
    location: 'City Hall - City Council Chambers - 2nd Floor',
  },
  {
    uid: 'city-snapshot-20270105-parks-commission@chadakoindigital.com',
    summary: 'Parks Commission Meeting',
    dtstart: '20270105T170000',
    dtend: '20270105T180000',
    location: 'Parks Office @ 115 Fairmount Avenue',
  },
  {
    uid: 'city-snapshot-20270106-dri-lpc-6@chadakoindigital.com',
    summary: 'DRI LPC Meeting #6',
    dtstart: '20270106T130000',
    dtend: '20270106T143000',
  },
  {
    uid: 'city-snapshot-20270125-gjzcc@chadakoindigital.com',
    summary: 'Greater Jamestown Zone Capital Corporation Meeting',
    dtstart: '20270125T140000',
    dtend: '20270125T150000',
    location: 'Municipal Building - 4th Floor @ Police Training Room',
  },
];

// The real export is ICS; anything else (the HTML homepage) is a failure.
export function isCityCalendar(body) {
  return typeof body === 'string' && body.includes('BEGIN:VCALENDAR');
}

// ICS text escaping (RFC 5545 §3.3.11). The client unescapes "\,".
const esc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');

// "20261228T203000" for the Eastern wall-clock time of `d`.
function easternStamp(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}${p.month}${p.day}T${p.hour % 24 === 0 ? '00' : p.hour}${p.minute}${p.second}`;
}

export function citySnapshotIcs(now = new Date()) {
  const nowStamp = easternStamp(now);
  const events = MEETINGS.filter(m => m.dtend > nowStamp).map(m => [
    'BEGIN:VEVENT',
    `UID:${m.uid}`,
    `DTSTART;TZID=America/New_York:${m.dtstart}`,
    `DTEND;TZID=America/New_York:${m.dtend}`,
    `SUMMARY:${esc(m.summary)}`,
    ...(m.location ? [`LOCATION:${esc(m.location)}`] : []),
    'END:VEVENT',
  ].join('\r\n'));
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chadakoin Now//City calendar snapshot 2026-12-17//EN',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
