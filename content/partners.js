// "With thanks" card on Home: one local source per week, with a line about
// its history in the community. Served by GET /api/partners (api/_partners.js); the
// web updates on deploy, the app reads it from the next release on.
//
// Not an ad slot: it never counts toward paid inventory, and its quiet
// "Advertise" link points businesses to the real slots.
//
// Rotation is by Eastern week (Monday to Sunday), in list order: WRFA-LP,
// myCHQ, WJTN. Adding or removing a partner shifts which one lands on
// which week; that's fine.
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
    id: 'wjtn',
    name: 'WJTN',
    kind: 'News radio · Jamestown',
    credit: 'On the air in Jamestown since 1924: more than a century of local news, weather and closings.',
    url: 'https://wjtn.com/',
    accent: '#fbbf24',
  },
];
