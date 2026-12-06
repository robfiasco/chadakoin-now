// "With thanks" carousel on Home: local sources the app draws on, credited
// type-only (no station logos). Served by GET /api/partners
// (api/_partners.js); the web updates on deploy, the app reads it from the
// next release on, so wording, order and colors change without a build.
//
// Not an ad slot: it never counts toward paid inventory, and each card's
// footer points businesses to the rate card.
//
// feature picks the animated panel built into the app: 'am-dial' (car radio
// tuned to `frequency` kHz), 'fm-onair' (digital FM readout + ON AIR + EQ),
// 'tiles' (lit category tiles from `tiles`). Anything else gets a plain panel.
//
// Facts checked Dec 2026: WJTN 1240 AM, on air since Dec 1924. WRFA-LP
// 107.9 FM, "Radio For the Arts", Reg Lenna Center for the Arts, since Sept
// 2004. myCHQ describes itself as "Chautauqua County's community hub" for
// events, local businesses and community resources.

export const PARTNERS = [
  {
    id: 'wjtn',
    name: 'WJTN',
    subtitle: 'News radio · Jamestown',
    readout: '1240 AM',
    body: 'On the air in Jamestown since 1924: more than a century of local news, weather and closings.',
    url: 'https://wjtn.com',
    label: 'wjtn.com',
    feature: 'am-dial',
    frequency: 1240,
    theme: {
      accent: '#c52121',
      shell: ['#011734', '#010c1b'],
      orbs: ['#c52121', '#055bca'],
      pill: '#03397F',
      glow: 1,
    },
  },
  {
    id: 'wrfa',
    name: 'WRFA-LP',
    subtitle: 'Community radio · Jamestown',
    readout: 'RADIO FOR THE ARTS',
    body: 'Listener-supported community radio from the Reg Lenna Center for the Arts since 2004.',
    url: 'https://www.wrfalp.com',
    label: 'wrfalp.com',
    feature: 'fm-onair',
    frequency: 107.9,
    theme: {
      accent: '#f96e5b',
      shell: ['#2A1720', '#1E1416'],
      orbs: ['#f96e5b', '#6B2A32'],
      pill: '#7a2f2a',
      glow: 1,
    },
  },
  {
    id: 'mychq',
    name: 'myCHQ',
    subtitle: 'Community hub · Chautauqua County',
    readout: "CHAUTAUQUA'S COMMUNITY HUB",
    body: 'One place for the events, local businesses and community resources of Chautauqua County.',
    url: 'https://mychq.org',
    label: 'mychq.org',
    feature: 'tiles',
    tiles: ['EVENTS', 'BUSINESSES', 'RESOURCES'],
    theme: {
      accent: '#F8F812',
      shell: ['#1B252F', '#0D1B2A'],
      orbs: ['#F8F812', '#1F6F8B'],
      pill: '#3a3d1a',
      // Bright yellow glows harder than red or coral; keep it softer.
      glow: 0.7,
    },
  },
];
