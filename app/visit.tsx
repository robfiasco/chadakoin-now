import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemedBackground } from '../components/ThemedBackground';
import { useTheme } from '../lib/ThemeContext';
import { PLACES, CANNABIS_RULES, Place } from '../data/places';
import { dark } from '../lib/colors';
import { openLink } from '../lib/openLink';
import { FEATURED_SLOTS } from '../lib/adPricing';
import {
  CAT_COLOR, FilterCat, HOTEL_ICON, IconName, PARK_ICON,
  mapCategory, placeIcon, shortAddress,
} from '../lib/placeStyle';
import { Placement, visiblePlacements } from '../lib/placementRules';
import { usePlacements } from '../lib/usePlacements';
import { BusinessEvent, trackBusinessEvent } from '../lib/analytics';
import { DEV_VISIT, cycleDevVisitPreview, devPreviewPlaces, useDevVisitPreview } from '../lib/devVisitPreview';
import { EnhancedCard, ListingGroup, ListingRow } from '../components/visit/Listings';
import FeedbackScreen from './feedback';
import RateCardScreen from './rate-card';

function openMaps(query: string) {
  openLink(`https://maps.google.com/?q=${encodeURIComponent(query)}`);
}

const FILTERS: { key: FilterCat; label: string }[] = [
  { key: 'all',      label: 'All'      },
  { key: 'eat',      label: 'Eat'      },
  { key: 'drink',    label: 'Drink'    },
  { key: 'stay',     label: 'Stay'     },
  { key: 'explore',  label: 'Explore'  },
  { key: 'cannabis', label: '🌿 21+'   },
];

// ─── Open Now logic ───────────────────────────────────────────────
const DAY_MAP: Record<string, number> = {
  sun: 0, sunday: 0, saturdays: 6, sat: 6, saturday: 6,
  fri: 5, friday: 5, thu: 4, thursday: 4,
  wed: 3, wednesday: 3, tue: 2, tuesday: 2, mon: 1, monday: 1,
};

function parseTimeMins(str: string, hint?: 'am' | 'pm'): number {
  const m = str.match(/(\d+)(?::(\d+))?\s*(am|pm)?/i);
  if (!m) return -1;
  let h = parseInt(m[1]);
  const mins = m[2] ? parseInt(m[2]) : 0;
  const mer = (m[3]?.toLowerCase() ?? hint) as 'am' | 'pm' | undefined;
  if (mer === 'pm' && h !== 12) h += 12;
  if (mer === 'am' && h === 12) h = 0;
  return h * 60 + mins;
}

function daysInRange(str: string): number[] {
  const s = str.trim().toLowerCase();
  if (s === 'daily') return [0,1,2,3,4,5,6];
  const parts = s.split(/[–\-]/);
  if (parts.length === 2) {
    const a = DAY_MAP[parts[0].trim()]; const b = DAY_MAP[parts[1].trim()];
    if (a === undefined || b === undefined) return [];
    const out: number[] = []; let d = a;
    while (d !== b) { out.push(d); d = (d + 1) % 7; }
    out.push(b); return out;
  }
  const single = DAY_MAP[s]; return single !== undefined ? [single] : [];
}

function isOpenNow(hours?: string): boolean | null {
  if (!hours) return null;
  if (/24.hour|24\/7|always/i.test(hours)) return true;
  if (/check website|day.of.show|varies|call/i.test(hours)) return null;

  const now = new Date();
  const dow = now.getDay();
  const cur = now.getHours() * 60 + now.getMinutes();

  // "Closes Xpm" shorthand — only for simple single-value strings with no open time
  // Multi-segment strings (·) that happen to contain "closes" are handled below
  if (!hours.includes('·')) {
    const cl = hours.match(/^closes?\s+(\d+(?::\d+)?\s*(?:am|pm)?)\s*$/i);
    if (cl) return null; // closing time only, opening time unknown
  }

  const segments = hours.split(/·/).map(s => s.trim()).filter(Boolean);
  let todayCovered = false;

  for (const seg of segments) {
    if (/closed/i.test(seg)) continue;
    // Match: <days> <open>–<close>
    const m = seg.match(/^([A-Za-z–\-]+(?:\s*[A-Za-z–\-]+)*)\s+(\d[\d:]*\s*(?:am|pm)?)\s*[–\-]\s*(\d[\d:]*\s*(?:am|pm)?)/i);
    if (!m) continue;
    const days = daysInRange(m[1]);
    if (!days.includes(dow)) continue;
    todayCovered = true;
    const closeMer = /pm/i.test(m[3]) ? 'pm' : /am/i.test(m[3]) ? 'am' : undefined;
    const open  = parseTimeMins(m[2], closeMer === 'pm' && !/am|pm/i.test(m[2]) ? 'pm' : undefined);
    let close = parseTimeMins(m[3]);
    if (/^12\s*am/i.test(m[3].trim())) close = 1440; // midnight closing = end of day
    if (open < 0 || close < 0) continue;
    if (cur >= open && cur < close) return true;
  }

  return todayCovered ? false : null;
}

