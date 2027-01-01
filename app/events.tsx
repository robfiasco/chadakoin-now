import React, { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedBackground } from '../components/ThemedBackground';
import { SkeletonPulse } from '../components/SkeletonPulse';
import { EVENT_BOOST_PRICES, EVENT_BOOST_SHORT_NOTE, EVENT_BOOST_LONG_NOTE, FEATURED_EVENT_SLOTS, FEATURED_EVENT_SLOTS_AVAILABLE, AD_BADGE_LABEL } from '../lib/adPricing';
import { FEATURED_EVENTS } from '../data/featuredEvents';
import { heroIndex } from '../lib/featuredRotation';
import { useTheme } from '../lib/ThemeContext';
import { EventItem, isEventUpcomingOrOngoing } from '../hooks/useCivicData';
import { SKUNKS_SCHEDULE } from '../lib/skunksSchedule';
import { useCivic } from '../lib/CivicDataContext';
import { dark } from '../lib/colors';
import { openLink } from '../lib/openLink';
import { localDateKey } from '../data/bpuHolidays';
import FeedbackScreen from './feedback';

// ── Category colors & icons ───────────────────────────────────────
function categoryColor(cat: string): string {
  const c = cat.toLowerCase();
  if (/music|concert|jazz|band|blues|rock/i.test(c))       return dark.category.music;
  if (/film|cinema|movie|screen/i.test(c))                 return dark.category.film;
  if (/arts?|theater|theatre|gallery|exhibit/i.test(c))    return dark.category.arts;
  if (/baseball/i.test(c))                                 return '#84cc16'; // skunks lime
  if (/pride/i.test(c))                                    return '#e879f9'; // fuchsia
  if (/sport|athletic|hockey|basketball|soccer/i.test(c))  return dark.category.activity;
  if (/jcc|library|education/i.test(c))                    return dark.category.jcc;
  if (/civic|lecture|forum|summit/i.test(c))               return dark.category.city;
  if (/entertain/i.test(c))                                return dark.category.film;
  return dark.category.community;
}

// ── Date helpers ──────────────────────────────────────────────────
function formatTime(iso: string): { ampm: string; clock: string } {
  if (!iso) return { ampm: '', clock: '—' };
  const d = new Date(iso);
  const h = d.getHours(), m = d.getMinutes();
  if (h === 0 && m === 0) return { ampm: '', clock: '' }; // all-day / no time
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 || 12;
  const mins = m > 0 ? `:${String(m).padStart(2, '0')}` : '';
  return { ampm, clock: `${h12}${mins}` };
}

function formatDayHeader(dateStr: string): { dow: string; label: string } {
  const d = new Date(dateStr + 'T12:00:00');
  const dow = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const mon = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return { dow, label: `${dow} · ${mon} ${d.getDate()}` };
}

// ── Filter helpers ────────────────────────────────────────────────
type FilterKey = 'all' | 'weekend' | 'week' | 'pride' | string; // string = month name

function getWeekendRange(): [Date, Date] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dow = today.getDay(); // 0=Sun,1=Mon,...,6=Sat
  // Find the upcoming Friday (or today if Fri/Sat/Sun)
  let fri = new Date(today);
  if (dow === 0) fri.setDate(today.getDate() - 2);       // Sun → back to Fri
  else if (dow === 6) fri.setDate(today.getDate() - 1);  // Sat → back to Fri
  else if (dow < 5) fri.setDate(today.getDate() + (5 - dow)); // Mon-Thu → next Fri
  // else dow===5 (Fri) → today
  const sun = new Date(fri);
  sun.setDate(fri.getDate() + 2);
  sun.setHours(23, 59, 59, 999);
  return [fri, sun];
}

function getWeekRange(): [Date, Date] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(today);
  end.setDate(today.getDate() + 7);
  end.setHours(23, 59, 59, 999);
  return [today, end];
}

