// "With thanks" card on Home: one local source per week, with a line about
// its history in the community. Served by GET /api/partners (api/_partners.js); the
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
    credit: 'Listener-supported community radio, on the air since 2004 and covering Jamestown\'s news and civic life ever since.',
    url: 'https://www.wrfalp.com/',
    accent: '#fb7185',
  },
  {
    id: 'mychq',
    name: 'myCHQ',
    kind: 'Events · Chautauqua County',
    credit: 'Bringing Chautauqua County\'s events, local businesses and resources together in one place.',
    url: 'https://mychq.org/',
    accent: '#34d399',
  },
  {
    id: 'prendergast',
    name: 'James Prendergast Library',
    kind: 'Public library · Jamestown',
    credit: 'Serving Jamestown since its doors opened in 1891, with books, programs and classes for all ages.',
    url: 'https://prendergastlibrary.org/',
    accent: '#a78bfa',
  },
  {
    id: 'reglenna',
    name: 'Reg Lenna Center for the Arts',
    kind: 'Performing arts · Downtown Jamestown',
    credit: 'Bringing shows and films to downtown Jamestown since the Palace Theatre opened in 1923.',
    url: 'https://reglenna.com/',
    accent: '#fbbf24',
  },
  {
    id: 'fenton',
    name: 'Fenton History Center',
    kind: 'Local history · Jamestown',
    credit: 'Keeping Jamestown\'s past alive in the 1863 mansion of Governor Reuben Fenton.',
    url: 'https://fentonhistorycenter.org/',
    accent: '#fb923c',
  },
  {
    id: 'jackson',
    name: 'Robert H. Jackson Center',
    kind: 'History & civic education · Jamestown',
    credit: 'Since 2001, sharing the story of Jamestown\'s own Supreme Court justice and chief prosecutor at Nuremberg.',
    url: 'https://www.roberthjackson.org/',
    accent: '#22d3ee',
  },
  {
    id: 'jcc',
    name: 'JCC Jayhawks',
    kind: 'College athletics · Jamestown',
    credit: 'Jamestown Community College\'s teams: basketball, baseball, soccer, volleyball, hockey and more.',
    url: 'https://www.jccjayhawks.com/',
    accent: '#a78bfa',
  },
  {
    id: 'wnynewsnow',
    name: 'WNY News Now',
    kind: 'Local news · Jamestown',
    credit: 'Locally owned and reporting on Jamestown and the Southern Tier since 2016.',
    url: 'https://wnynewsnow.com/',
    accent: '#2dd4bf',
  },
  {
    id: 'wjtn',
    name: 'WJTN',
    kind: 'News radio · Jamestown',
    credit: 'On the air in Jamestown since 1924: more than a century of local news, weather and closings.',
    url: 'https://wjtn.com/',
    accent: '#fb7185',
  },
];