// ─── Also in Jamestown (hotels / lodging) ────────────────────────
interface AlsoEntry {
  name: string;
  detail: string;
  note: string;
  caveats: string[];
  lat?: number;
  lng?: number;
}

const ALSO_IN_JAMESTOWN: AlsoEntry[] = [
  {
    name: 'DoubleTree by Hilton',
    detail: 'Stay · Downtown · Limited parking',
    note: "The old Holiday Inn — now a DoubleTree. Pearl City Hops bar on-site if you need a drink without going far.",
    caveats: ['Chain', 'Limited parking'],
    lat: 42.09722, lng: -79.24344,
  },
  {
    name: 'La Quinta Inn & Suites',
    detail: 'Stay · Near downtown · Limited parking',
    note: "Solid no-frills option. Pet friendly but no real green space nearby for dogs.",
    caveats: ['Chain', 'Pet friendly'],
    lat: 42.09605, lng: -79.24421,
  },
  {
    name: 'Holiday Inn Express & Suites',
    detail: 'Stay · Off I-86 · Free parking',
    note: "Not walkable to downtown but right off the interstate — easy in and out if you're passing through.",
    caveats: ['Chain', 'Free parking'],
    lat: 42.11996, lng: -79.24420,
  },
];

// ─── Parks & History ──────────────────────────────────────────────
type ParkId = 'dow' | 'baker' | 'mccrea' | 'allen' | 'bergman' | 'jackson';

const PARK_COLOR: Record<ParkId, string> = {
  dow:     '77,192,140',
  baker:   '91,141,184',
  mccrea:  '64,196,220',
  allen:   '200,168,76',
  bergman: '155,109,255',
  jackson: '220,110,90',
};

interface ParkEntry {
  id: ParkId;
  name: string;
  address: string;
  features: string[];
  quote: string;
  visited: boolean;
  hasHistory: boolean;
  historyNote?: string;
  hasDonate?: boolean;
  lat: number;
  lng: number;
}