function getEventMonth(iso: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('default', { month: 'long' });
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

function skunksTimeToISO(date: string, time: string): string {
  const [timeStr, ampm] = time.split(' ');
  const [h, m] = timeStr.split(':').map(Number);
  let hours = h;
  if (ampm === 'PM' && h !== 12) hours += 12;
  if (ampm === 'AM' && h === 12) hours = 0;
  return `${date}T${String(hours).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

function buildMonthFilters(): { key: string; label: string }[] {
  const now = new Date();
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const name = MONTH_NAMES[d.getMonth()];
    return { key: name, label: name.slice(0, 3).toUpperCase() };
  });
}

// ── Day grouping ──────────────────────────────────────────────────
interface DayGroup { dateKey: string; label: string; dow: string; events: EventItem[] }

function groupByDay(events: EventItem[]): DayGroup[] {
  const map = new Map<string, EventItem[]>();
  for (const e of events) {
    const key = e.startDate.split('T')[0];
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }
  return [...map.entries()].map(([key, evts]) => {
    const { dow, label } = formatDayHeader(key);
    return { dateKey: key, label, dow, events: evts };
  });
}

function flagCharColor(pos: number, total: number, accentHex: string): string {
  const r1 = parseInt(accentHex.slice(1, 3), 16);
  const g1 = parseInt(accentHex.slice(3, 5), 16);
  const b1 = parseInt(accentHex.slice(5, 7), 16);
  const t    = pos / Math.max(total - 1, 1);           // 0 → 1 across the word
  const dist = Math.abs(t - 0.5) * 2;                  // 1 at edges (red), 0 at center (white)
  const r = Math.round(0xff + (r1 - 0xff) * dist);
  const g = Math.round(0xff + (g1 - 0xff) * dist);
  const b = Math.round(0xff + (b1 - 0xff) * dist);
  return `rgb(${r},${g},${b})`;
}

function rainbowCharColor(pos: number, total: number): string {
  const hue = (pos / Math.max(total - 1, 1)) * 270;
  return `hsl(${hue}, 100%, 65%)`;
}

// ── Sponsored event card ─────────────────────────────────────────
interface SponsoredShow {
  id: string;
  line1: string;
  line2: string;
  accentColor: string;
  venue: string;
  location: string;
  date: string;         // ISO — used to auto-hide after show passes
  displayDate: string;
  displayTime: string;
  image?: any;  // required for photo-mode cards, unused for logoMode
  logoMode?: boolean;   // true = centered logo on dark gradient, not full-bleed photo
  rainbowMode?: boolean; // true = pride rainbow text + multi-color glows instead of single accent
  tagline?: string;      // short slogan rendered above highlights/bio
  highlights?: string[]; // renders as bullet list instead of bio paragraph
  footerNote?: string;   // subtle "scroll to see events" cue at card bottom
  ctaLabel?: string;    // overrides default CTA icon/label
  bio?: string;
  link?: string;
  youtubeLink?: string;
  mapLink?: string;
  venueLink?: string;
}

const SPONSORED_SHOWS: SponsoredShow[] = [
  {
    id: 'jamestown-pride-2026',
    line1: 'JAMESTOWN',
    line2: 'PRIDE',
    accentColor: '#e879f9',
    venue: 'Multiple Venues',
    location: 'Downtown Jamestown, NY',
    date: '2026-06-14T23:59:00',
    displayDate: 'JUN 5–14',
    displayTime: '10 DAYS',
    image: Platform.OS === 'web' ? { uri: '/pride logo.PNG' } : require('../assets/pride-logo.png'),
    logoMode: true,
    rainbowMode: true,
    tagline: 'Courageous Together. Proud Forever.',
    highlights: [
      'Jun 5 — Miss Pearl City Gay Pride Pageant',
      'Jun 6 — Pride Flag Raising & Opening Ceremony',
      'Jun 10 — Movie Night at the Reg (pre-show 6pm, film 7pm)',
      'Jun 13 — Rainbow Walk & Pride Festival · Noon · Winter Garden Plaza',
      'Jun 13 — Pride 3rd Annual Variety Show · 4pm · Wicked Warren\'s',
      'Jun 13 — Pride After Dark · 8:30pm · Sneakers Bar · 21+ · $10',
      'Jun 14 — Pride Sunday Service',
    ],
    footerNote: 'All Pride events listed below',
    mapLink: 'https://maps.google.com/?q=Winter+Garden+Plaza+Jamestown+NY',
  },
  {
    id: 'givebig-chq-0611',
    line1: 'GIVE BIG',
    line2: 'CHQ 2026',
    accentColor: '#7c3aed',
    venue: 'Reg Lenna Center for The Arts',
    location: 'Jamestown, NY',
    date: '2026-06-11T23:59:00',
    displayDate: 'THU JUN 11',
    displayTime: 'ALL DAY',
    image: Platform.OS === 'web' ? { uri: '/givebig.png' } : require('../assets/givebig.png'),
    logoMode: true,
    ctaLabel: 'Give Now',
    bio: 'Give Big CHQ is Chautauqua County\'s 24-hour online giving event — a chance to rally around local nonprofits and make your dollars go further. Hosted at the Reg Lenna Center for The Arts.',
    link: 'https://www.givebigchq.org',
    mapLink: 'https://maps.google.com/?q=Reg+Lenna+Center+116+E+3rd+St+Jamestown+NY',
  },
  {
    id: 'wsc-shawbucks-0530',
    line1: 'WE SPEAK',
    line2: 'CANADIAN',
    accentColor: '#cc1414',
    venue: 'Shawbucks',
    location: 'Jamestown, NY',
    date: '2026-05-30T22:00:00',
    displayDate: 'SAT MAY 30',
    displayTime: '10 PM',
    image: Platform.OS === 'web' ? { uri: '/wsc.jpg' } : require('../assets/wsc.jpg'),
    bio: 'Six-piece pop cover band from Jamestown with a hard rock edge. Metalhead musicians, powerhouse vocals, and a setlist that\'ll surprise you — Dua Lipa and Rihanna hits played like they were meant to be loud.',
    link: 'https://wespeakcanadian.bandcamp.com/album/promo-2020',
    youtubeLink: 'https://www.youtube.com/@wespeakcanadian7951',
    mapLink: 'https://maps.google.com/?q=Shawbucks+110+W+4th+St+Jamestown+NY',
  },
];

function SponsoredCard({ show }: { show: SponsoredShow }) {
  const red = show.accentColor;
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    const rainbowBarColors = ['#FF2020', '#FF8C00', '#FFE000', '#00B340', '#1A66FF', '#9B2FC9'] as any;
    const titleChars = `${show.line1} ${show.line2}`.split('');
    return (
      <TouchableOpacity
        onPress={() => setCollapsed(false)}
        activeOpacity={0.8}
        style={[sp.card, { borderColor: `${red}40`, flexDirection: 'row', alignItems: 'stretch', overflow: 'hidden' }]}
      >
        {/* Accent bar — rainbow gradient for pride, solid accent otherwise */}
        {show.rainbowMode ? (
          <LinearGradient
            colors={rainbowBarColors}
            start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
            style={{ width: 4 }}
          />
        ) : (
          <View style={{ width: 4, backgroundColor: red }} />
        )}

        {/* Dark background tint matching the card theme */}
        <LinearGradient
          colors={show.rainbowMode
            ? ['#0d082180', '#130a2e80'] as any
            : [`${red}12`, `${red}06`] as any}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13 }}
        >
          <View style={{ flex: 1 }}>
            {/* Title with per-character coloring */}
            <Text style={{ fontFamily: 'Syne', fontSize: 15, fontWeight: '900', letterSpacing: -0.3, lineHeight: 20 }}>
              {titleChars.map((char, i) => (
                <Text key={i} style={{ color: show.rainbowMode ? rainbowCharColor(i, titleChars.length) : flagCharColor(i, titleChars.length, red) }}>
                  {char}
                </Text>
              ))}
            </Text>
            <Text style={{ fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 3 }}>
              {show.displayDate} · {show.displayTime}
            </Text>
          </View>
          <Ionicons name="chevron-down-outline" size={16} color="rgba(255,255,255,0.25)" />
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[sp.card, { borderColor: `${show.accentColor}40` }]}>
      {/* Photo / hero area */}
      <View style={sp.photoWrap}>
        {show.logoMode ? (
          // ── Full graphic treatment — no logo image ──────────────────
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            {/* Deep dark base */}
            <LinearGradient
              colors={show.rainbowMode
                ? ['#1e4a8a', '#2a5aa0', '#163872'] as any
                : ['#0d0821', '#130a2e', '#080612'] as any}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Glows — rainbow scatter or single-accent */}
            {show.rainbowMode ? (
              <>
                <View style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: '#9B2FC920' }} />
                <View style={{ position: 'absolute', top: -30, left: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: '#FF202018' }} />
                <View style={{ position: 'absolute', bottom: -50, right: 30, width: 180, height: 180, borderRadius: 90, backgroundColor: '#1A66FF18' }} />
                <View style={{ position: 'absolute', bottom: -30, left: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: '#00B34014' }} />
              </>
            ) : (
              <>
                <View style={{ position: 'absolute', top: -70, right: -70, width: 220, height: 220, borderRadius: 110, backgroundColor: `${red}1c` }} />
                <View style={{ position: 'absolute', bottom: -50, left: -50, width: 160, height: 160, borderRadius: 80, backgroundColor: `${red}0e` }} />
              </>
            )}

            {/* Minimize button — top left */}
            <TouchableOpacity
              onPress={() => setCollapsed(true)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                position: 'absolute', top: 12, left: 12,
                backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 6,
                padding: 5,
              }}
            >
              <Ionicons name="chevron-up-outline" size={13} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>

            {/* Date chip — top right */}
            <View style={{
              position: 'absolute', top: 14, right: 14,
              backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.1)', borderRadius: 6,
              paddingHorizontal: 8, paddingVertical: 4,
            }}>
              <Text style={{ fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.55)', letterSpacing: 0.5 }}>
                {show.displayDate}
              </Text>
            </View>

            {/* Hero: logo image for rainbowMode cards, otherwise text */}
            {show.image && show.rainbowMode ? (
              <Image
                source={show.image}
                style={{ width: 260, height: 130, marginBottom: 28 }}
                contentFit="contain"
              />
            ) : (
              <View style={{ alignItems: 'center', marginBottom: 28 }}>
                <Text style={{ fontFamily: 'Syne', fontSize: 40, fontWeight: '900', letterSpacing: -1, lineHeight: 44, textAlign: 'center' }}>
                  {show.line1.split('').map((char, i, arr) => {
                    const c = show.rainbowMode ? rainbowCharColor(i, arr.length) : flagCharColor(i, arr.length, red);
                    return <Text key={i} style={{ color: c, textShadowColor: c, textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } }}>{char}</Text>;
                  })}
                </Text>
                <Text style={{ fontFamily: 'Syne', fontSize: 40, fontWeight: '900', letterSpacing: -1, lineHeight: 44, textAlign: 'center' }}>
                  {show.line2.split('').map((char, i, arr) => {
                    const c = show.rainbowMode ? rainbowCharColor(i, arr.length) : flagCharColor(i, arr.length, red);
                    return <Text key={i} style={{ color: c, textShadowColor: c, textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } }}>{char}</Text>;
                  })}
                </Text>
              </View>
            )}

            {show.tagline && (
              <Text style={{
                position: 'absolute', bottom: 14, left: 0, right: 0,
                textAlign: 'center', paddingHorizontal: 20,
                fontFamily: 'Syne', fontSize: 12, fontWeight: '800', letterSpacing: 1,
              }}>
                {show.rainbowMode
                  ? show.tagline.toUpperCase().split('').map((char, i, arr) => (
                      <Text key={i} style={{ color: rainbowCharColor(i, arr.length) }}>{char}</Text>
                    ))
                  : <Text style={{ fontStyle: 'italic', color: 'rgba(255,255,255,0.55)' }}>{show.tagline}</Text>
                }
              </Text>
            )}

            {/* Bottom separator — rainbow stripe or accent */}
            <LinearGradient
              colors={show.rainbowMode
                ? ['#FF2020', '#FF8C00', '#FFE000', '#00B340', '#1A66FF', '#9B2FC9'] as any
                : ['transparent', `${red}35`, 'transparent'] as any}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: show.rainbowMode ? 3 : 1 }}
            />
          </View>
        ) : (
          // ── Photo card ─────────────────────────────────────────────
          <>
            <Image source={show.image} style={StyleSheet.absoluteFill} contentFit="cover" />
            {/* Minimize button */}
            <TouchableOpacity
              onPress={() => setCollapsed(true)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 6, padding: 5 }}
            >
              <Ionicons name="chevron-up-outline" size={13} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>
            {/* Bottom fade — heavy so text reads */}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.72)', 'rgba(0,0,0,0.95)'] as any}
              start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
              style={[StyleSheet.absoluteFill, { top: '25%' }]}
            />
            {/* Band name at bottom of photo */}
            <View style={sp.nameBlock}>
              <Text style={sp.nameLine1}>
                {show.line1.split('').map((char, i, arr) => (
                  <Text key={i} style={{ color: flagCharColor(i, arr.length, red) }}>{char}</Text>
                ))}
              </Text>
              <Text style={sp.nameLine2}>
                {show.line2.split('').map((char, i, arr) => (
                  <Text key={i} style={{ color: flagCharColor(i, arr.length, red) }}>{char}</Text>
                ))}
              </Text>
            </View>
          </>
        )}
      </View>

      {/* Body */}
      <View style={sp.body}>
        {/* Date + time row */}
        <View style={sp.metaRow}>
          <View style={sp.pill}>
            <Ionicons name="calendar-outline" size={10} color="rgba(255,255,255,0.5)" />
            <Text style={sp.pillText}>{show.displayDate}</Text>
          </View>
          <View style={sp.pill}>
            <Ionicons name="time-outline" size={10} color="rgba(255,255,255,0.5)" />
            <Text style={sp.pillText}>{show.displayTime}</Text>
          </View>
        </View>

        {/* Venue row with map link */}
        <View style={sp.venueRow}>
          <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.4)" />
          <Text style={sp.venue}>{show.venue} · {show.location}</Text>
          {show.mapLink && (
            <TouchableOpacity onPress={() => openLink(show.mapLink!)} activeOpacity={0.7} style={sp.mapBtn}>
              <Ionicons name="navigate-outline" size={12} color={red} />
              <Text style={[sp.mapBtnText, { color: red }]}>Map</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Bio or highlights list */}
        {show.highlights ? (
          <View style={{ gap: 4 }}>
            {show.highlights.filter(h => {
              const m = h.match(/^(\w+)\s+(\d+)/);
              if (!m) return true;
              const today = new Date(); today.setHours(0, 0, 0, 0);
              const d = new Date(`${m[1]} ${m[2]}, ${today.getFullYear()}`);
              return isNaN(d.getTime()) || d >= today;
            }).map((h, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <Text style={{ fontFamily: 'Outfit', fontSize: 12, color: red, lineHeight: 19, marginTop: 0 }}>·</Text>
                <Text style={[sp.bio, { flex: 1, fontSize: 12, lineHeight: 19 }]}>{h}</Text>
              </View>
            ))}
          </View>
        ) : show.bio ? (
          <Text style={sp.bio}>{show.bio}</Text>
        ) : null}

        {/* Footer scroll cue */}
        {show.footerNote && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', paddingTop: 10 }}>
            <Text style={{ fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', letterSpacing: 0.3 }}>{show.footerNote}</Text>
            <Ionicons name="chevron-down-outline" size={11} color="rgba(255,255,255,0.3)" />
          </View>
        )}

        {/* CTAs */}
        <View style={sp.ctaRow}>
          {show.link && (
            <TouchableOpacity
              onPress={() => openLink(show.link!)}
              activeOpacity={0.75}
              style={[sp.ctaBtn, { backgroundColor: `${red}18`, borderColor: `${red}44`, flex: 1 }]}
            >
              <Ionicons name={show.ctaLabel ? 'heart-outline' : 'musical-notes-outline'} size={13} color={red} />
              <Text style={[sp.ctaText, { color: red }]}>{show.ctaLabel ?? 'Bandcamp'}</Text>
            </TouchableOpacity>
          )}
          {show.youtubeLink && (
            <TouchableOpacity
              onPress={() => openLink(show.youtubeLink!)}
              activeOpacity={0.75}
              style={[sp.ctaBtn, { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)', flex: 1 }]}
            >
              <Ionicons name="logo-youtube" size={13} color="rgba(255,255,255,0.55)" />
              <Text style={[sp.ctaText, { color: 'rgba(255,255,255,0.55)' }]}>YouTube</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const sp = StyleSheet.create({
  card:       { backgroundColor: dark.surface, borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  photoWrap:  { height: 240, position: 'relative', justifyContent: 'flex-end', overflow: 'hidden' },
  nameBlock:  { paddingHorizontal: 16, paddingBottom: 14, gap: 2 },
  nameLine1:  { fontFamily: 'Syne', fontSize: 28, fontWeight: '900', color: '#ffffff', letterSpacing: 1, lineHeight: 32, textTransform: 'uppercase' },
  nameLine2:  { fontFamily: 'Syne', fontSize: 28, fontWeight: '900', color: '#ffffff', letterSpacing: 1, lineHeight: 32, textTransform: 'uppercase' },
  body:       { padding: 14, gap: 10 },
  metaRow:    { flexDirection: 'row', gap: 6 },
  pill:       { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 7, paddingHorizontal: 10, paddingVertical: 6 },
  pillText:   { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.7)', letterSpacing: 0.8 },
  venueRow:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  venue:      { fontFamily: 'Outfit', fontSize: 12, color: 'rgba(255,255,255,0.5)', flex: 1 },
  mapBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(204,20,20,0.35)', backgroundColor: 'rgba(204,20,20,0.1)' },
  mapBtnText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700' },
  bio:        { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 20 },
  ctaRow:     { flexDirection: 'row', gap: 8 },
  ctaBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 10, paddingVertical: 10 },
  ctaText:    { fontFamily: 'Outfit', fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },
});

// Unsold Featured slot — a single quiet line, not the half-screen pitch
// card this used to be. See the matching note in app/sports.tsx: with no
// sponsor booked, a big self-promo block is the loudest thing on screen and
// reads as an ad. Pricing and details live behind the tap.
function EventAdSellCard({ onPress }: { onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[adCta.slimRow, { borderColor: `rgba(${theme.accRGB},0.28)`, backgroundColor: `rgba(${theme.accRGB},0.05)` }]}
    >
      <Ionicons name="megaphone-outline" size={13} color={theme.acc} />
      <Text style={[adCta.slimText, { color: theme.acc }]}>Feature your local event here</Text>
      <Ionicons name="arrow-forward" size={12} color={theme.acc} />
    </TouchableOpacity>
  );
}

// ── Compact card for a single paid Featured Event within the carousel ──
function FeaturedEventCard({ event }: { event: (typeof FEATURED_EVENTS)[number] }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      onPress={() => event.link && openLink(event.link)}
      activeOpacity={event.link ? 0.85 : 1}
      style={[evtCard.card, { borderColor: `rgba(${theme.accRGB},0.3)`, backgroundColor: `rgba(${theme.accRGB},0.06)` }]}
    >
      <View style={[evtCard.badge, { backgroundColor: `rgba(${theme.accRGB},0.15)`, borderColor: `rgba(${theme.accRGB},0.35)` }]}>
        <Ionicons name="star" size={8} color={theme.acc} />
        <Text style={[evtCard.badgeText, { color: theme.acc }]}>FEATURED</Text>
      </View>
      <Text style={evtCard.title} numberOfLines={2}>{event.title}</Text>
      <Text style={evtCard.when}>{event.when}</Text>
      {event.location ? <Text style={evtCard.location} numberOfLines={1}>{event.location}</Text> : null}
      {event.tagline ? <Text style={[evtCard.tagline, { color: `rgba(${theme.accRGB},0.7)` }]} numberOfLines={2}>{event.tagline}</Text> : null}
    </TouchableOpacity>
  );
}

// ── "N spots open" trailing tile inside the carousel ──
function EventSlotOpenCard({ slotsLeft, onPress }: { slotsLeft: number; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[evtCard.card, evtCard.slotCard, { borderColor: `rgba(${theme.accRGB},0.25)` }]}
    >
      <Ionicons name="add-circle-outline" size={18} color={theme.acc} />
      <Text style={[evtCard.slotText, { color: theme.acc }]}>
        {slotsLeft} {slotsLeft === 1 ? 'spot' : 'spots'} open
      </Text>
      <Text style={evtCard.slotSub}>Feature your event</Text>
    </TouchableOpacity>
  );
}

// ── Events Featured carousel — every active paid event, every filter.
// Empty: one sell slide. 1-3 filled: horizontal carousel of all of them,
// fair round-robin start order (same hour-based rotation as Visit's
// Featured block — a pure function of time, no persisted state needed). ──
function EventsFeaturedCarousel({ onAdvertise }: { onAdvertise: () => void }) {
  const events = FEATURED_EVENTS.slice(0, FEATURED_EVENT_SLOTS);

  if (events.length === 0) {
    return <EventAdSellCard onPress={onAdvertise} />;
  }

  const startIdx = heroIndex(events.length);
  const ordered = [...events.slice(startIdx), ...events.slice(0, startIdx)];
  const slotsLeft = FEATURED_EVENT_SLOTS_AVAILABLE;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={evtCard.row}
      style={{ marginBottom: 12 }}
    >
      {ordered.map(ev => <FeaturedEventCard key={ev.title} event={ev} />)}
      {slotsLeft > 0 && <EventSlotOpenCard slotsLeft={slotsLeft} onPress={onAdvertise} />}
    </ScrollView>
  );
}

const adCta = StyleSheet.create({
  slimRow:   { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, marginBottom: 12 },
  slimText:  { flex: 1, fontFamily: 'Outfit', fontSize: 12, fontWeight: '600' },
  card:      { borderWidth: 1, borderRadius: 18, padding: 20, marginBottom: 12, gap: 14 },
  badge:     { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderRadius: 20 },
  badgeText: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  title:     { fontFamily: 'Syne', fontSize: 19, fontWeight: '700', color: '#fff', letterSpacing: -0.3, lineHeight: 25 },
  body:      { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 19 },
  pricingRow:{ flexDirection: 'row', gap: 8 },
  pricePill: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  priceText: { fontFamily: 'Syne', fontSize: 13, fontWeight: '700' },
  finePrint: { fontFamily: 'Outfit', fontSize: 11, lineHeight: 16 },
  ctaBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 44, borderRadius: 12 },
  ctaBtnText:{ fontFamily: 'Syne', fontSize: 13, fontWeight: '700', color: '#000' },
});

const evtCard = StyleSheet.create({
  row:  { gap: 10, paddingRight: 4 },
  card: { width: 220, borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 2 },
  badgeText: { fontFamily: 'Outfit', fontSize: 8, fontWeight: '700', letterSpacing: 0.6 },
  title: { fontFamily: 'Syne', fontSize: 14, fontWeight: '700', color: '#fff', lineHeight: 18 },
  when: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  location: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)' },
  tagline: { fontFamily: 'Outfit', fontSize: 11, lineHeight: 15, marginTop: 2 },
  slotCard: { alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', gap: 4 },
  slotText: { fontFamily: 'Syne', fontSize: 13, fontWeight: '700' },
  slotSub: { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.55)' },
});

// ── Day header ────────────────────────────────────────────────────
// dateKey is the group's local YYYY-MM-DD. Comparing the whole date keeps
// Fri Jan 15 from reading as TODAY on Fri Jan 1.
function DayHeader({ dateKey, label, dow }: { dateKey: string; label: string; dow: string }) {
  const { theme } = useTheme();
  const isToday = dateKey === localDateKey(new Date());

  return (
    <View style={[dh.row, { backgroundColor: theme.bg }]}>
      <Text style={[dh.dow, { color: theme.acc }]}>
        {isToday ? 'TODAY' : dow}
      </Text>
      <Text style={dh.date}>{label.split('·')[1]?.trim() ?? ''}</Text>
      <LinearGradient
        colors={[`rgba(${theme.accRGB},0.2)`, 'transparent'] as any}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={dh.line}
      />
    </View>
  );
}

const dh = StyleSheet.create({
  // Padding instead of margin so the pinned header's background covers cards scrolling under it.
  row:  { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, paddingBottom: 8, marginHorizontal: -16, paddingHorizontal: 16 },
  dow:  { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 1.8, minWidth: 40 },
  date: { fontFamily: 'Syne', fontSize: 16, fontWeight: '700', color: '#fff' },
  line: { flex: 1, height: 1 },
});

// ── Event list card ───────────────────────────────────────────────
function EventCard({ event }: { event: EventItem }) {
  const color = categoryColor(event.category);
  const { ampm, clock } = formatTime(event.startDate);

  return (
    <TouchableOpacity
      onPress={() => openLink(event.link)}
      activeOpacity={0.75}
      style={ec.card}
    >
      <View style={[ec.bar, { backgroundColor: color }]} />
      <View style={ec.inner}>
        {/* Time column */}
        {clock ? (
          <View style={ec.timeCol}>
            <Text style={[ec.timeAmpm, { color: `${color}99` }]}>{ampm}</Text>
            <Text style={[ec.timeClock, { color }]} numberOfLines={1} adjustsFontSizeToFit>{clock}</Text>
          </View>
        ) : <View style={ec.timeCol} />}

        {/* Content */}
        <View style={ec.body}>
          <Text style={ec.title}>{event.title}</Text>
          {event.location ? (
            <View style={ec.venueRow}>
              <Ionicons name="location-outline" size={11} color="rgba(255,255,255,0.3)" />
              <Text style={ec.venue} numberOfLines={2}>{event.location}</Text>
            </View>
          ) : null}
          {event.note ? (
            <Text style={ec.note} numberOfLines={1}>{event.note}</Text>
          ) : null}
          <Text style={[ec.category, { color }]}>{event.category.toUpperCase()}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const ec = StyleSheet.create({
  card:     {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 14, overflow: 'hidden', flexDirection: 'row', marginBottom: 6,
  },
  bar:      { width: 3, flexShrink: 0 },
  inner:    { flexDirection: 'row', gap: 12, padding: 12, flex: 1, alignItems: 'flex-start' },
  timeCol:  { width: 44, flexShrink: 0, alignItems: 'center', paddingTop: 2 },
  timeAmpm: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  timeClock:{ fontFamily: 'Syne', fontSize: 15, fontWeight: '700', lineHeight: 18 },
  body:     { flex: 1, gap: 4 },
  title:    { fontFamily: 'Syne', fontSize: 14, fontWeight: '700', color: '#fff', letterSpacing: -0.2, lineHeight: 20 },
  venueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  venue:    { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', flex: 1 },
  note:     { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(52,211,153,0.7)', letterSpacing: 0.1 },
  category: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
});

// ── Screen ────────────────────────────────────────────────────────
export default function EventsScreen() {
  const { theme } = useTheme();
  const civic = useCivic();
  const { events, sections, retrySection } = civic;
  // Only this tab's own section; a failed load says so instead of "no events".
  const loading = sections.events.status === 'loading' && events.length === 0;
  const failed = sections.events.status === 'failed' && events.length === 0;
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [adFeedbackOpen, setAdFeedbackOpen] = useState(false);
  // Checked by default — today's events that already started (9am while
  // it's now afternoon) read as stale/wrong sitting at the top of the
  // list. Only affects today; future days are untouched either way.
  const [hidePastToday, setHidePastToday] = useState(true);

  async function onRefresh() {
    setRefreshing(true);
    await civic.refresh();
    setRefreshing(false);
  }

  const now = new Date();
  const skunksHomeEvents: EventItem[] = SKUNKS_SCHEDULE
    .filter(g => g.isHome && new Date(skunksTimeToISO(g.date, g.time)) >= now)
    .map(g => ({
      title: `Tarp Skunks vs. ${g.opponent}`,
      startDate: skunksTimeToISO(g.date, g.time),
      endDate: skunksTimeToISO(g.date, g.time),
      location: g.promotion ? `Diethrick Park · ${g.promotion}` : 'Diethrick Park',
      category: 'Baseball',
      tags: ['tarp-skunks', 'pgcbl'],
      link: 'https://tarp-skunks-2026.vercel.app/',
    } as EventItem));
  const upcoming = [
    ...events.filter(e => isEventUpcomingOrOngoing(e, now)),
    ...skunksHomeEvents,
  ]
    .filter(e => {
      if (!hidePastToday) return true;
      const d = new Date(e.startDate);
      const isToday = d.toDateString() === now.toDateString();
      return !isToday || d >= now;
    })
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  const monthFilters = useMemo(() => buildMonthFilters(), []);
  const eventMonths = useMemo(() => new Set(upcoming.map(e => getEventMonth(e.startDate))), [upcoming]);

  const showPride = new Date('2026-06-14T23:59:00') > now;
  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: 'all',     label: 'All'          },
    { key: 'weekend', label: 'This Weekend' },
    { key: 'week',    label: 'This Week'    },
    ...(showPride ? [{ key: 'pride' as FilterKey, label: 'Pride' }] : []),
    ...monthFilters,
  ];

  const filtered = useMemo(() => {
    function getForFilter(key: FilterKey): EventItem[] {
      let result: EventItem[];
      if (key === 'all') {
        result = [...upcoming];
      } else if (key === 'weekend') {
        const [fri, sun] = getWeekendRange();
        result = upcoming.filter(e => { const d = new Date(e.startDate); return d >= fri && d <= sun; });
      } else if (key === 'week') {
        const [start, end] = getWeekRange();
        result = upcoming.filter(e => { const d = new Date(e.startDate); return d >= start && d <= end; });
      } else if (key === 'pride') {
        result = upcoming.filter(e =>
          /pride/i.test(e.category) ||
          (e.tags && e.tags.some(t => /pride/i.test(t)))
        );
      } else {
        result = upcoming.filter(e => getEventMonth(e.startDate) === key);
      }
      return result.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    }

    const primary = getForFilter(activeFilter);

    // If only 1 event on this filter, automatically widen to avoid featured-only view:
    // weekend → this week → current month → next month
    if (primary.length <= 1 && activeFilter === 'weekend') {
      const week = getForFilter('week');
      if (week.length > 1) return week;
      const month = MONTH_NAMES[new Date().getMonth()];
      const mo = getForFilter(month);
      if (mo.length > 1) return mo;
    } else if (primary.length <= 1 && activeFilter === 'week') {
      const month = MONTH_NAMES[new Date().getMonth()];
      const mo = getForFilter(month);
      if (mo.length > 1) return mo;
    }

    return primary;
  }, [upcoming, activeFilter]);

  // Sponsored shows — show in place of Featured if active
  const now2 = new Date();
  const activeSponsored = SPONSORED_SHOWS.filter(s => new Date(s.date) > now2);

  // The Featured slot is either a paid sponsored show or the ad-slot CTA —
  // never an auto-picked event — so the full list always renders below it.
  const dayGroups = groupByDay(filtered);

  // Each day's header stays pinned while its events scroll, so a long day never loses its date.
  // ScrollView counts direct children: the Featured block (always exactly one), then a header +
  // events pair per day.
  const showDays = !loading && filtered.length > 0;
  const stickyDayHeaders = showDays ? dayGroups.map((_, i) => 1 + i * 2) : [];

  return (
    <ThemedBackground>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <Text style={styles.title}>Events</Text>
        <Text style={[styles.subtitle, { color: theme.acc }]}>Upcoming in Jamestown</Text>

        {/* Filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          style={{ marginTop: 14 }}
        >
          {FILTERS.map(f => {
            const active = f.key === activeFilter;
            const hasEvents = f.key === 'all' || f.key === 'weekend' || f.key === 'week' || f.key === 'pride' || eventMonths.has(f.key);
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setActiveFilter(f.key)}
                activeOpacity={hasEvents ? 0.7 : 0.4}
                style={[
                  styles.chip,
                  active && {
                    backgroundColor: `rgba(${theme.accRGB},0.12)`,
                    borderColor: `rgba(${theme.accRGB},0.35)`,
                  },
                  !hasEvents && { opacity: 0.35 },
                ]}
              >
                <Text style={[styles.chipText, active && { color: theme.acc }]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Hide today's already-started events — on by default */}
        <TouchableOpacity
          onPress={() => setHidePastToday(v => !v)}
          activeOpacity={0.7}
          style={styles.hidePastRow}
        >
          <View style={[styles.hidePastBox, hidePastToday && { backgroundColor: theme.acc, borderColor: theme.acc }]}>
            {hidePastToday && <Ionicons name="checkmark" size={12} color="#000" />}
          </View>
          <Text style={styles.hidePastLabel}>Hide today's earlier events</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={stickyDayHeaders}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.acc}
            colors={[theme.acc]}
          />
        }
      >
        {/* Featured: paid sponsored shows, or the ad-slot CTA when there are none.
            One ternary, not two && blocks: React Native Web counts a false child
            when matching stickyHeaderIndices and native doesn't, so this must
            always be exactly one child for the day-header indices to line up. */}
        {activeSponsored.length > 0 ? (
          <>
            <View style={styles.sectionRow}>
              <Ionicons name="star-outline" size={12} color={theme.acc} />
              <Text style={[styles.sectionLabel, { color: theme.acc }]}>Featured</Text>
            </View>
            {activeSponsored.map(show => <SponsoredCard key={show.id} show={show} />)}
          </>
        ) : (
          <>
            <View style={styles.sectionRow}>
              <Ionicons name="star-outline" size={12} color={theme.acc} />
              <Text style={[styles.sectionLabel, { color: theme.acc }]}>Featured</Text>
            </View>
            <EventsFeaturedCarousel onAdvertise={() => setAdFeedbackOpen(true)} />
          </>
        )}

        {loading ? (
          <>
            {[1, 2, 3].map(i => (
              <View key={i} style={sk.rowCard}>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <SkeletonPulse width={40} height={40} borderRadius={6} accRGB={theme.accRGB} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <SkeletonPulse width="75%" height={14} borderRadius={4} accRGB={theme.accRGB} />
                    <SkeletonPulse width="45%" height={11} borderRadius={4} accRGB={theme.accRGB} />
                  </View>
                </View>
              </View>
            ))}
          </>
        ) : failed ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Events are unavailable right now.</Text>
            <TouchableOpacity onPress={() => retrySection('events')} activeOpacity={0.7} style={styles.retryPill} accessibilityRole="button" accessibilityLabel="Retry events">
              <Text style={styles.retryPillText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="calendar-outline" size={32} color="rgba(255,255,255,0.15)" style={{ marginBottom: 10 }} />
            <Text style={styles.emptyText}>
              {activeFilter === 'weekend'
                ? 'No events this weekend'
                : activeFilter === 'week'
                  ? 'No events this week'
                  : `No events in ${activeFilter}`}
            </Text>
          </View>
        ) : (
          dayGroups.flatMap(group => [
            <DayHeader key={`h-${group.dateKey}`} dateKey={group.dateKey} label={group.label} dow={group.dow} />,
            <View key={`d-${group.dateKey}`} style={{ marginBottom: 6 }}>
              {group.events.map((e, i) => <EventCard key={i} event={e} />)}
            </View>,
          ])
        )}

        <Text style={styles.disclaimer}>
          Events may be cancelled or changed without notice. Always check with the organizer before heading out.
        </Text>

        <Text style={[styles.footer, { color: `rgba(${theme.accRGB},0.2)` }]}>
          {civic.lastUpdated
            ? `Updated ${new Date(civic.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'Loading…'}
        </Text>
      </ScrollView>

      {adFeedbackOpen && (
        <View style={styles.fullOverlay}>
          <FeedbackScreen
            onClose={() => setAdFeedbackOpen(false)}
            initialType="event"
            initialMessage="I'd like to reserve a Featured Event slot on Events. "
          />
        </View>
      )}
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  fullOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 9999, elevation: 9999, flex: 1 },
  safe:     { paddingHorizontal: 20, paddingTop: 40, paddingBottom: 16 },
  title:    { fontFamily: 'Syne', fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  subtitle: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 4 },

  chipsRow: { flexDirection: 'row', gap: 8, paddingBottom: 4 },
  chip:     {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
  },
  chipText: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.55)' },

  hidePastRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  hidePastBox: {
    width: 16, height: 16, borderRadius: 4, borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center',
  },
  hidePastLabel: { fontFamily: 'Outfit', fontSize: 12, color: 'rgba(255,255,255,0.5)' },

  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 48 },

  sectionRow:  { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  sectionLabel:{ fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },

  emptyWrap: { paddingTop: 48, alignItems: 'center' },
  emptyText: { fontFamily: 'Outfit', fontSize: 14, color: 'rgba(255,255,255,0.55)' },
  retryPill: { marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  retryPillText: { fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: '#fff' },

  disclaimer: { fontFamily: 'Outfit', fontSize: 11, textAlign: 'center', color: 'rgba(255,255,255,0.55)', lineHeight: 17, marginTop: 24, marginHorizontal: 16 },
  footer:   { fontFamily: 'Outfit', fontSize: 10, textAlign: 'center', marginTop: 8 },
});

const sk = StyleSheet.create({
  rowCard: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 14, padding: 14, marginBottom: 6,
  },
});
