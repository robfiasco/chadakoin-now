// "With thanks" card on Home: one local source per week, credited for what
// it brings to the app. Served by GET /api/partners (api/_partners.js); the
// web updates on deploy, the app reads it from the next release on.
//
// Not an ad slot: it never counts toward paid inventory, and its quiet
// "Advertise" link points businesses to the real slots.
//
// Rotation is by Eastern week (Monday to Sunday), in list order. Adding or
// removing a partner shifts which one lands on which week; that's fine.
//
// accent: one of the app's category colors (lib/colors.ts), not the
// partner's brand color, so every card sits naturally in the theme.

export const PARTNERS = [
  {
    id: 'wrfa',
    name: 'WRFA-LP',
    kind: 'Community radio · Jamestown',
    credit: "Much of the local news in the News tab comes from WRFA's newsroom.",
    cta: 'Visit WRFA',
    url: 'https://www.wrfalp.com/',
    accent: '#fb7185',
  },
  {
    id: 'mychq',
    name: 'myCHQ',
    kind: 'Chautauqua County events',
    credit: 'Many of the concerts, markets and meetups on the Events tab come from the myCHQ calendar.',
    cta: 'Browse myCHQ',
    url: 'https://mychq.org/',
    accent: '#34d399',
  },
  {
    id: 'prendergast',
    name: 'James Prendergast Library',
    kind: 'Public library · Jamestown',
    credit: 'Library programs, classes and news show up in Events and News thanks to the Prendergast.',
    cta: 'Visit the library',
    url: 'https://prendergastlibrary.org/',
    accent: '#a78bfa',
  },
  {
    id: 'reglenna',
    name: 'Reg Lenna Center for the Arts',
    kind: 'Performing arts · Downtown Jamestown',
    credit: "Shows, films and performances on the Events tab come straight from the Reg's calendar.",
    cta: "See what's on",
    url: 'https://reglenna.com/',
    accent: '#fbbf24',
  },
  {
    id: 'fenton',
    name: 'Fenton History Center',
    kind: 'Local history · Jamestown',
    credit: 'Talks, tours and history programs on the Events tab come from the Fenton History Center.',
    cta: 'Visit the Fenton',
    url: 'https://fentonhistorycenter.org/',
    accent: '#fb923c',
  },
  {
    id: 'jackson',
    name: 'Robert H. Jackson Center',
    kind: 'History & civic education · Jamestown',
    credit: "Lectures, screenings and programs on the Events tab come from the Jackson Center's calendar.",
    cta: 'Visit the Jackson Center',
    url: 'https://www.roberthjackson.org/',
    accent: '#22d3ee',
  },
  {
    id: 'jcc',
    name: 'JCC Jayhawks',
    kind: 'Jamestown Community College athletics',
    credit: 'Jayhawks scores and schedules on the Sports tab come from JCC Athletics.',
    cta: 'Go Jayhawks',
    url: 'https://www.jccjayhawks.com/',
    accent: '#a78bfa',
  },
  {
    id: 'wnynewsnow',
    name: 'WNY News Now',
    kind: 'Local news · Western New York',
    credit: "Jamestown stories in the News tab include WNY News Now's local reporting.",
    cta: 'Read WNY News Now',
    url: 'https://wnynewsnow.com/',
    accent: '#2dd4bf',
  },
  {
    id: 'wjtn',
    name: 'WJTN',
    kind: 'News radio · Jamestown',
    credit: "WJTN's local headlines help keep the News tab current, especially when other sources are quiet.",
    cta: 'Visit WJTN',
    url: 'https://wjtn.com/',
    accent: '#fb7185',
  },
];