const PARKS: ParkEntry[] = [
  {
    id: 'dow',
    name: 'Dow Park',
    address: 'W. 6th St, Jamestown',
    features: ['Playground', 'History', 'Statues'],
    visited: true,
    hasHistory: true,
    historyNote: "Underground Railroad Tableau · Catherine Harris · Silas Shearman · Bronze statues by David Poulin",
    hasDonate: true,
    quote: "I grew up going here and had no idea about any of this history until recently. The Underground Railroad Tableau honors Catherine Harris and Silas Shearman — two Jamestown residents who risked everything to shelter escaped slaves on their way to Canada. Worth knowing. Worth visiting.",
    lat: 42.09912, lng: -79.24396,
  },
  {
    id: 'baker',
    name: 'Baker Park',
    address: '4th & Clinton, Jamestown',
    features: ['Historic', 'Public Square'],
    visited: true,
    hasHistory: true,
    historyNote: "Donated by Col. Henry Baker · 1845 · Former burial ground · Remains moved to W. 5th St cemetery",
    quote: "My dad tried to teach me to ride a bike here. It didn't go well. Named after Colonel Henry Baker, a War of 1812 veteran who donated this land in 1845 on one condition — that it always remain a public square.",
    lat: 42.09679, lng: -79.24704,
  },
  {
    id: 'mccrea',
    name: 'McCrea Point Park',
    address: 'Chadakoin River, Jamestown',
    features: ['Boat Launch', 'Fishing', 'Riverwalk'],
    visited: true,
    hasHistory: false,
    quote: "This was right down the street from where I grew up. The Riverwalk connects through here and the area has more going on than it used to. The industrial history along this stretch of the Chadakoin is deep — the bones are there for something special.",
    lat: 42.10136, lng: -79.25461,
  },
  {
    id: 'allen',
    name: 'Allen Park',
    address: 'W. Virginia Blvd, Jamestown',
    features: ['Strider Field', 'Bandshell', 'Splash Pad', 'Trails'],
    visited: true,
    hasHistory: false,
    quote: "35 acres with walking trails, a splash pad, soccer fields, and the Goranson Bandshell where the Jamestown Municipal Band plays Wednesday nights. Honestly, I don't get up this way enough.",
    lat: 42.08381, lng: -79.22231,
  },
  {
    id: 'bergman',
    name: 'Bergman Park',
    address: '487 Baker St Ext, Jamestown',
    features: ['Disc Golf', 'Baseball', 'Basketball', 'Events'],
    visited: true,
    hasHistory: false,
    quote: "If you grew up in Jamestown, you've probably been to something here. The Labor Day celebration is the big one. Free 18-hole disc golf course opened in 2022.",
    lat: 42.07983, lng: -79.25810,
  },
  {
    id: 'jackson',
    name: 'Jackson-Taylor Park',
    address: '10th & Washington, Jamestown',
    features: ['Riverwalk', 'Splash Pad', 'Ball Fields', 'Basketball'],
    visited: false,
    hasHistory: true,
    historyNote: "Named for Isabelle Jackson, Vivian & Lula Taylor · Lula was the first African American woman county legislator in NY State · Renamed 2019",
    quote: "At 152 acres, one of the largest parks in the city. Named in 2019 to honor Isabelle Jackson, Vivian Taylor — 23 years on City Council, a World War II veteran — and Lula Taylor, the first African American woman county legislator in New York State. I haven't been. It's on my list.",
    lat: 42.10578, lng: -79.24903,
  },
];

// Unsold Featured slot — a single quiet line, not the half-screen pitch
// card this used to be. On Visit this is the whole section when no partner
// is booked (which is the case today), so a full-size sell card meant the
// first thing a visitor saw on the tab was an ad for ad space. Pricing and
// the founding offer live behind the tap, on the rate card.
function VisitAdSellCard({ onViewRateCard }: { onViewRateCard: () => void }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      onPress={onViewRateCard}
      activeOpacity={0.7}
      style={[adCta.slimRow, { borderColor: `rgba(${theme.accRGB},0.28)`, backgroundColor: `rgba(${theme.accRGB},0.05)` }]}
    >
      <Ionicons name="megaphone-outline" size={13} color={theme.acc} />
      <Text style={[adCta.slimText, { color: theme.acc }]}>Feature your local business here</Text>
      <Ionicons name="arrow-forward" size={12} color={theme.acc} />
    </TouchableOpacity>
  );
}

function VisitCurationFooter({ onSuggest }: { onSuggest: () => void }) {
  const { theme } = useTheme();
  return (
    <View style={curationFooter.wrap}>
      <Text style={curationFooter.primary}>
        These places are curated by a local with opinions — spots I've been and can recommend.
      </Text>
      <Text style={curationFooter.secondary}>
        Know somewhere I should try?{' '}
        <Text onPress={onSuggest} style={[curationFooter.suggestLink, { color: theme.acc }]}>Suggest it.</Text>
      </Text>
    </View>
  );
}

const curationFooter = StyleSheet.create({
  wrap: { marginTop: 4, marginBottom: 20, paddingHorizontal: 8, gap: 6 },
  primary: { fontFamily: 'Outfit', fontSize: 12.5, color: 'rgba(255,255,255,0.55)', lineHeight: 18, textAlign: 'center' },
  secondary: { fontFamily: 'Outfit', fontSize: 11.5, color: 'rgba(255,255,255,0.55)', lineHeight: 16, textAlign: 'center' },
  suggestLink: { fontFamily: 'Outfit', fontWeight: '700', fontSize: 11.5 },
});

const adCta = StyleSheet.create({
  slimRow:   { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, marginBottom: 12 },
  slimText:  { flex: 1, fontFamily: 'Outfit', fontSize: 12, fontWeight: '600' },
});

// ─── Expanded details ──────────────────────────────────────────────
// Shared by standard rows and enhanced cards: a free listing keeps its
// description, hours, website, ordering and map links.

