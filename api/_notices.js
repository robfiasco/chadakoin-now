// Seasonal city notices for the Home "Today in Jamestown" strip.
//
// Served from here (not bundled) so adding, editing, or retiring a notice is
// a deploy, not an App Store build. Each notice is gated to an Eastern
// calendar-date window (startsOn..expiresAfter, both inclusive) and its
// badge text is picked server-side from `badges`, so the client just renders
// whatever comes back.
//
// Underscore-prefixed so Vercel doesn't count it as its own function (the
// Hobby plan caps a deployment at 12): app-config.js serves it, and
// vercel.json rewrites /api/notices there, so the public URL is unchanged.

import { easternDateKey } from './_eastern.js';

const LEAF_SOURCE = 'https://www.jamestownny.gov/city-of-jamestown-announces-2026-leaf-collection-schedule/';

const HEAP_OTDA = 'https://otda.ny.gov/programs/heap/';
const HEAP_WRFA = 'https://www.wrfalp.com/heap-accepting-applications-starting-nov-2/';

const COUNCIL_SOURCE = 'https://www.wrfalp.com/city-council-to-vote-on-creating-digital-services-division-at-bpu/';

// Bundled City Services cards (data/cityServices.ts ids) that a server notice
// now supersedes. Not date-gated: the bundled copy stays stale after the
// notice expires, so it should stay hidden too.
const HIDDEN_SERVICES = ['leafcollection'];

const HOLIDAY_LIGHTS_RULES = 'https://www.jamestownny.gov/holidaylights';

const AMNESTY_SOURCE = 'https://www.jamestownny.gov/city-of-jamestown-announces-november-amnesty-days-for-bulk-trash-electronics-recycling/';

const HALLOWEEN_SOURCE ='https://www.jamestownny.gov/city-of-jamestown-announces-5th-annual-riverwalk-trick-or-treat-trail-halloween-trick-or-treating-hours/';

const COUNTY_CLERK_XMAS = 'https://chautauquacountyny.gov/county-clerk/news/chautauqua-county-clerk-announces-adjusted-office-hours-christmas-eve';
const COUNTY_HOLIDAY_HOURS = 'https://chautauquacountyny.gov/alert/holiday-office-hours';
const COUNTY_DSS_XMAS = 'https://chautauquacountyny.gov/social-services/news/chautauqua-county-social-services-announces-adjusted-christmas-eve-office';

const TREE_COLLECTION = 'https://www.jamestownny.gov/city-of-jamestown-announces-annual-christmas-tree-collection/';

const BPU_NEW_YEAR = 'https://www.jamestownnybpu.gov/CivicAlerts.aspx?aid=756';

const RESILIENCY_SURVEY = 'https://bandl.mysocialpinpoint.com/resilient-chautauqua-county';
const RESILIENCY_SOURCE = 'https://chautauquacountyny.gov/county-executive/news/chautauqua-county-seeks-input-countywide-resiliency-plan-community-survey-and';

