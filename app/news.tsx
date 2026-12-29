import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, Share, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedBackground } from '../components/ThemedBackground';
import { SkeletonPulse } from '../components/SkeletonPulse';
import { useTheme } from '../lib/ThemeContext';
import { useCivic } from '../lib/CivicDataContext';
import { dark } from '../lib/colors';
import { openLink } from '../lib/openLink';
import type { NewsItem } from '../hooks/useCivicData';
import { useOldJamestown } from '../lib/OldJamestownContext';
import { oldJamestownHeaderSource } from '../lib/oldJamestownImages';
import type { OldJamestownStory } from '../data/oldJamestown';


const HERO_PHOTOS = [
  require('../assets/JTNY1.png'),
  require('../assets/JTNY2.png'),
  require('../assets/JTNY3.png'),
  require('../assets/JTNY4.png'),
  require('../assets/JTNY5.png'),
];
const HERO_PHOTO = HERO_PHOTOS[Math.floor(Math.random() * HERO_PHOTOS.length)];

type NewsCategory = 'Music' | 'City' | 'State' | 'JCC' | 'Education' | 'Community' | 'Breaking' | 'Local';

function deriveCategory(title: string, source: string): NewsCategory {
  const t = title.toLowerCase();
  const s = source.toLowerCase();
  if (/\b(jcc|jamestown community college)\b/i.test(t) || s.includes('jcc')) return 'JCC';
  if (/breaking|urgent|alert|emergency/i.test(t)) return 'Breaking';
  if (/music|concert|band|jazz|blues|rock|hip.hop|symphony|choir|festival|setlist/i.test(t)) return 'Music';
  if (/school board|city council|mayor|budget|vote|election|municipal|zoning|permit|ordinance/i.test(t)) return 'City';
  if (/governor|legislature|assembly|senate|nys|nysdot|nysdec|albany|state police/i.test(t)) return 'State';
  // Incident/crime/safety — check before source-based fallbacks
  if (/dies|died|dead|killed|fatal|crash|accident|shooting|stabbing|arrested|charged|overdose|injured|rescue|missing/i.test(t)) return 'Local';
  if (s.includes('city') || s.includes('jamestown') || s.includes('bpu')) return 'City';
  if (s.includes('nys') || s.includes('dec') || s.includes('dot') || s.includes('wgrz')) return 'State';
  return 'Community';
}

const CATEGORY_COLORS: Record<NewsCategory, string> = {
  Music:     dark.category.music,      // rose
  City:      dark.category.city,       // cyan
  State:     dark.category.film,       // amber
  JCC:       dark.category.jcc,        // violet
  Education: dark.category.jcc,        // violet
  Community: dark.category.community,  // emerald
  Breaking:  dark.category.breaking,   // rose
  Local:     '#fb923c',                // orange-400 — incidents/safety
};

type IoniconName = keyof typeof Ionicons.glyphMap;