function ActionButton({ icon, label, onPress, primary, color }: {
  icon: IconName; label: string; onPress: () => void; primary?: boolean; color: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={({ pressed }) => [
        lc.action,
        primary ? { backgroundColor: `${color}22`, borderColor: `${color}55` } : null,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name={icon} size={13} color={primary ? color : 'rgba(255,255,255,0.7)'} />
      <Text style={[lc.actionText, { color: primary ? color : 'rgba(255,255,255,0.85)' }]}>{label}</Text>
    </Pressable>
  );
}

const CTA_EVENT: Record<string, BusinessEvent> = { 'View Menu': 'business_menu_click', 'View Offer': 'business_offer_click' };
const CTA_ICON: Record<string, IconName> = {
  'View Menu': 'restaurant-outline', 'Visit Website': 'globe-outline', 'Book Now': 'calendar-outline',
  'Order Online': 'bag-handle-outline', 'View Offer': 'pricetag-outline',
};

function PlaceDetails({ place, placement, showDescription = true }: {
  place: Place; placement?: Placement; showDescription?: boolean;
}) {
  const { theme } = useTheme();
  const cat = mapCategory(place);
  const color = CAT_COLOR[cat];
  const props = {
    businessId: place.id, category: cat, sourceScreen: 'visit' as const,
    placementType: placement?.placementType ?? ('standard' as const), placementId: placement?.placementId,
  };
  const cta = placement?.ctaLabel && placement.ctaUrl ? { label: placement.ctaLabel, url: placement.ctaUrl } : null;

  return (
    <>
      {showDescription && place.description ? (
        <Text style={[lc.desc, { color: `${color}b3` }]}>{place.description}</Text>
      ) : null}
      {place.hours ? (
        <View style={lc.hoursRow}>
          <Ionicons name="time-outline" size={12} color="rgba(255,255,255,0.45)" />
          <Text style={lc.hours}>{place.hours}</Text>
        </View>
      ) : null}
      {place.address ? <Text style={lc.fullAddress}>{place.address}</Text> : null}
      <View style={lc.actions}>
        {cta ? (
          <ActionButton primary color={theme.acc} icon={CTA_ICON[cta.label] ?? 'open-outline'} label={cta.label}
            onPress={() => { trackBusinessEvent(CTA_EVENT[cta.label] ?? 'business_cta_click', { ...props, action: cta.label }); openLink(cta.url); }} />
        ) : null}
        {place.orderUrl && place.orderUrl !== cta?.url ? (
          <ActionButton color={theme.acc} icon="bag-handle-outline" label="Order online"
            onPress={() => { trackBusinessEvent('business_cta_click', { ...props, action: 'order_online' }); openLink(place.orderUrl!); }} />
        ) : null}
        {place.website && place.website !== cta?.url ? (
          <ActionButton color={theme.acc} icon="globe-outline" label="Website"
            onPress={() => { trackBusinessEvent('business_website_click', props); openLink(place.website!); }} />
        ) : null}
        {place.lat ? (
          <ActionButton color={theme.acc} icon="navigate-outline" label="Map it"
            onPress={() => { trackBusinessEvent('business_directions_click', props); openMaps(`${place.name}, ${place.address}`); }} />
        ) : null}
      </View>
    </>
  );
}

const expandOnLaunch = (id: string) => __DEV__ && DEV_VISIT.expand.includes(id);

function PlaceRow({ place }: { place: Place }) {
  const cat = mapCategory(place);
  return (
    <ListingRow
      name={place.name}
      address={shortAddress(place.address)}
      icon={placeIcon(place)}
      color={CAT_COLOR[cat]}
      open={isOpenNow(place.hours) === true}
      initiallyExpanded={expandOnLaunch(place.id)}
      onExpand={() => trackBusinessEvent('business_expand', { businessId: place.id, category: cat, sourceScreen: 'visit', placementType: 'standard' })}
    >
      <PlaceDetails place={place} />
    </ListingRow>
  );
}

function PlacementCard({ place, placement }: { place: Place; placement: Placement }) {
  const cat = mapCategory(place);
  // Featured can carry its own promo line; otherwise the placement's short
  // description, otherwise the listing's own.
  const blurb = placement.promotionalText ?? placement.shortDescription ?? place.description;
  return (
    <EnhancedCard
      placement={placement}
      name={place.name}
      address={shortAddress(place.address)}
      description={blurb}
      icon={placeIcon(place)}
      color={CAT_COLOR[cat]}
      open={isOpenNow(place.hours) === true}
      initiallyExpanded={expandOnLaunch(place.id)}
      onExpand={() => trackBusinessEvent('business_expand', {
        businessId: place.id, category: cat, sourceScreen: 'visit',
        placementType: placement.placementType, placementId: placement.placementId,
      })}
    >
      <PlaceDetails place={place} placement={placement} showDescription={blurb !== place.description} />
    </EnhancedCard>
  );
}

function AlsoRow({ entry }: { entry: AlsoEntry }) {
  const stayColor = CAT_COLOR.stay;
  return (
    <ListingRow name={entry.name} address={entry.detail} icon={HOTEL_ICON} color={stayColor}>
      <Text style={[lc.desc, { color: `${stayColor}b3` }]}>{entry.note}</Text>
      <View style={lc.tagsRow}>
        {entry.caveats.map(c => (
          <View key={c} style={[lc.tag, { backgroundColor: `${stayColor}12`, borderColor: `${stayColor}28` }]}>
            <Text style={[lc.tagText, { color: `${stayColor}bb` }]}>{c}</Text>
          </View>
        ))}
      </View>
      {entry.lat ? (
        <View style={lc.actions}>
          <ActionButton color={stayColor} icon="navigate-outline" label="Map it" onPress={() => openMaps(`${entry.name}, Jamestown NY`)} />
        </View>
      ) : null}
    </ListingRow>
  );
}

function ParkRow({ park }: { park: ParkEntry }) {
  const { theme } = useTheme();
  const rgb = PARK_COLOR[park.id];
  const color = `rgb(${rgb})`;

  return (
    <ListingRow name={park.name} address={shortAddress(park.address)} icon={PARK_ICON} color={rgbToHex(rgb)}>
      <Text style={[lc.desc, { color: `rgba(${rgb},0.7)` }]}>"{park.quote}"</Text>
      <View style={lc.tagsRow}>
        {park.features.map(f => (
          <View key={f} style={[lc.tag, { backgroundColor: `rgba(${rgb},0.1)`, borderColor: `rgba(${rgb},0.2)` }]}>
            <Text style={[lc.tagText, { color: `rgba(${rgb},0.8)` }]}>{f}</Text>
          </View>
        ))}
      </View>
      {park.hasHistory && park.historyNote ? (
        <Text style={[lc.histNote, { color: `rgba(${rgb},0.55)` }]}>{park.historyNote}</Text>
      ) : null}
      {park.hasDonate ? (
        <TouchableOpacity
          onPress={() => openLink('https://www.ywcajamestown.com/statuefund')}
          style={[lc.donateBtn, { backgroundColor: `rgba(${rgb},0.07)`, borderColor: `rgba(${rgb},0.18)` }]}
          activeOpacity={0.75}
        >
          <Ionicons name="heart-outline" size={12} color={theme.acc} />
          <Text style={[lc.donateBtnText, { color: theme.acc }]}>Support the Lucille Ball Statue Fund →</Text>
        </TouchableOpacity>
      ) : null}
      <View style={lc.actions}>
        <ActionButton color={color} icon="navigate-outline" label="Map it" onPress={() => openMaps(`${park.name}, ${park.address}`)} />
      </View>
    </ListingRow>
  );
}

// The icon tile tints with `${color}1f`, which needs hex.
function rgbToHex(rgb: string): string {
  return '#' + rgb.split(',').map(n => Number(n).toString(16).padStart(2, '0')).join('');
}

const lc = StyleSheet.create({
  desc:       { fontFamily: 'Outfit', fontSize: 12.5, lineHeight: 18, fontStyle: 'italic' },
  hoursRow:   { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  hours:      { flex: 1, fontFamily: 'Outfit', fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.6)' },
  fullAddress:{ fontFamily: 'Outfit', fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.45)' },
  actions:    { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  action:     {
    flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32,
    paddingHorizontal: 11, borderRadius: 9, borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(148,163,184,0.22)', backgroundColor: 'rgba(255,255,255,0.04)',
  },
  actionText: { fontFamily: 'Outfit', fontSize: 12.5, fontWeight: '600' },
  tagsRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag:        { borderWidth: 1, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 },
  tagText:    { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  histNote:   { fontFamily: 'Outfit', fontSize: 11, lineHeight: 16 },
  donateBtn:  { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 },
  donateBtnText: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '700', flex: 1 },
});

// ─── Screen ────────────────────────────────────────────────────────
export default function VisitScreen() {
  const { theme } = useTheme();
  const [active, setActive] = useState<FilterCat>('all');
  const [search, setSearch] = useState('');
  const [openNow, setOpenNow] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackPreset, setFeedbackPreset] = useState<{ type: string; message: string }>({
    type: 'suggestion',
    message: '',
  });
  const [rateCardOpen, setRateCardOpen] = useState(false);

  // Dev builds can add fixture listings for previews (lib/devVisitPreview.ts).
  const previewMode = useDevVisitPreview();
  const places = useMemo(() => [...PLACES, ...devPreviewPlaces(previewMode)], [previewMode]);
  const placeById = useMemo(() => new Map(places.map(p => [p.id, p])), [places]);
  const knownIds = useMemo(() => new Set(placeById.keys()), [placeById]);
  const placements = usePlacements(knownIds);

  const q = search.trim().toLowerCase();

  // Places — filtered by category + search + open now.
  // Stay places get pulled out into their own section, so exclude them here.
  const browsePlaces = useMemo(() => {
    return places
      .map(p => ({ ...p, _cat: mapCategory(p) }))
      .filter(p => p._cat !== 'stay')
      .filter(p => {
        if (active !== 'all' && p._cat !== active) return false;
        if (openNow && isOpenNow(p.hours) !== true) return false;
        if (q) {
          return (
            p.name.toLowerCase().includes(q) ||
            p.address?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (active === 'all' && !q) return a.name.localeCompare(b.name);
        const featDiff = (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        return featDiff !== 0 ? featDiff : a.name.localeCompare(b.name);
      });
  }, [places, active, q, openNow]);

  // Stay-category places from PLACES (e.g. Chautauqua Harbor Hotel) — only for stay/all
  const showStay = active === 'all' || active === 'stay';
  const stayPlaces = useMemo(() => {
    if (!showStay) return [];
    return places
      .map(p => ({ ...p, _cat: mapCategory(p) }))
      .filter(p => p._cat === 'stay')
      .filter(p => !q
        || p.name.toLowerCase().includes(q)
        || p.address?.toLowerCase().includes(q)
        || p.description?.toLowerCase().includes(q))
      .sort((a, b) => {
        const featDiff = (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        return featDiff !== 0 ? featDiff : a.name.localeCompare(b.name);
      });
  }, [places, showStay, q]);

  // Chain hotels (DoubleTree, La Quinta, etc.) — only for stay/all
  const filteredAlso = useMemo(() =>
    !showStay ? [] : q
      ? ALSO_IN_JAMESTOWN.filter(e => e.name.toLowerCase().includes(q))
      : ALSO_IN_JAMESTOWN,
    [showStay, q]
  );

  // Parks — only for do/all
  const showParks = active === 'all' || active === 'explore';
  const filteredParks = useMemo(() =>
    !showParks ? [] : q
      ? PARKS.filter(p => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q))
      : PARKS,
    [showParks, q]
  );

  // Featured, then Local Spotlight, then standard rows. A placement shows
  // only when its business passes the current search, category and Open
  // filters (so it's in one of the lists above), and it's then taken out
  // of its normal section so no business appears twice.
  const { featured, spotlight, enhancedIds } = useMemo(
    () => visiblePlacements(new Set([...browsePlaces, ...stayPlaces].map(p => p.id)), placements),
    [browsePlaces, stayPlaces, placements],
  );
  const standardBrowse = browsePlaces.filter(p => !enhancedIds.has(p.id));
  const standardStay = stayPlaces.filter(p => !enhancedIds.has(p.id));
  const enhanced = [...featured, ...(spotlight ? [spotlight] : [])];

  // The inquiry banner stays up while any Featured slot is unsold.
  const slotsOpen = placements.featured.length < FEATURED_SLOTS;

  const hasBrowseContent = enhanced.length > 0 || standardBrowse.length > 0 || standardStay.length > 0 || filteredAlso.length > 0 || filteredParks.length > 0;

  return (
    <ThemedBackground>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text
              style={styles.title}
              onLongPress={__DEV__ ? () => cycleDevVisitPreview() : undefined}
              accessibilityRole="header"
            >
              Visit <Text style={{ color: theme.acc }}>Jamestown</Text>
            </Text>
            <Text style={[styles.subtitle, { color: `rgba(${theme.accRGB},0.55)` }]}>Places to eat, drink, stay & explore</Text>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Inquiry banner (rate card) while a Featured slot is open ── */}
        {slotsOpen && <VisitAdSellCard onViewRateCard={() => setRateCardOpen(true)} />}

        {/* ── Search bar + Open Now toggle ────────────────── */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <View style={[styles.searchWrap, { borderColor: dark.border, flex: 1 }]}>
            <Ionicons name="search-outline" size={15} color="rgba(255,255,255,0.3)" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search places…"
              placeholderTextColor="rgba(255,255,255,0.25)"
              style={styles.searchInput}
              clearButtonMode="while-editing"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
                <Ionicons name="close-circle" size={15} color="rgba(255,255,255,0.3)" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            onPress={() => setOpenNow(v => !v)}
            activeOpacity={0.75}
            style={[styles.openNowBtn, openNow && { backgroundColor: 'rgba(52,211,153,0.15)', borderColor: 'rgba(52,211,153,0.4)' }]}
          >
            <Ionicons name="time-outline" size={14} color={openNow ? '#34d399' : 'rgba(255,255,255,0.35)'} />
            <Text style={[styles.openNowText, openNow && { color: '#34d399' }]}>Open</Text>
          </TouchableOpacity>
        </View>

        {/* ── Filter chips ────────────────────────────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          style={{ marginTop: 8, marginBottom: 16 }}
        >
          {FILTERS.map(f => {
            const isActive = active === f.key;
            const catColor = f.key !== 'all' ? CAT_COLOR[f.key] : theme.acc;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setActive(f.key)}
                activeOpacity={0.7}
                style={[styles.chip, isActive && {
                  backgroundColor: `${catColor}18`,
                  borderColor: `${catColor}44`,
                }]}
              >
                <Text style={[styles.chipText, isActive && { color: catColor }]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── Browse ──────────────────────────────────────── */}
        {hasBrowseContent && (
          <>
            <Text style={[styles.sectionLabel, { color: `rgba(${theme.accRGB},0.45)` }]}>Browse</Text>

            {enhanced.map(pl => (
              <PlacementCard key={pl.placementId} place={placeById.get(pl.businessId)!} placement={pl} />
            ))}

            <ListingGroup>
              {standardBrowse.map(p => <PlaceRow key={p.id} place={p} />)}
            </ListingGroup>

            {(standardStay.length > 0 || filteredAlso.length > 0) && (
              <>
                {(standardBrowse.length > 0 || enhanced.length > 0) && (
                  <Text style={[styles.groupLabel, { color: 'rgba(255,255,255,0.55)' }]}>Where to stay</Text>
                )}
                <ListingGroup>
                  {standardStay.map(p => <PlaceRow key={p.id} place={p} />)}
                  {filteredAlso.map(e => <AlsoRow key={e.name} entry={e} />)}
                </ListingGroup>
              </>
            )}

            {filteredParks.length > 0 && (
              <>
                <Text style={[styles.groupLabel, { color: 'rgba(255,255,255,0.55)' }]}>Parks & history</Text>
                <ListingGroup>
                  {filteredParks.map(p => <ParkRow key={p.id} park={p} />)}
                </ListingGroup>
              </>
            )}
          </>
        )}

        {/* ── Cannabis / Shop rules ────────────────────────── */}
        {active === 'cannabis' && (
          <View style={[styles.cannabisBlock, { borderColor: `rgba(52,211,153,0.15)` }]}>
            <View style={[styles.cannabisStripe, { backgroundColor: 'rgba(52,211,153,0.7)' }]} />
            <View style={styles.cannabisInner}>
              <Text style={[styles.cannabisHeading, { color: 'rgba(52,211,153,0.9)' }]}>
                New York State · Adults 21+
              </Text>
              <View style={styles.cannabisCols}>
                <View style={styles.cannabisCol}>
                  <Text style={[styles.cannabisColLabel, { color: 'rgba(52,211,153,0.7)' }]}>You can</Text>
                  {CANNABIS_RULES.can.map((item, i) => (
                    <View key={i} style={styles.cannabisRow}>
                      <Text style={[styles.cannabisBullet, { color: 'rgba(52,211,153,0.5)' }]}>·</Text>
                      <Text style={styles.cannabisItem}>{item}</Text>
                    </View>
                  ))}
                </View>
                <View style={[styles.cannabisDividerV, { backgroundColor: 'rgba(52,211,153,0.1)' }]} />
                <View style={styles.cannabisCol}>
                  <Text style={[styles.cannabisColLabel, { color: 'rgba(255,100,100,0.7)' }]}>You can't</Text>
                  {CANNABIS_RULES.cannot.map((item, i) => (
                    <View key={i} style={styles.cannabisRow}>
                      <Text style={[styles.cannabisBullet, { color: 'rgba(255,100,100,0.5)' }]}>·</Text>
                      <Text style={styles.cannabisItem}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <Text style={styles.cannabisFootnote}>{CANNABIS_RULES.note}</Text>
            </View>
          </View>
        )}

        {/* ── No results ──────────────────────────────────── */}
        {!hasBrowseContent && (
          <Text style={styles.emptyText}>No results for "{search}"</Text>
        )}

        {/* ── Curation note ────────────────────────────────── */}
        <VisitCurationFooter
          onSuggest={() => {
            setFeedbackPreset({ type: 'suggestion', message: "Place: \nArea: \nWhy I'd suggest it: " });
            setFeedbackOpen(true);
          }}
        />

      </ScrollView>

      {feedbackOpen && (
        <View style={styles.fullOverlay}>
          <FeedbackScreen
            onClose={() => setFeedbackOpen(false)}
            initialType={feedbackPreset.type}
            initialMessage={feedbackPreset.message}
          />
        </View>
      )}

      {rateCardOpen && (
        <View style={styles.fullOverlay}>
          <RateCardScreen onClose={() => setRateCardOpen(false)} />
        </View>
      )}
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  fullOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 600, flex: 1 },
  safeArea: { paddingHorizontal: 20 },

  header:   { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 40, paddingBottom: 8 },
  title:    { fontFamily: 'Syne', fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  subtitle: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 4 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: dark.surface, borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12,
  },
  openNowBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 12, paddingHorizontal: 12, marginBottom: 12,
  },
  openNowText: {
    fontFamily: 'Outfit', fontSize: 12, fontWeight: '600',
    color: 'rgba(255,255,255,0.55)',
  },
  searchInput: {
    flex: 1, fontFamily: 'Outfit', fontSize: 14, color: '#fff',
  },

  chipRow: { flexDirection: 'row', gap: 8 },
  chip:    {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1,
    backgroundColor: dark.surface, borderColor: dark.border,
  },
  chipText: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.55)' },

  content: { paddingHorizontal: 16, paddingBottom: 48, paddingTop: 4 },

  sectionLabel: {
    fontFamily: 'Outfit', fontSize: 10, fontWeight: '700',
    letterSpacing: 1.2, textTransform: 'uppercase',
    marginBottom: 10, marginTop: 4,
  },
  groupLabel: {
    fontFamily: 'Outfit', fontSize: 10, fontWeight: '700',
    letterSpacing: 1.2, textTransform: 'uppercase',
    marginBottom: 8, marginTop: 12,
  },

  cannabisBlock: { borderTopWidth: 1, borderBottomWidth: 1, flexDirection: 'row', marginVertical: 8 },
  cannabisStripe: { width: 3, flexShrink: 0 },
  cannabisInner: { flex: 1, padding: 14, gap: 10 },
  cannabisHeading: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  cannabisCols: { flexDirection: 'row', gap: 12 },
  cannabisCol: { flex: 1, gap: 6 },
  cannabisColLabel: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 },
  cannabisRow: { flexDirection: 'row', gap: 5 },
  cannabisBullet: { fontFamily: 'Outfit', fontSize: 11, lineHeight: 16, flexShrink: 0 },
  cannabisItem: { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.5)', lineHeight: 16, flex: 1 },
  cannabisDividerV: { width: 1, alignSelf: 'stretch' },
  cannabisFootnote: { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.55)', lineHeight: 15 },

  emptyText: { fontFamily: 'Outfit', fontSize: 14, color: dark.text.muted, textAlign: 'center', marginTop: 32 },
});