const NOTICES = [
  // Listed first: soonest and shortest-lived.
  {
    id: 'county-christmas-eve-hours-2026',
    category: 'County',
    title: 'County holiday office hours',
    // Leads with the next change: Christmas Eve, then New Year's Eve, then
    // the Jan 1 closure itself.
    summaries: [
      { from: '2026-12-16', text: 'County offices close at noon Thu Dec 24 and Thu Dec 31, and are closed Fri Dec 25 and Fri Jan 1.' },
      { from: '2026-12-25', text: 'County offices close at noon on New Year’s Eve, Thu Dec 31, and are closed Fri Jan 1. Normal hours resume Mon Jan 4.' },
      { from: '2027-01-01', text: 'County offices are closed today, Fri Jan 1. Normal hours resume Mon Jan 4.' },
    ],
    startsOn: '2026-12-16',
    expiresAfter: '2027-01-01',
    badges: [
      { from: '2026-12-16', label: 'Thu Dec 24' },
      { from: '2026-12-25', label: 'Thu Dec 31' },
      { from: '2027-01-01', label: 'Closed today' },
    ],
    sections: [
      {
        heading: 'Holiday schedule',
        items: [
          'Thu Dec 24 · Close at noon',
          'Fri Dec 25 · Closed',
          'Mon Dec 28 · Normal hours',
          'Thu Dec 31 · Close at noon',
          'Fri Jan 1 · Closed',
          'Mon Jan 4 · Normal hours',
          'Essential and emergency services stay open throughout',
        ],
      },
      {
        heading: 'Christmas Eve: DMV and County Clerk',
        body: 'Open 8:30 a.m.–noon.',
        items: [
          'Jamestown DMV · 512 W. Third St',
          'Dunkirk DMV · 3998 Vineyard Dr',
          'Mayville DMV · Hall R. Clothier Building, 7 N. Erie St',
          'County Clerk and Weights & Measures · Courthouse, 1 N. Erie St, Mayville',
        ],
      },
      {
        // The county revised this notice Dec 16: noon, not 2:30 p.m.
        heading: 'Christmas Eve: Social Services',
        body: 'In person 8:30 a.m.–noon at Jamestown (South County Office Building, 110 E. 4th St), Dunkirk (15 W. Lucas Ave) and Mayville (7 N. Erie St). Phone help until 4:30 p.m. at 716-661-8200.',
      },
    ],
    links: [
      { label: 'County holiday hours', url: COUNTY_HOLIDAY_HOURS },
      { label: 'County Clerk notice', url: COUNTY_CLERK_XMAS },
      { label: 'Social Services notice', url: COUNTY_DSS_XMAS },
    ],
    source: 'Chautauqua County · Dec 16, 2026',
  },
  {
    id: 'bpu-new-year-closure-2026',
    category: 'BPU',
    title: 'BPU offices closed New Year’s Eve and New Year’s Day',
    summaries: [
      { from: '2026-12-28', text: 'BPU offices are closed Thu Dec 31 and Fri Jan 1. Customer Service reopens at 9 a.m. Mon Jan 4.' },
      { from: '2027-01-02', text: 'BPU Customer Service reopens at 9 a.m. Mon Jan 4.' },
    ],
    startsOn: '2026-12-28',
    // Stays through the weekend: until Customer Service reopens Mon Jan 4.
    expiresAfter: '2027-01-03',
    badges: [
      { from: '2026-12-28', label: 'Thu Dec 31' },
      { from: '2026-12-31', label: 'Closed today' },
      { from: '2027-01-02', label: 'Reopens Mon 9am' },
    ],
    sections: [
      {
        heading: 'Holiday schedule',
        items: [
          'Thu Dec 31 · Offices closed',
          'Fri Jan 1 · Offices closed',
          'Mon Jan 4 · Customer Service reopens at 9 a.m.',
        ],
      },
    ],
    links: [{ label: 'BPU notice', url: BPU_NEW_YEAR }],
    source: 'Jamestown BPU · Dec 28, 2026',
  },
  {
    id: 'christmas-tree-collection-2027',
    category: 'City',
    title: 'Christmas tree pickup starts Jan 4',
    summary: 'Parks crews begin collecting trees Mon Jan 4, weather permitting. Put trees on the terrace between the street and sidewalk.',
    startsOn: '2026-12-29',
    // The city gave no end date for collection.
    expiresAfter: '2027-01-31',
    badges: [{ from: '2026-12-29', label: 'Starts Jan 4' }],
    sections: [
      {
        heading: 'How to set out your tree',
        items: [
          'Place it on the terrace between the street and sidewalk',
          'Remove lights, ornaments, tinsel and other decorations',
          'Remove plastic bags, coverings and tree stands',
          'Keep it visible and reachable after snowfall',
        ],
      },
      { heading: 'Questions', body: 'Parks, Recreation & Conservation, 716-483-7523.' },
    ],
    links: [{ label: 'City notice', url: TREE_COLLECTION }],
    source: 'City of Jamestown · Dec 29, 2026',
  },
  {
    id: 'amnesty-day-2026-11-21',
    category: 'Bulk Trash',
    title: 'Amnesty Day at Bergman Park',
    summary: 'Free bulk trash & electronics drop-off · Sat Nov 21, 8am–noon',
    startsOn: '2026-11-15',
    expiresAfter: '2026-11-21',
    badges: [
      { from: '2026-11-15', label: 'This Saturday' },
      { from: '2026-11-21', label: 'Today 8am–noon' },
    ],
    sections: [
      { heading: 'When & where', body: 'Sat Nov 21, 8am–12pm, Bergman Park. Rain, snow or shine.' },
      {
        heading: 'Who',
        body: 'City of Jamestown residents and property owners. Bring a NYS license or ID with a city address, a city yard waste sticker, or a current BPU bill.',
      },
      { heading: 'Accepted', body: 'Bulk trash and electronics for recycling. Free.' },
      {
        heading: 'Not accepted',
        items: [
          'Batteries, propane tanks',
          'Yard waste',
          'Paint, liquids or chemicals of any kind',
          'Hazardous materials',
          'Automotive fluids (motor oil, antifreeze)',
        ],
      },
      { heading: 'Questions', body: 'Department of Development · 716-483-7542' },
    ],
    links: [{ label: 'City announcement', url: AMNESTY_SOURCE }],
    source: 'City of Jamestown · Nov 5, 2026',
  },
  {
    id: 'holiday-lights-2026',
    category: 'Community',
    title: 'Holiday Light & Décor Contest',
    summary: 'Public voting is open Dec 21–31. Winners announced Jan 8.',
    startsOn: '2026-11-12',
    expiresAfter: '2027-01-08',
    badges: [
      { from: '2026-11-12', label: 'Nominate by Dec 11' },
      { from: '2026-12-12', label: 'Voting Dec 21–31' },
      // Voting is over; the card stays up until winners are named Jan 8.
      { from: '2027-01-01', label: 'Winners Jan 8' },
    ],
    sections: [
      {
        heading: 'Nominations closed',
        body: 'The city’s 3rd annual contest. Nominations ran Nov 16 – Dec 11 and are now closed.',
      },
      {
        heading: 'Who can enter',
        body: 'Residential properties inside City of Jamestown limits. The display must be visible from a public street or sidewalk.',
      },
      {
        heading: 'Categories (up to 2 per home)',
        items: [
          'Creativity Unwrapped',
          'Timeless Holiday Charm',
          'Light Up the Neighborhood',
          'Theme Masterpiece',
          'Ultimate Showstopper',
          'Hall of Fame (2024 and 2025 winners)',
        ],
      },
      {
        heading: 'What’s next',
        items: [
          'Finalists picked Dec 14–18',
          'Public online voting Dec 21–31',
          'Winners announced Jan 8, 2027',
        ],
      },
    ],
    links: [{ label: 'Contest rules', url: HOLIDAY_LIGHTS_RULES }],
    source: 'City of Jamestown · Nov 12, 2026',
  },
  {
    id: 'county-resiliency-survey-2027',
    category: 'County',
    title: 'County resiliency plan: share flood and storm spots',
    summary: 'Survey and hazard maps for the Countywide Resiliency Plan. Due Jan 17.',
    startsOn: '2026-12-16',
    expiresAfter: '2027-01-17',
    badges: [{ from: '2026-12-16', label: 'Due Jan 17' }],
    sections: [
      {
        heading: 'What it is',
        body: 'The county’s plan for flooding, extreme heat and severe storms. Take the survey, mark hazards you’ve seen on the Natural Hazard Mapper, and mark places worth protecting on the Asset Mapper.',
      },
      {
        heading: 'Paper copies',
        body: 'Prendergast Library (Jamestown), Bemus Point Public Library, Dunkirk Public Library and Seymour Library (Cassadaga), or by request from the county at 716-363-3621.',
      },
    ],
    links: [
      { label: 'Survey and maps', url: RESILIENCY_SURVEY },
      { label: 'County announcement', url: RESILIENCY_SOURCE },
    ],
    source: 'Chautauqua County · Dec 8, 2026',
  },
  {
    id: 'county-ag-district-inclusion-2027',
    category: 'County',
    title: 'Agricultural District inclusion window',
    summary: 'Landowners can request farmland inclusion in a certified Agricultural District Jan 2–31. Due 4:30 p.m. Jan 31.',
    startsOn: '2026-12-21',
    expiresAfter: '2027-01-31',
    badges: [{ from: '2026-12-21', label: 'Due Jan 31' }],
    sections: [
      {
        heading: 'Eligibility & window',
        body: 'Jan 2–31, 2027 for parcels predominantly consisting of viable agricultural land (separate from the agricultural property tax assessment program).',
      },
      {
        heading: 'How to apply',
        body: 'Submit the Agricultural District Inclusion Worksheet, property description, tax map ID, and parcel location map by 4:30 p.m. Jan 31, 2027 to Chautauqua County Dept. of Planning & Development, Attn: Lauren Sharp, 201 W. Third St., Suite 115, Jamestown, NY 14701, or email sharpl@chqgov.com (716-661-8245).',
      },
    ],
    source: 'Chautauqua County · Dec 21, 2026',
  },
  {
    id: 'council-2026-10-26',
    category: 'City Council',
    title: 'Public hearing: BPU Digital Services Division',
    summary: 'Mon Oct 26 · 5:45pm public hearing, 7:30pm voting session',
    startsOn: '2026-10-26',
    expiresAfter: '2026-10-26',
    badges: [{ from: '2026-10-26', label: 'Tonight 5:45pm' }],
    sections: [
      {
        heading: '5:45pm · Public hearing',
        body: 'On the local law creating a BPU division to own and operate the open-access fiber network. Council Chambers, 2nd floor of City Hall.',
      },
      {
        heading: '6pm · Budget presentations',
        body: 'DPW, Parks and Development. Police Training Room, 4th floor.',
      },
      { heading: '7:30pm · Voting session', body: 'Council Chambers, 2nd floor.' },
      { heading: 'Watch', body: 'All meetings are livestreamed on jamestownny.gov.' },
    ],
    links: [{ label: 'WRFA story', url: COUNCIL_SOURCE }],
    source: 'WRFA · Oct 2026',
  },
  // Listed first: it's the sooner, shorter-lived of the two.
  {
    id: 'halloween-hours-2026',
    category: 'Halloween',
    title: 'Trick-or-treat hours',
    summary: 'Citywide trick-or-treating is Sat Oct 31, 5–7 p.m.',
    startsOn: '2026-10-26',
    expiresAfter: '2026-10-31',
    badges: [
      { from: '2026-10-26', label: 'Sat 5–7pm' },
      { from: '2026-10-31', label: 'Tonight 5–7pm' },
    ],
    sections: [
      { heading: 'Hours', body: 'Sat Oct 31, 5–7 p.m., citywide.' },
      { heading: 'Drivers', body: 'Watch for children and pedestrians.' },
      { heading: 'Weather', body: 'Any weather change is announced by the City of Jamestown.' },
    ],
    links: [{ label: 'City announcement', url: HALLOWEEN_SOURCE }],
    source: 'City of Jamestown · Oct 6, 2026',
  },
  {
    id: 'leaf-collection-2026',
    category: 'Leaf Collection',
    title: 'Leaf collection',
    summary: 'Rake leaves to the terrace behind the curb, not the street',
    startsOn: '2026-10-26',
    expiresAfter: '2026-11-20',
    // Each entry applies from its `from` date until the next one's.
    badges: [
      // A date, not "Mon": "Starts Mon" read as today on a Monday.
      { from: '2026-10-26', label: 'Starts Nov 2' },
      { from: '2026-11-02', label: 'Phase 1 now' },
      { from: '2026-11-09', label: 'Phase 2 now' },
    ],
    sections: [
      {
        heading: 'Phase 1 · Starts Mon Nov 2',
        body: 'Begins in the Foote Ave and Ivy St area and proceeds west and north, clockwise, toward Washington St.',
      },
      {
        heading: 'Phase 2 · Expected Mon Nov 9',
        body: 'Begins in the Foote Ave, Martin Rd and Linwood Ave area and proceeds east and north, counterclockwise, toward the east side of Washington St and the Fluvanna Ave area.',
      },
      {
        heading: 'Prepare your leaves',
        items: [
          'Rake leaves to the terrace behind the curb, not into the street.',
          'Piles must be free of trash, brush, branches, plastic bags and containers, or they will not be collected.',
          'Remove basketball hoops from the public right-of-way.',
        ],
      },
      {
        heading: 'Timing',
        body: 'Dates are approximate and depend on weather and leaf volume. A second round may follow, time and weather permitting.',
      },
      {
        heading: 'Drop-off',
        body: 'The BPU Yard Waste Site closed for the season Nov 14. Use curbside leaf collection instead: rake leaves to the terrace behind the curb.',
      },
    ],
    links: [{ label: 'City schedule', url: LEAF_SOURCE }],
    source: 'City of Jamestown DPW · Oct 20, 2026',
  },
  {
    id: 'heap-2026',
    category: 'Assistance',
    title: 'Heating help (HEAP) is open',
    summary: 'NY Home Energy Assistance Program applications are open now.',
    startsOn: '2026-10-26',
    expiresAfter: '2026-11-30',
    badges: [
      { from: '2026-10-26', label: 'Opens Nov 2' },
      { from: '2026-11-02', label: 'Apply now' },
    ],
    sections: [
      {
        heading: 'Automatic for many',
        body: 'Most SNAP and Public Assistance households get HEAP automatically, with no application needed.',
      },
      {
        heading: 'Who can apply',
        body: 'Other households can apply now. A family of four qualifies with gross income up to $6,852/month ($82,230/yr).',
      },
      {
        heading: 'Higher benefits this year',
        items: [
          'Heating with oil, kerosene or propane: up $90 to $990.',
          'Heating with wood, pellets or coal: up $65 to $700.',
        ],
      },
    ],
    links: [
      { label: 'NYS OTDA HEAP page', url: HEAP_OTDA },
      { label: 'WRFA story', url: HEAP_WRFA },
    ],
    source: 'NYS OTDA · WRFA',
  },
];