const CATEGORY_BANNERS: Record<NewsCategory, {
  grad: [string, string, string];
  gStart: { x: number; y: number };
  gEnd:   { x: number; y: number };
  icon:   IoniconName;
  bar:    string;   // top border color
}> = {
  Breaking:  {
    grad: ['rgba(239,68,68,0.55)', 'rgba(239,68,68,0.18)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'flame-outline', bar: '#ef4444',
  },
  Music:  {
    grad: ['rgba(251,113,133,0.50)', 'rgba(244,63,94,0.14)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'musical-notes-outline', bar: '#fb7185',
  },
  City:  {
    grad: ['rgba(34,211,238,0.42)', 'rgba(6,182,212,0.12)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'business-outline', bar: '#22d3ee',
  },
  State:  {
    grad: ['rgba(251,191,36,0.48)', 'rgba(245,158,11,0.14)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 1 }, gEnd: { x: 1, y: 0 },
    icon: 'flag-outline', bar: '#fbbf24',
  },
  JCC:  {
    grad: ['rgba(167,139,250,0.48)', 'rgba(139,92,246,0.14)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'trophy-outline', bar: '#a78bfa',
  },
  Education:  {
    grad: ['rgba(96,165,250,0.45)', 'rgba(59,130,246,0.14)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'school-outline', bar: '#60a5fa',
  },
  Community:  {
    grad: ['rgba(52,211,153,0.40)', 'rgba(16,185,129,0.12)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'people-outline', bar: '#34d399',
  },
  Local:  {
    grad: ['rgba(251,146,60,0.45)', 'rgba(234,88,12,0.12)', 'rgba(6,14,24,0.2)'],
    gStart: { x: 0, y: 0 }, gEnd: { x: 1, y: 1 },
    icon: 'newspaper-outline', bar: '#fb923c',
  },
};

function relativeTime(pubDate: string): string {
  if (!pubDate) return '';
  const diff = Date.now() - new Date(pubDate).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// Crime/incident keywords — all matching stories go to Police Blotter (shown last, collapsed).
export const CRIME_PATTERN = /\b(arrest|arrested|arraigned|charged|indicted|convicted|sentenc|prison|jail|fugitive|wanted|probation|appearance ticket|unlawful|trespass|harassment|dispute|domestic|assault|robbery|burglary|larceny|shoplifting|vandalism|graffiti|disorderly|drunken|dwi|dui|possession|meth|drug|gun|gunshot|shot|shooting|stabbing|homicide|manslaughter|murder|killed|fatal|manhunt|missing person|amber alert|sex crime|condemn|police|crime|verdict|guilty|plea|felony|misdemeanor)\b/i;

function isBlotter(item: NewsItem): boolean {
  return CRIME_PATTERN.test(item.title);
}

const TOP_STORY_MAX_AGE_MS = 36 * 60 * 60 * 1000; // hide if older than 36h

// Single source of truth for "Top Story" eligibility — Home's featured
// story and this tab's hero card must always pick the same item, or the
// app looks broken when they disagree for what's supposedly one story.
export function pickTopStory(news: NewsItem[]): NewsItem | null {
  return news.find(n =>
    n.pubDate &&
    Date.now() - new Date(n.pubDate).getTime() < TOP_STORY_MAX_AGE_MS &&
    !CRIME_PATTERN.test(n.title) &&
    n.source !== 'WJTN' // WJTN posts are a daily roundup split into pseudo-stories, not real discrete articles like WRFA/WGRZ — fine in the list, not headline-worthy
  ) ?? null;
}

type Bucket = { label: string; items: NewsItem[]; isBlotter?: boolean };

function bucketItems(items: NewsItem[]): Bucket[] {
  const now = Date.now();

  const mainItems   = items.filter(i => !isBlotter(i));
  const blotterItems = items.filter(isBlotter);

  // The feed only keeps the last five days (see cutoff below), so a calendar
  // "last week" bucket mislabels yesterday's stories on Sundays.
  const bins: Bucket[] = [
    { label: 'Just In',         items: [] },
    { label: 'Earlier Today',   items: [] },
    { label: 'Past Few Days',   items: [] },
  ];
  for (const item of mainItems) {
    const pubMs = new Date(item.pubDate || '').getTime();
    const hrs = (now - pubMs) / 3_600_000;
    if (hrs < 3)       bins[0].items.push(item);
    else if (hrs < 24) bins[1].items.push(item);
    else               bins[2].items.push(item);
  }

  const result = bins.filter(b => b.items.length > 0);
  if (blotterItems.length > 0) {
    result.push({ label: 'Police Blotter', items: blotterItems, isBlotter: true });
  }
  return result;
}

function shareItem(item: NewsItem) {
  Share.share({
    title: item.title,
    message: `${item.title}\n\nvia Chadakoin Now — Jamestown, NY\n${item.link ?? ''}`,
    url: item.link ?? '',
  }).catch(() => {});
}

function HeroCard({ item }: { item: NewsItem }) {
  const category = deriveCategory(item.title, item.source ?? '');
  const banner = CATEGORY_BANNERS[category];
  const bar = banner.bar;

  return (
    <TouchableOpacity
      onPress={() => openLink(item.link)}
      activeOpacity={0.75}
      style={hero.card}
    >
      <Image source={HERO_PHOTO} style={StyleSheet.absoluteFill as any} resizeMode="cover" />
      <LinearGradient
        colors={['transparent', 'rgba(4,10,22,0.7)', 'rgba(4,10,22,0.97)'] as any}
        start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[hero.accentBar, { backgroundColor: bar }]} />

      <View style={hero.badgeWrap}>
        <View style={[hero.topBadge, { borderColor: `${bar}80`, backgroundColor: 'rgba(0,0,0,0.55)' }]}>
          <View style={[hero.badgeDot, { backgroundColor: bar }]} />
          <Text style={[hero.topBadgeText, { color: '#fff' }]}>TOP STORY</Text>
        </View>
      </View>

      <View style={hero.content}>
        <Text style={hero.title} numberOfLines={3}>{item.title}</Text>
        {item.excerpt ? (
          <Text style={hero.excerpt} numberOfLines={2}>{item.excerpt}</Text>
        ) : null}
        <View style={hero.metaRow}>
          <Text style={hero.source}>{item.source}</Text>
          <Text style={hero.dot}>·</Text>
          <Text style={hero.time}>{relativeTime(item.pubDate)}</Text>
          <View style={{ flex: 1 }} />
          <TouchableOpacity
            onPress={() => shareItem(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <Ionicons name="share-social-outline" size={15} color="rgba(255,255,255,0.3)" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const hero = StyleSheet.create({
  card: {
    height: 220, borderRadius: 18, overflow: 'hidden',
    marginBottom: 12, position: 'relative',
  },
  accentBar: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, borderRadius: 2, zIndex: 2,
  },
  badgeWrap: {
    position: 'absolute', top: 14, left: 18, zIndex: 2,
  },
  topBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6, borderWidth: 1,
  },
  badgeDot: { width: 5, height: 5, borderRadius: 3 },
  topBadgeText: {
    fontFamily: 'DMSans_700Bold', fontSize: 10, letterSpacing: 0.8,
  },
  headerMeta: {
    fontFamily: 'DMSans_500Medium', fontSize: 11, color: 'rgba(255,255,255,0.55)',
  },
  categoryLabel: {
    fontFamily: 'DMSans_800ExtraBold', fontSize: 24, letterSpacing: 1,
  },
  content:{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, gap: 6, zIndex: 2 },
  title:  { fontFamily: 'Syne', fontSize: 14, fontWeight: '700', color: '#fff', letterSpacing: -0.3, lineHeight: 20 },
  excerpt:{ fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 19 },
  metaRow:{ flexDirection: 'row', alignItems: 'center', gap: 6 },
  source: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  dot:    { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.35)' },
  time:   { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)' },
});

function NewsRow({ item }: { item: NewsItem }) {
  const { theme } = useTheme();
  const category = deriveCategory(item.title, item.source ?? '');
  const color = CATEGORY_COLORS[category] ?? 'rgba(255,255,255,0.4)';
  const isWJTN = item.source === 'WJTN';
  const [expanded, setExpanded] = useState(false);

  const meta = (
    <View style={row.meta}>
      {item.source ? <Text style={row.source}>{item.source}</Text> : null}
      {item.source ? <Text style={row.dot}>·</Text> : null}
      <Text style={row.time}>{relativeTime(item.pubDate)}</Text>
      <Text style={row.dot}>·</Text>
      <Text style={[row.category, { color }]}>{category}</Text>
    </View>
  );

  if (isWJTN) {
    // Trim body to first paragraph to avoid showing entire radio bulletins
    const firstPara = (item.excerpt ?? '').split(/\n\n+/)[0].trim();
    const bodySnippet = firstPara.length > 280 ? firstPara.slice(0, 280).trimEnd() + '…' : firstPara;

    return (
      <View style={row.card}>
        <View style={[row.bar, { backgroundColor: color }]} />
        <View style={row.inner}>
          <TouchableOpacity onPress={() => setExpanded(e => !e)} activeOpacity={0.72}>
            <View style={row.topRow}>
              <Text style={row.title} numberOfLines={4}>{item.title}</Text>
              <Ionicons
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="rgba(255,255,255,0.3)"
                style={{ marginTop: 2 }}
              />
            </View>
            {meta}
          </TouchableOpacity>

          {expanded && (
            <View style={row.expandBody}>
              <Text style={row.bodyText}>{bodySnippet}</Text>
              <TouchableOpacity
                onPress={() => openLink(item.link)}
                activeOpacity={0.7}
                style={[row.sourceLink, { borderColor: `rgba(${theme.accRGB},0.25)` }]}
              >
                <Text style={[row.sourceLinkText, { color: theme.acc }]}>Read at source →</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity onPress={() => openLink(item.link)} activeOpacity={0.72} style={row.card}>
      <View style={[row.bar, { backgroundColor: color }]} />
      <View style={row.inner}>
        <View style={row.topRow}>
          <Text style={row.title}>{item.title}</Text>
          <TouchableOpacity
            onPress={() => shareItem(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            style={row.shareBtn}
          >
            <Ionicons name="share-social-outline" size={14} color="rgba(255,255,255,0.25)" />
          </TouchableOpacity>
        </View>
        {meta}
      </View>
    </TouchableOpacity>
  );
}

const row = StyleSheet.create({
  card:     {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 14, overflow: 'hidden', flexDirection: 'row', marginBottom: 6,
  },
  bar:      { width: 3, flexShrink: 0 },
  inner:    { flex: 1, padding: 14 },
  topRow:   { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  title:    { flex: 1, fontFamily: 'Syne', fontSize: 15, fontWeight: '700', color: '#fff', letterSpacing: -0.2, lineHeight: 21 },
  shareBtn: { paddingTop: 2 },
  meta:     { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  source:   { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.55)' },
  dot:      { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.35)' },
  time:     { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)' },
  category:      { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700' },
  expandBody:    { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', gap: 12 },
  bodyText:      { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 20 },
  sourceLink:    { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  sourceLinkText:{ fontFamily: 'Outfit', fontSize: 12, fontWeight: '700' },
});

const FENTON_DEADLINE = new Date('2026-07-24');

function FentonPinnedCard() {
  if (new Date() >= FENTON_DEADLINE) return null;
  return (
    <TouchableOpacity
      onPress={() => openLink('mailto:info@fentonhistorycenter.org')}
      activeOpacity={0.75}
      style={fenton.card}
    >
      <View style={fenton.bar} />
      <View style={fenton.inner}>
        <View style={fenton.topRow}>
          <View style={fenton.pill}>
            <Text style={fenton.pillText}>COMMUNITY</Text>
          </View>
          <Text style={fenton.deadline}>Deadline 7/23</Text>
        </View>
        <Text style={fenton.title}>Help Save the Fenton Mansion Roof</Text>
        <Text style={fenton.body}>
          The Fenton History Center needs your name on a community support list for a NY State preservation grant application — up to $675K for the roof. Just reply to an email. Free, no commitment.
        </Text>
        <View style={fenton.ctaRow}>
          <View style={fenton.cta}>
            <Text style={fenton.ctaText}>Add My Name</Text>
            <Ionicons name="mail-outline" size={12} color="#0a0e18" />
          </View>
          <TouchableOpacity onPress={() => openLink('https://www.wrfalp.com/fenton-history-center-working-on-finding-funds-for-replacing-roof-on-historic-mansion/')} activeOpacity={0.7}>
            <Text style={fenton.learnMore}>Full story →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const fenton = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(212,168,75,0.07)', borderWidth: 1, borderColor: 'rgba(212,168,75,0.25)',
    borderRadius: 14, overflow: 'hidden', flexDirection: 'row', marginBottom: 6,
  },
  bar:  { width: 3, backgroundColor: '#d4a84b', flexShrink: 0 },
  inner:{ flex: 1, padding: 14, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { backgroundColor: 'rgba(212,168,75,0.15)', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2 },
  pillText: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', color: '#d4a84b', letterSpacing: 1 },
  deadline: { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(212,168,75,0.6)' },
  title: { fontFamily: 'Syne', fontSize: 15, fontWeight: '700', color: '#fff', letterSpacing: -0.2, lineHeight: 21 },
  body:  { fontFamily: 'Outfit', fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 18 },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cta:  { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#d4a84b', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 5 },
  ctaText: { fontFamily: 'Syne', fontSize: 11, fontWeight: '700', color: '#0a0e18' },
  learnMore: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(212,168,75,0.7)', fontWeight: '600' },
});

function SectionHeader({ label, blotter, expanded, onToggle }: { label: string; blotter?: boolean; expanded?: boolean; onToggle?: () => void }) {
  const { theme } = useTheme();
  const color = blotter ? 'rgba(255,255,255,0.3)' : theme.acc;
  const gradColor = blotter ? 'rgba(255,255,255,0.08)' : `rgba(${theme.accRGB},0.25)`;
  const inner = (
    <View style={sec.row}>
      {blotter && <Ionicons name="shield-outline" size={10} color={color} style={{ marginRight: 2 }} />}
      <Text style={[sec.label, { color }]}>{label.toUpperCase()}</Text>
      <LinearGradient
        colors={[gradColor, 'transparent'] as any}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={sec.line}
      />
      {blotter && (
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={12} color={color}
        />
      )}
    </View>
  );
  if (blotter && onToggle) {
    return <TouchableOpacity onPress={onToggle} activeOpacity={0.7}>{inner}</TouchableOpacity>;
  }
  return inner;
}

const sec = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, marginTop: 4 },
  label: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 1.8 },
  line:  { flex: 1, height: 1 },
});

const OJ_SEPIA = '#d4a574';

const oj = StyleSheet.create({
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8, marginTop: 4 },
  sectionLabel: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 1.8, color: OJ_SEPIA },
  sectionLine: { flex: 1, height: 1 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginBottom: 8,
    borderRadius: 10, backgroundColor: 'rgba(42,28,16,0.4)', borderWidth: 1, borderColor: 'rgba(196,154,97,0.22)',
  },
  rowImage: { width: 48, height: 48, borderRadius: 6, backgroundColor: '#1a1008' },
  rowLabel: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', color: OJ_SEPIA },
  rowTitle: { fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: '#fff', marginTop: 2, lineHeight: 17 },
  chipsRow: { flexDirection: 'row', gap: 6, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: 'rgba(196,154,97,0.22)', backgroundColor: 'rgba(42,28,16,0.4)',
  },
  chipOn: { borderColor: 'rgba(212,165,116,0.7)', backgroundColor: 'rgba(212,165,116,0.16)' },
  chipText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: 'rgba(212,165,116,0.6)' },
  chipTextOn: { color: OJ_SEPIA },
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const LATEST_COUNT = 3;

// Archive stories grouped by release month (from publishDate), newest first.
// The year only shows once stories span more than one year.
function archiveMonths(stories: OldJamestownStory[]) {
  const keys = [...new Set(stories.map(s => s.publishDate.slice(0, 7)))].sort().reverse();
  const multiYear = new Set(keys.map(k => k.slice(0, 4))).size > 1;
  return keys.map(key => ({
    key,
    label: MONTHS[Number(key.slice(5, 7)) - 1] + (multiYear ? ` ${key.slice(0, 4)}` : ''),
    count: stories.filter(s => s.publishDate.startsWith(key)).length,
  }));
}

function OldJamestownRow({ story, onPress }: { story: OldJamestownStory; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={oj.row}>
      <Image source={oldJamestownHeaderSource(story.headerImage)} style={oj.rowImage} resizeMode="cover" accessibilityLabel={story.headerImageAlt} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={oj.rowLabel}>{story.year}</Text>
        <Text style={oj.rowTitle} numberOfLines={2}>{story.title}</Text>
      </View>
      <Ionicons name="chevron-forward" size={13} color="rgba(212,165,116,0.4)" />
    </TouchableOpacity>
  );
}

export default function NewsScreen() {
  const { theme } = useTheme();
  const civic = useCivic();
  const { news, sections, retrySection } = civic;
  // Only this tab's own section; a failed load says so instead of "no news".
  const loading = sections.news.status === 'loading' && news.length === 0;
  const failed = sections.news.status === 'failed' && news.length === 0;
  const [refreshing, setRefreshing] = useState(false);
  const [blotterOpen, setBlotterOpen] = useState(false);
  const { releasedStories, openStory } = useOldJamestown();
  // Archive list: 'latest' shows the newest few, or a release month (YYYY-MM).
  const [archiveFilter, setArchiveFilter] = useState('latest');
  const archiveMonthList = archiveMonths(releasedStories);
  const shownStories = archiveFilter === 'latest'
    ? releasedStories.slice(0, LATEST_COUNT)
    : releasedStories.filter(s => s.publishDate.startsWith(archiveFilter));

  async function onRefresh() {
    setRefreshing(true);
    await civic.refresh();
    setRefreshing(false);
  }

  const cutoff = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
  const filtered = news
    .filter(item => !item.pubDate || new Date(item.pubDate) >= cutoff);

  // Same eligibility rule as Home's featured story — whichever item this
  // picks is the one promoted to the hero card below, wherever it lands
  // chronologically. Previously this tab just hero'd whatever was first in
  // the list, which could be a WJTN roundup post Home would never feature.
  const topStory = pickTopStory(filtered);
  const buckets = bucketItems(filtered);

  return (
    <ThemedBackground>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <Text style={styles.title}>Local <Text style={{ color: theme.acc }}>News</Text></Text>
        <Text style={[styles.subtitle, { color: theme.acc }]}>Jamestown, NY</Text>

      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.acc}
            colors={[theme.acc]}
          />
        }
      >
        {loading ? (
          // Skeleton
          <>
            <View style={[skel.heroCard]}>
              <SkeletonPulse width="100%" height={148} borderRadius={0} accRGB={theme.accRGB} />
              <View style={{ padding: 16, gap: 8 }}>
                <SkeletonPulse width="85%" height={18} borderRadius={5} accRGB={theme.accRGB} />
                <SkeletonPulse width="100%" height={13} borderRadius={4} accRGB={theme.accRGB} />
                <SkeletonPulse width="65%" height={13} borderRadius={4} accRGB={theme.accRGB} />
                <SkeletonPulse width={120} height={11} borderRadius={4} accRGB={theme.accRGB} />
              </View>
            </View>
            {[1, 2, 3].map(i => (
              <View key={i} style={skel.rowCard}>
                <SkeletonPulse width="90%" height={15} borderRadius={4} accRGB={theme.accRGB} />
                <SkeletonPulse width="70%" height={11} borderRadius={4} accRGB={theme.accRGB} style={{ marginTop: 8 }} />
              </View>
            ))}
          </>
        ) : failed ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>News is unavailable right now.</Text>
            <TouchableOpacity onPress={() => retrySection('news')} activeOpacity={0.7} style={styles.retryPill} accessibilityRole="button" accessibilityLabel="Retry news">
              <Text style={styles.retryPillText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No news available right now.</Text>
          </View>
        ) : (
          <>
            {/* Top Story always leads the page — it must not render in
                whatever bucket it naturally falls into, or a newer but
                ineligible (WJTN/crime) item bucketed ahead of it pushes
                the hero down the page instead of keeping it up top. */}
            {topStory && <><HeroCard item={topStory} /><FentonPinnedCard /></>}
            {buckets.map((bucket) => {
              const visibleItems = bucket.isBlotter ? bucket.items : bucket.items.filter(item => item !== topStory);
              if (visibleItems.length === 0) return null;
              return (
                <View key={bucket.label} style={{ marginBottom: 8 }}>
                  <SectionHeader
                    label={bucket.label}
                    blotter={bucket.isBlotter}
                    expanded={blotterOpen}
                    onToggle={() => setBlotterOpen(o => !o)}
                  />
                  {(!bucket.isBlotter || blotterOpen) && visibleItems.map((item, i) => (
                    <NewsRow key={i} item={item} />
                  ))}
                </View>
              );
            })}
          </>
        )}

        {releasedStories.length > 0 && (
          <View style={{ marginTop: 4, marginBottom: 8 }}>
            <View style={oj.sectionHeaderRow}>
              <Text style={oj.sectionLabel}>FROM JAMESTOWN’S ARCHIVES</Text>
              <LinearGradient
                colors={['rgba(212,165,116,0.3)', 'transparent'] as any}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={oj.sectionLine}
              />
            </View>
            {releasedStories.length > LATEST_COUNT && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={oj.chipsRow}>
                {[{ key: 'latest', label: 'Latest', count: 0 }, ...archiveMonthList].map(m => {
                  const on = archiveFilter === m.key;
                  return (
                    <TouchableOpacity key={m.key} onPress={() => setArchiveFilter(m.key)} activeOpacity={0.7}
                      style={[oj.chip, on && oj.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}
                      accessibilityLabel={m.key === 'latest' ? 'Latest stories' : `${m.label}, ${m.count} ${m.count === 1 ? 'story' : 'stories'}`}>
                      {/* Month names only: a count next to a short month ("Dec · 1") read like a date. */}
                      <Text style={[oj.chipText, on && oj.chipTextOn]}>{m.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
            {shownStories.map(story => (
              <OldJamestownRow key={story.id} story={story} onPress={() => openStory(story.slug)} />
            ))}
          </View>
        )}

        {/* was 0.2 alpha — effectively invisible against the dark page */}
        <Text style={[styles.footer, { color: `rgba(${theme.accRGB},0.55)` }]}>
          WRFA-LP 107.9 · jamestownny.gov · roberthjackson.org
        </Text>
      </ScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  safe:     { paddingHorizontal: 20, paddingTop: 40, paddingBottom: 16 },
  title:    { fontFamily: 'Syne', fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  subtitle: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 4 },

  chipsRow: { flexDirection: 'row', gap: 8, paddingBottom: 4 },
  chip:     {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
  },
  chipText: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.55)' },

  content:  { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 48 },

  emptyWrap: { paddingTop: 40, alignItems: 'center' },
  emptyText: { fontFamily: 'Outfit', fontSize: 14, color: 'rgba(255,255,255,0.55)' },
  retryPill: { marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  retryPillText: { fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: '#fff' },

  footer:   { fontFamily: 'Outfit', fontSize: 10, textAlign: 'center', marginTop: 16 },
});

const skel = StyleSheet.create({
  heroCard: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 18, overflow: 'hidden', marginBottom: 12,
  },
  rowCard: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 14, padding: 14, marginBottom: 6,
  },
});