// ?now= lets the date windows be tested ahead of time. Ignored on
// production so the live endpoint can't be fed a fake date.
function resolveNow(req) {
  const raw = req.query?.now;
  if (raw && process.env.VERCEL_ENV !== 'production') {
    // A bare YYYY-MM-DD parses as UTC midnight, which is the previous day in
    // Eastern time; pin it to Eastern noon so ?now=2026-12-01 means Dec 1.
    const str = String(raw);
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T12:00:00-05:00` : str);
    if (!isNaN(d.getTime())) return d;
  }
  return new Date();
}

// Latest dated summary that has started; falls back to the plain summary.
function currentSummary(n, today) {
  let text = n.summary;
  for (const s of n.summaries ?? []) if (today >= s.from) text = s.text;
  return text;
}

function currentBadge(badges, today) {
  let label = null;
  for (const b of badges ?? []) if (today >= b.from) label = b.label;
  return label;
}

export function noticesHandler(req, res) {
  try {
    const today = easternDateKey(resolveNow(req));
    const notices = NOTICES
      .filter(n => today >= n.startsOn && today <= n.expiresAfter)
      .map(({ badges, summaries, startsOn, expiresAfter, ...n }) =>
        ({ ...n, summary: currentSummary({ summary: n.summary, summaries }, today), badge: currentBadge(badges, today) }));

    // Short TTL: windows and badges flip at Eastern midnight.
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ notices, hiddenServices: HIDDEN_SERVICES });
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ notices: [], hiddenServices: HIDDEN_SERVICES });
  }
}
