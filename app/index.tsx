import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Image,
  TouchableOpacity, Animated, Easing, Platform, RefreshControl, AppState, useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { WeatherData } from '../services/weather';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../lib/ThemeContext';
import { ThemedBackground } from '../components/ThemedBackground';
import { SkeletonPulse } from '../components/SkeletonPulse';
import { PulsingDot } from '../components/PulsingDot';
import { useReducedMotion } from '../lib/useReducedMotion';
import { EventItem, NewsItem } from '../hooks/useCivicData';
import { useCivic } from '../lib/CivicDataContext';
import { SKUNKS_SCHEDULE } from '../lib/skunksSchedule';
import { useTodaysFact } from '../lib/useTodaysFact';
import { usePartners } from '../lib/usePartnerSpotlight';
import { PartnersCarousel } from '../components/partners/PartnersCarousel';
import RateCardScreen from './rate-card';
import { openLink } from '../lib/openLink';
import { useRadio } from '../lib/RadioContext';
import { useOldJamestown } from '../lib/OldJamestownContext';
import { oldJamestownHeaderSource } from '../lib/oldJamestownImages';
import { OLD_JAMESTOWN_HEADER_ASPECT, oldJamestownLabel } from '../data/oldJamestown';
import { apiUrl } from '../lib/api';
import SettingsScreen from './settings';
import CityServicesScreen from './city-services';
import RecyclingScreen from './recycling';
import ParkingScreen from './parking';
import { WaterTitle } from '../components/WaterTitle';
import { SantaHat } from '../components/holiday/SantaHat';
import { Snowfall } from '../components/holiday/Snowfall';
import { useHolidayTheme } from '../lib/holidayTheme';
import { dark, WARN_COLOR } from '../lib/colors';
import { pickTopStory } from './news';
import { HOME_SPONSOR } from '../data/homeSponsor';
import { getHolidayNotice } from '../data/bpuHolidays';
import { getRecyclingSchedule } from '../lib/recyclingSchedule';
import FeedbackScreen from './feedback';
import { CityNotice, CityNoticeDetail, NOTICE_COLOR } from '../components/CityNoticeDetail';
const HERO_PHOTOS = Platform.OS === 'web'
  ? [
    { source: { uri: '/JTNY1.jpg' }, scale: 1.0, translateY: -65 },
    { source: { uri: '/JTNY2.jpg' }, scale: 1.0, translateY: -20 },
    { source: { uri: '/JTNY3.jpg' }, scale: 1.0, translateY: -30 },
    { source: { uri: '/JTNY4.jpg' }, scale: 1.0, translateY: -20 },
  ]
  : [
    { source: require('../assets/JTNY1.png'), scale: 1.0, translateY: -65 },
    { source: require('../assets/JTNY2.png'), scale: 1.0, translateY: -20 },
    { source: require('../assets/JTNY3.png'), scale: 1.0, translateY: -30 },
    { source: require('../assets/JTNY4.png'), scale: 1.0, translateY: -20 },
  ];
// On web: always JTNY1 so the <link rel="preload"> in +html.tsx reliably matches
const HERO_PHOTO = Platform.OS === 'web'
  ? HERO_PHOTOS[0]
  : HERO_PHOTOS[Math.floor(Math.random() * HERO_PHOTOS.length)];

// Hand-curated like the Medicare 101 / Energy Workshop events — no feed for
// county health alerts. Hidden after expiresAfter (local-date comparison,
// see localDateKey below, to dodge the UTC-midnight Date-parsing trap);
// bump expiresAfter instead if the county posts new exposure windows.
const HEALTH_NOTICE = {
  title: 'Measles in Chautauqua County',
  badge: 'HEALTH NOTICE',
  expiresAfter: '2026-10-20',
  body: 'The county has 3 confirmed measles cases this year and NY has declared a State Disaster Emergency. If you were at the UPMC Chautauqua Emergency Dept (207 Foote Ave) Sat 9/26 9pm–Sun 9/27 1am, watch for symptoms through Oct 17. If you were there Tue 9/29 9am–4pm, watch through Oct 20. Symptoms: fever, cough, runny nose, red eyes, then a rash. Call your doctor or the ER before you go in. Not sure you’re immune (2 MMR doses, or born before 1957)? Call your provider or the county health department.',
  phoneLabel: 'Call County Health 716-753-4491',
  phone: 'tel:7167534491',
  linkLabel: 'County exposure notice',
  link: 'https://chautauquacountyny.gov/public-health/news/chautauqua-county-health-department-alerts-community-potential-measles-exposures',
};
// Local-date (not UTC) comparison — same reasoning as computeElection2026Service
// etc. in city-services.tsx: a date-only string parses as UTC midnight via
// the Date constructor, which is hours before actual local midnight.
function localDateKey(d: Date): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDateBadge() {
  const d = new Date();
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  return `${days[d.getDay()]} ${d.getDate()}`;
}

function getParkingModeNote(): string | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const month = today.getMonth() + 1;
  const isDaily = month >= 11 || month <= 3;
  if (isDaily) {
    const year = month >= 4 ? today.getFullYear() + 1 : today.getFullYear();
    const end = new Date(year, 3, 1);
    const days = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (days > 60) return null;
    return `${days}d until monthly`;
  }
  const year = month >= 11 ? today.getFullYear() + 1 : today.getFullYear();
  const end = new Date(year, 10, 1);
  const days = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (days > 60) return null;
  return `${days}d until daily`;
}

// Home "Presented by" — a single sponsor slot, deliberately much quieter
// than the Visit/Events/Sports ad cards: no border, no background, no
// button chrome. A label and a name (or a discreet inquire link) is it.
function PresentedByRow({ onInquire }: { onInquire: () => void }) {
  const { theme } = useTheme();
  return (
    <View style={presentedBy.row}>
      <Text style={presentedBy.label}>PRESENTED BY</Text>
      {HOME_SPONSOR ? (
        <TouchableOpacity
          onPress={() => HOME_SPONSOR!.website && openLink(HOME_SPONSOR!.website)}
          activeOpacity={HOME_SPONSOR!.website ? 0.6 : 1}
        >
          <Text style={[presentedBy.name, { color: theme.acc }]}>{HOME_SPONSOR.name}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity onPress={onInquire} activeOpacity={0.6}>
          <Text style={[presentedBy.inquire, { color: `rgba(${theme.accRGB},0.4)` }]}>Inquire →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const presentedBy = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, paddingHorizontal: 2 },
  label: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.55)' },
  name: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700' },
  inquire: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '600' },
});

function getNextEvent(events: EventItem[]): EventItem | null {
  // Deliberately stricter than the full Events list: this feeds a single
  // "what's next" card with a static start-time badge, so showing an
  // event that's merely still-ongoing-per-grace-period (e.g. a 9am event
  // at 3pm) reads as stale/wrong here, even though the same event
  // correctly stays visible in the scrollable Events list.
  const now = new Date();
  return events.find(e => new Date(e.startDate) >= now) ?? null;
}

function getNextEventLabel(event: EventItem): string {
  const now = new Date();
  const d = new Date(event.startDate);
  const todayMidnight = new Date(now); todayMidnight.setHours(0, 0, 0, 0);
  const tomorrowMidnight = new Date(todayMidnight); tomorrowMidnight.setDate(todayMidnight.getDate() + 1);
  const dayAfterMidnight = new Date(tomorrowMidnight); dayAfterMidnight.setDate(tomorrowMidnight.getDate() + 1);
  const day = d.getDay();
  if (d >= todayMidnight && d < tomorrowMidnight) {
    // "Tonight" only reads right for an evening event — a 1pm event today
    // isn't tonight yet, even though it's the soonest upcoming one.
    return d.getHours() >= 17 ? 'Tonight' : 'Today';
  }
  if (d >= tomorrowMidnight && d < dayAfterMidnight) return 'Tomorrow';
  if (day === 6 || day === 0) return 'This Weekend';
  return 'Coming Up';
}

// "2:15 PM" today, "Dec 28, 2:15 PM" otherwise.
function savedTime(ts: number): string {
  const d = new Date(ts);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString()
    ? time
    : `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${time}`;
}

function relativeTime(dateStr: string | number): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

// Derive a color from a news story's title + source — mirrors news.tsx logic
function storyMeta(title: string, source: string): { color: string; label: string } {
  const t = title.toLowerCase();
  const s = source.toLowerCase();
  if (/\b(jcc|jamestown community college)\b/i.test(t) || s.includes('jcc')) return { color: '#a78bfa', label: 'JCC' };
  if (/breaking|urgent|alert|emergency/i.test(t)) return { color: '#ef4444', label: 'BREAKING' };
  if (/dies|died|killed|fatal|crash|accident|shooting|arrested|injured|missing/i.test(t)) return { color: '#fb923c', label: 'LOCAL' };
  if (/music|concert|band|jazz|blues|rock|festival/i.test(t)) return { color: '#fb7185', label: 'MUSIC' };
  if (/school board|city council|mayor|budget|vote|election|municipal/i.test(t)) return { color: '#22d3ee', label: 'CITY' };
  if (/governor|legislature|assembly|senate|nys|albany/i.test(t)) return { color: '#fbbf24', label: 'STATE' };
  if (s.includes('city') || s.includes('jamestown') || s.includes('bpu')) return { color: '#22d3ee', label: 'CITY' };
  if (s.includes('nys') || s.includes('dec') || s.includes('dot')) return { color: '#fbbf24', label: 'STATE' };
  return { color: '#34d399', label: 'COMMUNITY' };
}
function eventCategoryColor(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('music') || c.includes('concert')) return dark.category.music;
  if (c.includes('film') || c.includes('screen')) return dark.category.film;
  if (c.includes('art') || c.includes('exhibit') || c.includes('theater') || c.includes('theatre')) return dark.category.arts;
  return dark.category.community;
}

const SPEC_RULE = 'rgba(255,255,255,0.12)';

// "7 mph" → { num: '7', unit: 'mph' }; anything without a number → null.
function splitMeasure(raw?: string | null): { num: string; unit: string } | null {
  const m = String(raw ?? '').trim().match(/^(-?\d+(?:\.\d+)?)\s*(.*)$/);
  return m ? { num: m[1], unit: m[2] } : null;
}

type SpecCell = { key: string; icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; label: string; value: React.ReactNode };

// Inline " · gusts 13" after the wind value. When a narrow cell wraps it
// under the value, the leading dot goes; latched so the shorter text can't
// flip back inline and flicker.
function GustSuffix({ gust, size, lineSize }: { gust: string; size: number; lineSize: number }) {
  const [wrapped, setWrapped] = useState(false);
  return (
    <Text
      style={[styles.specSuffix, { fontSize: size }]}
      // Baseline alignment already drops it a few points when inline; a
      // wrap moves it down most of a value line.
      onLayout={e => { if (!wrapped && e.nativeEvent.layout.y > lineSize * 0.7) setWrapped(true); }}
    >
      {wrapped ? `gusts ${gust}` : ` · gusts ${gust}`}
    </Text>
  );
}

// UV | Wind over Feels like | Humidity, hairlines only. A hidden cell
// reflows the grid: an odd last cell spans the full width.
function WeatherSpecGrid({ weather, narrow }: { weather: WeatherData; narrow: boolean }) {
  const { theme } = useTheme();
  const valueSize = narrow ? 15 : 17;
  const suffixSize = narrow ? 11 : 12;
  const V = ({ children, color }: { children: React.ReactNode; color?: string }) => (
    <Text style={[styles.specValue, { fontSize: valueSize }, color ? { color } : null]}>{children}</Text>
  );
  // Separate Text so it stays on the value's baseline, and wraps under the
  // value as a unit (left-aligned) only when the cell is too narrow.
  const S = ({ children }: { children: React.ReactNode }) => (
    <Text style={[styles.specSuffix, { fontSize: suffixSize }]}>{children}</Text>
  );

  const cells: SpecCell[] = [];
  if (weather.uvIndex != null) {
    cells.push({ key: 'uv', icon: 'white-balance-sunny', label: 'UV', value: <><V>{weather.uvIndex}</V>{weather.uvLabel ? <S> · {weather.uvLabel}</S> : null}</> });
  }
  const wind = splitMeasure(weather.wind);
  const gust = splitMeasure(weather.windGust)?.num;
  const dir = weather.windDir ? `${weather.windDir} ` : '';
  cells.push({
    key: 'wind', icon: 'weather-windy', label: 'Wind',
    value: wind
      ? <><V>{dir}{wind.num}{wind.unit ? <S> {wind.unit}</S> : null}</V>{gust ? <GustSuffix gust={gust} size={suffixSize} lineSize={valueSize} /> : null}</>
      : <V>{dir}{weather.wind}</V>,
  });
  if (weather.feelsLike && weather.feelsLike !== weather.temp) {
    // The card's only accent-colored value.
    cells.push({ key: 'feels', icon: 'thermometer', label: 'Feels like', value: <V color={theme.acc}>{weather.feelsLike}</V> });
  }
  if (weather.humidity) {
    const h = splitMeasure(weather.humidity);
    cells.push({ key: 'humidity', icon: 'water-outline', label: 'Humidity', value: h ? <><V>{h.num}</V><S>{h.unit}</S></> : <V>{weather.humidity}</V> });
  }

  const rows: SpecCell[][] = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(cells.slice(i, i + 2));

  return (
    <View style={styles.specGrid}>
      {rows.map((row, r) => (
        <View key={r}>
          {r > 0 && <View style={styles.specRule} />}
          <View style={styles.specRow}>
            {row.map((c, i) => (
              <React.Fragment key={c.key}>
                {i > 0 && <View style={styles.specDivider} />}
                <View
                  style={[styles.specCell, row.length === 2 && (i === 0 ? { paddingRight: 12 } : { paddingLeft: 12 })]}
                  accessible
                >
                  <MaterialCommunityIcons name={c.icon} size={18} color={dark.text.muted} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.specLabel} numberOfLines={1}>{c.label}</Text>
                    <View style={styles.specValueRow}>{c.value}</View>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// Shown wherever a section failed with nothing cached to fall back on.
function SectionRetryRow({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <View style={styles.retryRow}>
      <Ionicons name="alert-circle-outline" size={16} color={WARN_COLOR} />
      <Text style={styles.retryText}>{label} unavailable</Text>
      <TouchableOpacity onPress={onRetry} activeOpacity={0.7} style={styles.retryPill} accessibilityRole="button" accessibilityLabel={`Retry ${label.toLowerCase()}`} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
        <Text style={styles.retryPillText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );
}

function NoticeCard({ notice, onPress }: { notice: CityNotice; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
      <LinearGradient
        colors={[`rgba(${theme.accRGB},0.13)`, 'transparent']}
        start={{ x: 0, y: 0.5 }} end={{ x: 0.75, y: 0.5 }}
        style={styles.todayCard}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.todayCategoryLabel, { color: NOTICE_COLOR }]}>{notice.category}</Text>
          <Text style={styles.todayCardTitle}>{notice.title}</Text>
          {notice.summary ? <Text style={styles.todayCardSub}>{notice.summary}</Text> : null}
        </View>
        {notice.badge ? (
          <Text style={[styles.todayCardMeta, { textAlign: 'right', color: NOTICE_COLOR }]}>{notice.badge}</Text>
        ) : null}
        <Ionicons name="chevron-forward" size={13} color={dark.text.muted} />
      </LinearGradient>
    </TouchableOpacity>
  );
}

// Grows from 0 to its content's measured height. The content is unmounted
// once fully collapsed, so hidden cards can't take keyboard or screen-reader
// focus.
function Expander({ open, children }: { open: boolean; children: React.ReactNode }) {
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;
  const [contentH, setContentH] = useState(0);
  const [mounted, setMounted] = useState(open);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (open) setMounted(true);
    const anim = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: reduceMotion ? 0 : 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // height can't run on the native driver
    });
    anim.start(({ finished }) => { if (finished && !open) setMounted(false); });
    return () => anim.stop();
  }, [open]);

  if (!mounted) return null;
  return (
    <Animated.View style={{ overflow: 'hidden', height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, contentH] }) }}>
      <View onLayout={e => setContentH(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}

export default function HomeScreen({ onNavigateToTab, isActive = true }: { onNavigateToTab?: (index: number) => void; isActive?: boolean }) {
  const { theme } = useTheme();
  // Under 360px wide (iPhone SE, 320px browsers) the header tightens so the
  // title doesn't truncate to "Chadakoin N…".
  const { width: winWidth } = useWindowDimensions();
  const narrow = winWidth < 360;
  const narrow350 = winWidth < 350;
  const [gasPrice, setGasPrice] = useState<{ regional: string | null; national: string | null; diff: number | null; period: string | null } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cityServicesOpen, setCityServicesOpen] = useState(false);
  const [sponsorFeedbackOpen, setSponsorFeedbackOpen] = useState(false);
  const [rateCardOpen, setRateCardOpen] = useState(false);
  // "With thanks" carousel animates only while Home is the active tab, the
  // carousel is scrolled into view, and the app is in the foreground.
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [carouselOnScreen, setCarouselOnScreen] = useState(false);
  const holiday = useHolidayTheme();
  const carouselBox = useRef({ y: 0, h: 0 });
  const scrollBox = useRef({ y: 0, h: 0 });
  const checkCarouselOnScreen = () => {
    const c = carouselBox.current, v = scrollBox.current;
    const on = c.h > 0 && v.h > 0 && c.y < v.y + v.h - 40 && c.y + c.h > v.y + 40;
    setCarouselOnScreen(prev => (prev === on ? prev : on));
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => setAppActive(s === 'active'));
    return () => sub.remove();
  }, []);
  const [recyclingOpen, setRecyclingOpen] = useState(false);
  const [parkingOpen, setParkingOpen] = useState(false);
  // Session only: Home starts collapsed on every load or launch.
  const [noticesExpanded, setNoticesExpanded] = useState(false);
  const [openNotice, setOpenNotice] = useState<CityNotice | null>(null);
  const { radioPlaying, radioLoading, nowPlaying, toggleRadio, ownerMode, toggleOwnerMode } = useRadio();
  const [cdirExpanded, setCdirExpanded] = useState(false);
  // Hidden owner toggle: 5 taps on the CDIR label within 3s keeps the
  // station owner's own listening out of the listener stats.
  const cdirTapsRef = useRef<number[]>([]);
  function onCdirLabelTap() {
    const now = Date.now();
    const taps = [...cdirTapsRef.current.filter(t => now - t < 3_000), now];
    if (taps.length >= 5) {
      cdirTapsRef.current = [];
      toggleOwnerMode();
    } else {
      cdirTapsRef.current = taps;
    }
  }
  const [refreshing, setRefreshing] = useState(false);
  const [widgetBanner, setWidgetBanner] = useState(false);
  const [alertExpanded, setAlertExpanded] = useState(false);
  // Keyed to the notice's own title (not a flat constant) so a future,
  // different health notice isn't pre-dismissed by an old flag left over
  // from this one.
  // Starts collapsed. Expanded, this banner ran ~40% of a phone screen and
  // sits above everything else on Home, so it buried the weather/civic
  // cards on every visit. Collapsed-by-default keeps the notice present and
  // one tap away without taking the screen hostage.
  //
  // This also replaces the old persisted "dismissed" flag: collapsed IS the
  // dismissed state now, so there's nothing left for it to control. The
  // one-line form stays until the notice's expiresAfter date rather than
  // being permanently dismissible — it's public-health info with a short
  // shelf life, and one line is a fair standing cost.
  const [healthNoticeExpanded, setHealthNoticeExpanded] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AsyncStorage.getItem('widget_promo_shown').then(v => {
      if (!v) setWidgetBanner(true);
    });
  }, []);

  const civic = useCivic();

  const dateBadge = getDateBadge();

  // Weather and notices come from CivicData, shared with the loading screen.
  const { weather, notices, homeLimit: noticeLimit, sections, retrySection } = civic;
  const newsLoading = sections.news.status === 'loading' && civic.news.length === 0;
  const newsMissing = sections.news.status === 'failed' && civic.news.length === 0;
  const eventsLoading = sections.events.status === 'loading' && civic.events.length === 0;
  const eventsMissing = sections.events.status === 'failed' && civic.events.length === 0;

  useEffect(() => {
    fetch(apiUrl('/api/gas')).then(r => r.json()).then(setGasPrice).catch(() => {});
  }, []);

  async function onRefresh() {
    setRefreshing(true);
    await civic.refresh();
    setRefreshing(false);
  }

  const glassWeb = Platform.OS === 'web'
    ? { backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' } as any
    : {};

  const { parking, recycling, alerts, dpw } = civic;
  const { latestStory, openStory } = useOldJamestown();
  const todaysFact = useTodaysFact();
  const partners = usePartners();
  // Null outside a BPU holiday week, so the strip hides itself.
  const holidayNotice = getHolidayNotice(new Date(), getRecyclingSchedule().holidays);

  const dpwStreetItems = dpw?.items.filter(i => !i.isCitywideSupport) ?? [];

  // Only worth saying when BPU's copy is over a day old.
  const alertsUpdated = alerts.fetchedAt && Date.now() - alerts.fetchedAt > 24 * 60 * 60 * 1000
    ? savedTime(alerts.fetchedAt)
    : null;

  const snowEmergency = alerts.activeAlerts.find(a =>
    a.title.toLowerCase().includes('snow emergency')
  );

  const showHealthNotice = localDateKey(new Date()) <= HEALTH_NOTICE.expiresAfter;

  // School delays/closings — scan news for delay keywords, show within school-year months (Sep–Jun)
  const schoolMonth = (() => { const m = new Date().getMonth() + 1; return m >= 9 || m <= 6; })();
  const DELAY_PATTERN = /\b(delay|delayed|closing|closed|cancel|cancellation|2.hour)\b/i;
  const SCHOOL_POLICY_PATTERN = /\b(budget|mandate|bill|legislation|law|nys|state|federal|senate|assembly|congress|electric|ev|bpu|utility|utilities|homeless|hotel|shelter|housing)\b/i;
  const schoolAlert = schoolMonth
    ? civic.news.find(n => DELAY_PATTERN.test(n.title) && /\b(school|district|jamestown|chautauqua)\b/i.test(n.title) && !SCHOOL_POLICY_PATTERN.test(n.title))
    : null;

  const topStory: NewsItem | null = pickTopStory(civic.news);
  const skunksAsEvents: EventItem[] = SKUNKS_SCHEDULE
    .filter(g => g.isHome)
    .map(g => {
      const [timeStr, ampm] = g.time.split(' ');
      const [h, m] = timeStr.split(':').map(Number);
      let hours = h;
      if (ampm === 'PM' && h !== 12) hours += 12;
      if (ampm === 'AM' && h === 12) hours = 0;
      const iso = `${g.date}T${String(hours).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
      return {
        title: `Tarp Skunks vs. ${g.opponent}`,
        startDate: iso, endDate: iso,
        location: g.promotion ? `Diethrick Park · ${g.promotion}` : 'Diethrick Park',
        category: 'Baseball', tags: ['tarp-skunks'],
        link: 'https://tarp-skunks-2026.vercel.app/',
      } as EventItem;
    });
  const allUpcoming = [...civic.events, ...skunksAsEvents]
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const weekendEvent = getNextEvent(allUpcoming);

  // Simplify recycling material name — strip parenthetical, shorten known long names
  const recyclingRaw = recycling.thisWeek.material;
  const recyclingMatch = recyclingRaw.match(/^(.+?)\s*\((.+)\)$/);
  const recyclingName = (recyclingMatch ? recyclingMatch[1].trim() : recyclingRaw)
    .replace(/^Corrugated Cardboard & Boxboard$/i, 'Cardboard & Boxboard')
    .replace(/^Corrugated Cardboard$/i, 'Cardboard');

  const updatedTime = civic.lastUpdated
    ? new Date(civic.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <ThemedBackground>
      {holiday && <Snowfall active={isActive && appActive} />}

      <SafeAreaView edges={['top']} style={[styles.header, narrow && styles.headerNarrow]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            {holiday ? (
              <View style={styles.titleWrap}>
                <WaterTitle />
                <SantaHat />
              </View>
            ) : <WaterTitle />}
            <View style={styles.cityRow}>
              <Text style={[styles.appCity, { color: theme.acc }]}>Jamestown, NY</Text>
              {/* Background refresh of cached data; pull-to-refresh has its own spinner. */}
              {civic.updating && !refreshing && (
                <Text style={styles.updatingText} accessibilityLiveRegion="polite">· Updating</Text>
              )}
            </View>
          </View>
          <View style={[styles.headerRight, narrow && { gap: 6 }]}>
            <View style={[styles.dateBadge, narrow && styles.dateBadgeNarrow, { backgroundColor: `rgba(${theme.accRGB},0.1)`, borderColor: `rgba(${theme.accRGB},0.3)` }]}>
              <PulsingDot color={theme.acc} />
              <Text style={[styles.dateBadgeText, narrow && { letterSpacing: 0.6 }, { color: theme.acc }]}>{dateBadge}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setSettingsOpen(true)}
              activeOpacity={0.7}
              style={styles.settingsBtn}
            >
              <Ionicons name="settings-outline" size={18} color="rgba(255,255,255,0.4)" />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {snowEmergency && (
        <View style={styles.snowBanner}>
          <Ionicons name="snow" size={18} color="#fff" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.snowBannerTitle}>Snow Emergency Active</Text>
            <Text style={styles.snowBannerBody} numberOfLines={2}>{snowEmergency.title}</Text>
            {alertsUpdated ? <Text style={styles.snowBannerBody}>Updated {alertsUpdated}</Text> : null}
          </View>
          {snowEmergency.link ? (
            <TouchableOpacity onPress={() => openLink(snowEmergency.link)} activeOpacity={0.7}>
              <Text style={styles.snowBannerLink}>Details →</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}


      {/* The relay copy is over a day old and there's no banner to carry it. */}
      {alertsUpdated && !snowEmergency && sections.alerts.status !== 'failed' ? (
        <Text style={styles.alertsUpdated}>City alerts updated {alertsUpdated}</Text>
      ) : null}

      {schoolAlert && (
        <TouchableOpacity
          style={styles.schoolBanner}
          activeOpacity={0.85}
          onPress={() => schoolAlert.link && openLink(schoolAlert.link)}
        >
          <Ionicons name="school-outline" size={18} color="#fff" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.schoolBannerTitle}>School Alert</Text>
            <Text style={styles.schoolBannerBody} numberOfLines={2}>{schoolAlert.title}</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>
      )}

      {showHealthNotice && (!healthNoticeExpanded ? (
        // Default state, and also where "dismissed" lands — a single line
        // rather than disappearing outright, since this is safety
        // information someone might want to re-check later in the week.
        // Dismissed differs only in that the AsyncStorage flag persists,
        // so the banner never auto-expands again on a later launch.
        <TouchableOpacity
          onPress={() => setHealthNoticeExpanded(true)}
          activeOpacity={0.8}
          style={styles.healthBannerCollapsed}
        >
          <Ionicons name="medkit-outline" size={14} color="#e11d48" />
          <Text style={styles.healthBannerCollapsedText} numberOfLines={1}>
            Health Notice: {HEALTH_NOTICE.title}
          </Text>
          <Ionicons name="chevron-forward" size={12} color="rgba(225,29,72,0.5)" />
        </TouchableOpacity>
      ) : (
        <View style={styles.healthBanner}>
          <View style={styles.healthBannerHeader}>
            <Ionicons name="medkit-outline" size={16} color="#fff" />
            <View style={styles.healthBannerBadge}>
              <Text style={styles.healthBannerBadgeText}>{HEALTH_NOTICE.badge}</Text>
            </View>
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={() => setHealthNoticeExpanded(false)} activeOpacity={0.7} hitSlop={8}>
              <Ionicons name="chevron-up" size={18} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>
          </View>
          <Text style={styles.healthBannerTitle}>{HEALTH_NOTICE.title}</Text>
          <Text style={styles.healthBannerBody}>{HEALTH_NOTICE.body}</Text>
          <View style={styles.healthBannerCtaRow}>
            <TouchableOpacity
              style={styles.healthBannerCta}
              activeOpacity={0.8}
              onPress={() => openLink(HEALTH_NOTICE.phone)}
            >
              <Ionicons name="call-outline" size={13} color="#fff" />
              <Text style={styles.healthBannerCtaText}>{HEALTH_NOTICE.phoneLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.healthBannerCta, styles.healthBannerCtaOutline]}
              activeOpacity={0.8}
              onPress={() => openLink(HEALTH_NOTICE.link)}
            >
              <Text style={[styles.healthBannerCtaText, styles.healthBannerCtaOutlineText]}>{HEALTH_NOTICE.linkLabel}</Text>
              <Ionicons name="open-outline" size={12} color="#e11d48" />
            </TouchableOpacity>
          </View>
        </View>
      ))}



      <ScrollView
        style={styles.scroll}
        onLayout={e => { scrollBox.current.h = e.nativeEvent.layout.height; checkCarouselOnScreen(); }}
        onScroll={e => { scrollBox.current.y = e.nativeEvent.contentOffset.y; checkCarouselOnScreen(); }}
        scrollEventThrottle={100}
        contentContainerStyle={styles.scrollContent}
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

        <PresentedByRow onInquire={() => setSponsorFeedbackOpen(true)} />

        {/* @ts-ignore — glassWeb mixes web-only CSS props not recognized by RN StyleProp<ViewStyle> */}
        <View style={[styles.card, glassWeb, { minHeight: 160 }]}>
          {weather ? (
            <>
              {(weather.alerts ?? []).length > 0 && (() => {
                const alert = weather.alerts![0];
                const sevColor = alert.severity === 'extreme' || alert.severity === 'severe'
                  ? '#ef4444' : alert.severity === 'moderate' ? '#f97316' : '#eab308';
                return (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setAlertExpanded(v => !v)}
                    style={[styles.alertBanner, { borderColor: `${sevColor}40`, backgroundColor: `${sevColor}14` }]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                      <Text style={{ fontSize: 13 }}>⚠️</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.alertName, { color: sevColor }]} numberOfLines={1}>{alert.name}</Text>
                        {alertExpanded && alert.summary ? (
                          <Text style={styles.alertSummary}>{alert.summary}</Text>
                        ) : null}
                        {alertExpanded && alert.expires ? (
                          <Text style={[styles.alertSummary, { color: sevColor, opacity: 0.7 }]}>Until {alert.expires}</Text>
                        ) : null}
                      </View>
                      <Text style={{ color: sevColor, fontSize: 10, opacity: 0.7 }}>{alertExpanded ? '▲' : '▼'}</Text>
                    </View>
                    {(weather.alerts!.length > 1) && !alertExpanded && (
                      <Text style={[styles.alertSummary, { marginTop: 2 }]}>+{weather.alerts!.length - 1} more alert{weather.alerts!.length > 2 ? 's' : ''}</Text>
                    )}
                  </TouchableOpacity>
                );
              })()}

              <View style={styles.weatherTop}>
                <View>
                  <Text style={styles.weatherTemp}>{weather.temp}</Text>
                  <Text style={styles.weatherCondition}>{weather.condition}</Text>
                  <Text style={styles.weatherInline}>
                    H {weather.high} · L {weather.low}
                    {weather.precip !== '0%' ? ` · Rain ${weather.precip}` : ''}
                    {weather.nextHour
                      ? ` · ${weather.nextHour}`
                      : weather.precipAt && parseInt(weather.precip) >= 30
                        ? ` · ~${weather.precipAt}`
                        : ''}
                  </Text>
                </View>
                <Text style={styles.weatherIcon}>{weather.icon}</Text>
              </View>

              <WeatherSpecGrid weather={weather} narrow={narrow350} />

              {(weather.hourly ?? []).length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.hourlyScroll}
                  contentContainerStyle={{ gap: 4 }}
                >
                  {weather.hourly!.map((slot, i) => (
                    <View key={i} style={styles.hourlySlot}>
                      <Text style={styles.hourlyTime}>{slot.time}</Text>
                      <Text style={styles.hourlyIcon}>{slot.icon}</Text>
                      <Text style={styles.hourlyTemp}>{slot.temp}°</Text>
                      {slot.precip >= 20 && (
                        <Text style={styles.hourlyPrecip}>{slot.precip}%</Text>
                      )}
                    </View>
                  ))}
                </ScrollView>
              )}

              {weather.forecast && weather.forecast.length > 1 && (
                <View style={styles.forecastStrip}>
                  {weather.forecast.map((day, i) => {
                    const d = new Date(day.date + 'T12:00:00');
                    const label = i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' });
                    return (
                      <View key={day.date} style={styles.forecastDay}>
                        <Text style={styles.forecastLabel}>{label}</Text>
                        <Text style={styles.forecastIcon}>{i === 0 ? weather!.icon : day.icon}</Text>
                        <Text style={styles.forecastHigh}>{day.high}°</Text>
                        <Text style={styles.forecastLow}>{day.low}°</Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {(weather.sunrise || weather.sunset) && (
                <View style={styles.sunRow}>
                  {weather.sunrise && (
                    <Text style={styles.sunText}>☀️ {weather.sunrise}</Text>
                  )}
                  {weather.sunset && (
                    <Text style={styles.sunText}>🌙 {weather.sunset}</Text>
                  )}
                  <Text style={styles.sunAttrib}>Apple Weather™</Text>
                </View>
              )}
            </>
          ) : sections.weather.status === 'failed' ? (
            <SectionRetryRow label="Weather" onRetry={() => retrySection('weather')} />
          ) : (
            <View style={{ gap: 10 }}>
              <SkeletonPulse width={100} height={52} borderRadius={8} accRGB={theme.accRGB} />
              <SkeletonPulse width={160} height={14} borderRadius={4} accRGB={theme.accRGB} />
              <SkeletonPulse width="100%" height={60} borderRadius={8} accRGB={theme.accRGB} style={{ marginTop: 4 }} />
            </View>
          )}
        </View>

        {widgetBanner && (
          <View style={styles.widgetBanner}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.widgetBannerTitle}>Add widgets to your Home Screen</Text>
              <Text style={styles.widgetBannerBody}>Get parking and recycling info at a glance — no need to open the app. Long-press your Home Screen → tap + to browse widgets.</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                AsyncStorage.setItem('widget_promo_shown', '1');
                setWidgetBanner(false);
              }}
              style={styles.widgetBannerDismiss}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 16, lineHeight: 16 }}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.acc }]}>Today in Jamestown</Text>
        </View>

        <View style={styles.todayGrid}>
          <TouchableOpacity onPress={() => setRecyclingOpen(true)} activeOpacity={0.75}>
            <LinearGradient
              colors={[`rgba(${theme.accRGB},0.13)`, 'transparent']}
              start={{ x: 0, y: 0.5 }} end={{ x: 0.75, y: 0.5 }}
              style={styles.todayCard}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.todayCategoryLabel, { color: dark.category.recycling }]}>Recycling</Text>
                {recycling.calendarMissing ? (
                  <Text style={styles.todayCardTitle}>{new Date().getFullYear()} calendar not posted yet</Text>
                ) : (
                  <>
                    <Text style={styles.todayCardTitle}>
                      {recyclingName === '—' ? 'No pickup' : recyclingName}
                    </Text>
                    {recycling.thisWeek.exclusions ? (
                      <Text style={[styles.todayCardExclusion, { color: theme.warmWarn.text }]}>No {recycling.thisWeek.exclusions}</Text>
                    ) : null}
                  </>
                )}
              </View>
              {recycling.thisWeek.material !== '—' && (
                <Text style={[styles.todayCardMeta, { textAlign: 'right' }]}>
                  {recycling.thisWeek.dateRange || '—'}
                </Text>
              )}
              <Ionicons name="chevron-forward" size={13} color={dark.text.muted} />
            </LinearGradient>
            {holidayNotice && (
              <LinearGradient
                colors={['rgba(178,34,52,0.35)', 'rgba(30,30,60,0.6)', 'rgba(60,59,110,0.35)']}
                start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
                style={styles.holidayStrip}
              >
                <View style={styles.holidayStripBadge}>
                  <Text style={styles.holidayStripBadgeText}>{holidayNotice.badgeLabel}</Text>
                </View>
                <Text style={styles.holidayStripText} numberOfLines={3}>{holidayNotice.text}</Text>
              </LinearGradient>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setParkingOpen(true)} activeOpacity={0.75}>
            <LinearGradient
              colors={[`rgba(${theme.accRGB},0.13)`, 'transparent']}
              start={{ x: 0, y: 0.5 }} end={{ x: 0.75, y: 0.5 }}
              style={styles.todayCard}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.todayCategoryLabel, { color: dark.category.parking }]}>Parking</Text>
                <>
                  <Text style={styles.todayCardTitle}>
                    {parking.side === 'EVEN' ? 'Even Side' : parking.side === 'ODD' ? 'Odd Side' : '—'}
                  </Text>
                  <Text style={styles.todayCardSub}>
                    {parking.side === 'EVEN' ? 'Park even-numbered' : parking.side === 'ODD' ? 'Park odd-numbered' : 'Check sign'}
                  </Text>
                </>
              </View>
              <Text style={[styles.todayCardMeta, { textAlign: 'right' }]}>
                {parking.mode === 'daily' ? 'Daily' : 'All month'}
                {getParkingModeNote() ? `\n${getParkingModeNote()}` : ''}
              </Text>
              <Ionicons name="chevron-forward" size={13} color={dark.text.muted} />
            </LinearGradient>
          </TouchableOpacity>

          {dpwStreetItems.length > 0 && (
            <TouchableOpacity onPress={() => setCityServicesOpen(true)} activeOpacity={0.75}>
              <LinearGradient
                colors={[`rgba(${theme.accRGB},0.13)`, 'transparent']}
                start={{ x: 0, y: 0.5 }} end={{ x: 0.75, y: 0.5 }}
                style={styles.todayCard}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.todayCategoryLabel, { color: dark.category.streets }]}>Streets</Text>
                  <Text style={styles.todayCardTitle}>Road Work</Text>
                  <Text style={styles.todayCardSub}>
                    {dpwStreetItems.length} {dpwStreetItems.length === 1 ? 'street' : 'streets'} this week
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={13} color={dark.text.muted} />
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Appended after the fixed rows so a seasonal notice never
              pushes Recycling (and its holiday strip) or Parking down. */}
          {notices.slice(0, noticeLimit).map(n => (
            <NoticeCard key={n.id} notice={n} onPress={() => setOpenNotice(n)} />
          ))}
          {sections.notices.status === 'failed' && notices.length === 0 && (
            <View style={styles.todayCard}>
              <SectionRetryRow label="City notices" onRetry={() => retrySection('notices')} />
            </View>
          )}
          {notices.length > noticeLimit && (
            <Expander open={noticesExpanded}>
              {notices.slice(noticeLimit).map(n => (
                <NoticeCard key={n.id} notice={n} onPress={() => setOpenNotice(n)} />
              ))}
            </Expander>
          )}
        </View>


        <View style={styles.belowTodayRow}>
          {notices.length > noticeLimit ? (
            <TouchableOpacity
              onPress={() => setNoticesExpanded(v => !v)}
              activeOpacity={0.7}
              style={styles.moreServicesLink}
              accessibilityRole="button"
              aria-expanded={noticesExpanded}
            >
              <Text style={styles.moreServicesText}>
                {noticesExpanded ? 'Show less' : `Show ${notices.length - noticeLimit} more`}
              </Text>
              <Ionicons name={noticesExpanded ? 'chevron-up' : 'chevron-down'} size={12} color={dark.text.subtle} />
            </TouchableOpacity>
          ) : <View />}
          <TouchableOpacity
            onPress={() => setCityServicesOpen(true)}
            activeOpacity={0.7}
            style={styles.moreServicesLink}
          >
            <Text style={styles.moreServicesText}>More city services</Text>
            <Ionicons name="chevron-forward" size={12} color={dark.text.subtle} />
          </TouchableOpacity>
        </View>

        {/* Below the time-sensitive civic cards above (election/health
            notice live further up; city services via the link just above),
            above the general news/events feeds below — never pushes civic
            alerts down since it only renders once a story has released. */}
        {latestStory && (
          <TouchableOpacity
            onPress={() => openStory(latestStory.slug)}
            activeOpacity={0.85}
            style={styles.ojCard}
          >
            <View style={[styles.ojImageWrap, { aspectRatio: OLD_JAMESTOWN_HEADER_ASPECT }]}>
              <Image
                source={oldJamestownHeaderSource(latestStory.headerImage)}
                style={styles.ojImage}
                resizeMode="cover"
                accessibilityLabel={latestStory.headerImageAlt}
              />
              <LinearGradient
                colors={['transparent', 'rgba(26,16,8,0.9)']}
                style={StyleSheet.absoluteFillObject}
              />
            </View>
            <View style={styles.ojContent}>
              <Text style={styles.ojLabel}>{oldJamestownLabel(latestStory)}</Text>
              <Text style={styles.ojTitle} numberOfLines={2}>{latestStory.title}</Text>
              <Text style={styles.ojTeaser} numberOfLines={2}>{latestStory.teaser}</Text>
            </View>
          </TouchableOpacity>
        )}

        {newsMissing && (
          <View style={[styles.card, glassWeb]}>
            <SectionRetryRow label="News" onRetry={() => retrySection('news')} />
          </View>
        )}

        {(newsLoading || topStory) && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: theme.acc }]}>Top Story</Text>
              {onNavigateToTab && (
                <TouchableOpacity onPress={() => onNavigateToTab(2)} activeOpacity={0.7} style={styles.sectionLinkRow}>
                  <Text style={styles.sectionLink}>All news</Text>
                  <Ionicons name="chevron-forward" size={11} color={dark.text.subtle} />
                </TouchableOpacity>
              )}
            </View>

            {/* Hero image always renders immediately — text overlays once news loads */}
            {(() => {
              const sColor = topStory ? storyMeta(topStory.title, topStory.source ?? '').color : theme.acc;
              // Prefer showing existing data over the loading flag — a
              // background refresh (pull-to-refresh, periodic reload) sets
              // civic.loading back to true without clearing topStory, so
              // checking loading first would flash a skeleton over
              // perfectly good content. Only fall back to skeleton when
              // there's genuinely no story yet (first load).
              const showSkeleton = newsLoading && !topStory;
              return (
                <TouchableOpacity
                  activeOpacity={showSkeleton ? 1 : 0.85}
                  onPress={() => !showSkeleton && topStory?.link ? openLink(topStory.link) : null}
                  // @ts-ignore
                  style={[styles.heroCard, glassWeb]}
                >
                  <Image
                    source={HERO_PHOTO.source}
                    style={[StyleSheet.absoluteFill as any, {
                      transform: [{ scale: HERO_PHOTO.scale }, { translateY: HERO_PHOTO.translateY }],
                    }]}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(4,10,22,0.7)', 'rgba(4,10,22,0.97)'] as any}
                    start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  {topStory ? (
                    <>
                      <View style={[styles.heroAccentBar, { backgroundColor: sColor }]} />
                      <View style={styles.heroContent}>
                        <Text style={styles.heroBannerMeta} numberOfLines={1}>
                          {relativeTime(topStory.pubDate)}
                        </Text>
                        <Text style={styles.heroTitle} numberOfLines={3}>{topStory.title}</Text>
                        <Text style={styles.heroMeta}>{topStory.source ?? 'WRFA-LP'} · {relativeTime(topStory.pubDate)}</Text>
                      </View>
                    </>
                  ) : showSkeleton ? (
                    <View style={[styles.heroContent, { gap: 8 }]}>
                      <SkeletonPulse width="40%" height={11} borderRadius={3} accRGB={theme.accRGB} />
                      <SkeletonPulse width="95%" height={18} borderRadius={4} accRGB={theme.accRGB} />
                      <SkeletonPulse width="80%" height={18} borderRadius={4} accRGB={theme.accRGB} />
                      <SkeletonPulse width="45%" height={11} borderRadius={3} accRGB={theme.accRGB} />
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })()}
          </>
        )}

        {eventsMissing && (
          <View style={[styles.card, glassWeb]}>
            <SectionRetryRow label="Events" onRetry={() => retrySection('events')} />
          </View>
        )}

        {(eventsLoading || weekendEvent) && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: theme.acc }]}>{weekendEvent ? getNextEventLabel(weekendEvent) : 'Up Next'}</Text>
              {onNavigateToTab && (
                <TouchableOpacity onPress={() => onNavigateToTab(3)} activeOpacity={0.7} style={styles.sectionLinkRow}>
                  <Text style={styles.sectionLink}>All events</Text>
                  <Ionicons name="chevron-forward" size={11} color={dark.text.subtle} />
                </TouchableOpacity>
              )}
            </View>

            {weekendEvent ? (() => {
              const startD = new Date(weekendEvent.startDate);
              const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
              const evtColor = eventCategoryColor(weekendEvent.category);
              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => weekendEvent.link ? openLink(weekendEvent.link) : onNavigateToTab?.(3)}
                  // @ts-ignore — glassWeb mixes web-only CSS props not recognized by RN StyleProp<ViewStyle>
                  style={[styles.eventCard, glassWeb]}
                >
                  <View style={[styles.eventBar, { backgroundColor: evtColor }]} />
                  <View style={styles.eventDateBlock}>
                    <Text style={[styles.eventDayLabel, { color: evtColor }]}>{DAY_NAMES[startD.getDay()]}</Text>
                    <Text style={styles.eventDateNum}>{startD.getDate()}</Text>
                    <Text style={styles.eventTime}>
                      {startD.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </Text>
                  </View>
                  <View style={styles.eventBody}>
                    <Text style={styles.eventTitle}>{weekendEvent.title}</Text>
                    <Text style={styles.eventVenue}>{weekendEvent.location}</Text>
                    <Text style={[styles.eventCategory, { color: evtColor }]}>{weekendEvent.category}</Text>
                  </View>
                </TouchableOpacity>
              );
            })() : eventsLoading ? (
              // @ts-ignore — glassWeb mixes web-only CSS props not recognized by RN StyleProp<ViewStyle>
              <View style={[styles.card, glassWeb, { gap: 10 }]}>
                <SkeletonPulse width="70%" height={18} borderRadius={4} accRGB={theme.accRGB} />
                <SkeletonPulse width="45%" height={12} borderRadius={4} accRGB={theme.accRGB} />
              </View>
            ) : null}
          </>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.acc }]}>From Jamestown</Text>
        </View>

        {/* @ts-ignore — glassWeb mixes web-only CSS props not recognized by RN StyleProp<ViewStyle> */}
        <View style={[styles.cdirCard, {
          backgroundColor: radioPlaying ? `rgba(${theme.accRGB},0.1)` : dark.surface,
          borderColor: radioPlaying ? `rgba(${theme.accRGB},0.3)` : dark.border,
        }, glassWeb]}>
          <View style={styles.cdirRow}>
            <View style={styles.cdirArtCol}>
              <TouchableOpacity
                onPress={() => openLink('https://radio.chadakoindigital.com')}
                activeOpacity={0.8}
                accessibilityLabel="Open CDIR website"
              >
                <View style={[styles.mediaArt, { backgroundColor: `rgba(${theme.accRGB},0.1)`, borderColor: `rgba(${theme.accRGB},0.15)` }]}>
                  {nowPlaying?.artwork ? (
                    <Image source={{ uri: nowPlaying.artwork }} style={StyleSheet.absoluteFill as any} resizeMode="cover" />
                  ) : (
                    <Ionicons name="radio-outline" size={22} color={theme.acc} />
                  )}
                </View>
              </TouchableOpacity>
              <View style={styles.liveChip}>
                <PulsingDot color="#fb7185" />
                <Text style={styles.liveLabel}>LIVE</Text>
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.mediaLabelRow}>
                <Text style={[styles.mediaLabel, { color: theme.acc }]} numberOfLines={1} onPress={onCdirLabelTap} suppressHighlighting>{ownerMode ? 'RIDC' : 'CDIR'}</Text>
                <TouchableOpacity onPress={() => setCdirExpanded(v => !v)} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name={cdirExpanded ? 'chevron-up' : 'chevron-down'} size={14} color="rgba(255,255,255,0.35)" />
                </TouchableOpacity>
              </View>
              {nowPlaying?.title ? (
                <>
                  <Text style={styles.mediaTitle} numberOfLines={2}>{nowPlaying.title}</Text>
                  <Text style={styles.mediaSub} numberOfLines={1}>{nowPlaying.artist}</Text>
                </>
              ) : (
                <Text style={styles.mediaSub}>Local music & podcasts · 24/7</Text>
              )}
            </View>

            <TouchableOpacity
              onPress={toggleRadio}
              activeOpacity={0.7}
              style={[styles.playBtn, { backgroundColor: theme.acc, alignSelf: 'center' }]}
              accessibilityLabel={radioPlaying ? 'Stop radio' : 'Play CDIR radio'}
            >
              {radioLoading
                ? <Ionicons name="hourglass-outline" size={16} color="#060e18" />
                : radioPlaying
                ? <Ionicons name="pause" size={16} color="#060e18" />
                : <Ionicons name="play" size={16} color="#060e18" />
              }
            </TouchableOpacity>
          </View>

          {cdirExpanded && (
            <View style={styles.cdirExpandedPanel}>
              <View style={styles.cdirDivider} />
              <Text style={styles.cdirExpandedTitle}>Chadakoin Digital Internet Radio</Text>
              <Text style={styles.cdirExpandedDesc}>
                A living archive of Jamestown's local music scene — past and present. Original recordings, local bands, and community podcasts, streaming 24/7.
              </Text>
              <TouchableOpacity
                onPress={() => openLink('https://radio.chadakoindigital.com')}
                activeOpacity={0.7}
                style={styles.cdirExpandedLink}
              >
                <Text style={[styles.cdirExpandedLinkText, { color: theme.acc }]}>radio.chadakoindigital.com</Text>
                <Ionicons name="arrow-forward" size={11} color={theme.acc} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Gas Prices */}
        {gasPrice?.regional && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: theme.acc }]}>Gas Prices</Text>
            </View>
            {/* @ts-ignore */}
            <View style={[styles.card, glassWeb, { gap: 10 }]}>
              <Text style={[styles.gasPriceValue, { color: theme.acc }]}>{gasPrice.regional}<Text style={styles.gasPriceUnit}> /gal</Text></Text>
              <Text style={styles.gasPriceLabel}>Central Atlantic avg</Text>
              <View style={styles.gasPriceDivider} />
              <TouchableOpacity onPress={() => openLink('https://www.gasbuddy.com/home?search=Jamestown%2C+NY&fuel=1')} activeOpacity={0.7}>
                <Text style={[styles.gasPriceCta, { color: theme.acc }]}>Find cheapest stations in Jamestown →</Text>
              </TouchableOpacity>
              <Text style={styles.gasPriceMeta}>EIA weekly data</Text>
            </View>
          </>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.acc }]}>Did You Know?</Text>
        </View>

        {/* @ts-ignore — glassWeb mixes web-only CSS props not recognized by RN StyleProp<ViewStyle> */}
        <View style={[styles.card, glassWeb]}>
          <View style={styles.factRow}>
            <View style={[{ width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, { backgroundColor: 'rgba(251,191,36,0.1)', marginTop: 2 }]}>
              <Ionicons name="book-outline" size={14} color="#fbbf24" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.factText}>{todaysFact}</Text>
              <Text style={styles.factMeta}>Jamestown History</Text>
            </View>
          </View>
        </View>

        {partners.length > 0 && (
          <View
            style={{ marginTop: 24 }}
            onLayout={e => { carouselBox.current = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height }; checkCarouselOnScreen(); }}
          >
            <PartnersCarousel
              partners={partners}
              active={isActive && appActive && carouselOnScreen}
              onAdvertise={() => setRateCardOpen(true)}
            />
          </View>
        )}

        {updatedTime && (
          <Text style={styles.updatedLine}>Updated {updatedTime}</Text>
        )}

      </ScrollView>

      {settingsOpen && (
        <View style={styles.overlay}>
          <SettingsScreen onClose={() => setSettingsOpen(false)} onNavigateToTab={(i) => { setSettingsOpen(false); onNavigateToTab?.(i); }} />
        </View>
      )}

      {sponsorFeedbackOpen && (
        <View style={styles.overlay}>
          <FeedbackScreen
            onClose={() => setSponsorFeedbackOpen(false)}
            initialType="advertise"
            initialMessage={'I\'m interested in the Home "Presented by" sponsor slot. '}
          />
        </View>
      )}

      {rateCardOpen && (
        <View style={styles.overlay}>
          <RateCardScreen onClose={() => setRateCardOpen(false)} />
        </View>
      )}

      {openNotice && (
        <View style={styles.overlay}>
          <CityNoticeDetail notice={openNotice} onClose={() => setOpenNotice(null)} />
        </View>
      )}

      {cityServicesOpen && (
        <View style={styles.overlay}>
          <CityServicesScreen onClose={() => setCityServicesOpen(false)} />
        </View>
      )}

      {recyclingOpen && (
        <View style={styles.overlay}>
          <RecyclingScreen />
          <TouchableOpacity
            onPress={() => setRecyclingOpen(false)}
            activeOpacity={0.7}
            style={styles.overlayClose}
          >
            <Ionicons name="close" size={18} color="rgba(255,255,255,0.6)" />
          </TouchableOpacity>
        </View>
      )}

      {parkingOpen && (
        <View style={styles.overlay}>
          <ParkingScreen />
          <TouchableOpacity
            onPress={() => setParkingOpen(false)}
            activeOpacity={0.7}
            style={styles.overlayClose}
          >
            <Ionicons name="close" size={18} color="rgba(255,255,255,0.6)" />
          </TouchableOpacity>
        </View>
      )}


    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 16, paddingTop: 40, zIndex: 10 },
  headerNarrow: { paddingHorizontal: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  titleWrap: { alignSelf: 'flex-start', maxWidth: '100%' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  appCity: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: dark.category.city, letterSpacing: 1.8, textTransform: 'uppercase', marginTop: 4 },
  dateBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(34,211,238,0.1)', borderColor: 'rgba(34,211,238,0.3)' },
  dateBadgeNarrow: { paddingHorizontal: 8, gap: 4 },
  dateBadgeText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: dark.category.city, textTransform: 'uppercase' },
  settingsBtn: { padding: 8, borderRadius: 20, backgroundColor: 'rgba(15,23,42,0.6)', borderWidth: 1, borderColor: dark.border },

  snowBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(220,0,50,0.18)', borderTopWidth: 1, borderBottomWidth: 1,
    borderColor: 'rgba(255,50,80,0.35)', paddingHorizontal: 18, paddingVertical: 14,
  },
  snowBannerTitle: { fontFamily: 'Syne', fontSize: 13, fontWeight: '700', color: '#fff' },
  snowBannerBody: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', lineHeight: 15 },
  snowBannerLink: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: '#ff6680' },

  schoolBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(234,179,8,0.15)', borderTopWidth: 1, borderBottomWidth: 1,
    borderColor: 'rgba(234,179,8,0.3)', paddingHorizontal: 18, paddingVertical: 14,
  },
  schoolBannerTitle: { fontFamily: 'Syne', fontSize: 13, fontWeight: '700', color: '#fde047' },
  schoolBannerBody:  { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', lineHeight: 15 },

  healthBanner: {
    gap: 8, backgroundColor: 'rgba(225,29,72,0.14)', borderTopWidth: 1, borderBottomWidth: 1,
    borderColor: 'rgba(225,29,72,0.32)', paddingHorizontal: 18, paddingVertical: 14,
  },
  healthBannerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  healthBannerBadge: { backgroundColor: 'rgba(225,29,72,0.9)', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 },
  healthBannerBadgeText: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1, color: '#fff' },
  healthBannerTitle: { fontFamily: 'Syne', fontSize: 14, fontWeight: '700', color: '#fff' },
  healthBannerBody: { fontFamily: 'Outfit', fontSize: 12, color: 'rgba(255,255,255,0.7)', lineHeight: 17 },
  healthBannerCtaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  healthBannerCta: {
    flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#e11d48',
  },
  healthBannerCtaOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(225,29,72,0.5)' },
  healthBannerCtaText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: '#fff' },
  healthBannerCtaOutlineText: { color: '#e11d48' },
  healthBannerCollapsed: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(225,29,72,0.08)', borderTopWidth: 1, borderBottomWidth: 1,
    borderColor: 'rgba(225,29,72,0.2)', paddingHorizontal: 18, paddingVertical: 10,
  },
  healthBannerCollapsedText: { flex: 1, fontFamily: 'Outfit', fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.75)' },


  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingTop: 8, paddingBottom: 48 },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10, paddingHorizontal: 2 },
  sectionLabel: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: dark.category.city, letterSpacing: 1.8, textTransform: 'uppercase' },
  sectionLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sectionLink: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.subtle, fontWeight: '500' },

  card: { backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border, borderRadius: 16, padding: 18, overflow: 'hidden' },

  alertBanner: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 14, flexDirection: 'column', gap: 2 },
  alertName: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },
  alertSummary: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 3, lineHeight: 16 },

  weatherTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  weatherTemp: { fontFamily: 'Syne', fontSize: 56, fontWeight: '700', color: '#fff', lineHeight: 60, letterSpacing: -1 },
  weatherCondition: { fontFamily: 'Outfit', fontSize: 14, fontWeight: '600', color: '#34d399', marginTop: 6 },
  weatherInline: { fontFamily: 'Outfit', fontSize: 12, color: dark.text.subtle, marginTop: 3 },
  weatherIcon: { fontSize: 52, marginTop: 4 },

  specGrid: { marginTop: 14 },
  specRow: { flexDirection: 'row' },
  specRule: { height: StyleSheet.hairlineWidth, backgroundColor: SPEC_RULE },
  specDivider: { width: StyleSheet.hairlineWidth, backgroundColor: SPEC_RULE },
  specCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  specLabel: { fontFamily: 'DMSans_500Medium', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', color: dark.text.muted },
  specValueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', marginTop: 2 },
  specValue: { fontFamily: 'SpaceGrotesk_700Bold', color: dark.text.primary },
  specSuffix: { fontFamily: 'DMSans_500Medium', color: dark.text.muted },

  hourlyScroll: { marginTop: 14, marginHorizontal: -18 },
  hourlySlot: { alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingVertical: 8, minWidth: 52, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 10 },
  hourlyTime: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 0.4, color: dark.text.muted, textTransform: 'uppercase' },
  hourlyIcon: { fontSize: 18 },
  hourlyTemp: { fontFamily: 'Outfit', fontSize: 13, fontWeight: '700', color: '#fff' },
  hourlyPrecip: { fontFamily: 'Outfit', fontSize: 9, color: '#60a5fa', fontWeight: '600' },

  forecastStrip: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(30,41,59,0.6)', paddingTop: 14, marginTop: 14 },
  forecastDay: { flex: 1, alignItems: 'center', gap: 3 },
  forecastLabel: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase', color: dark.text.subtle },
  forecastIcon: { fontSize: 18 },
  forecastHigh: { fontFamily: 'Outfit', fontSize: 13, fontWeight: '700', color: '#34d399' },
  forecastLow: { fontFamily: 'Outfit', fontSize: 11, color: '#475569' },

  sunRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(30,41,59,0.6)' },
  sunText: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.subtle },
  sunAttrib: { fontFamily: 'Outfit', fontSize: 9, color: 'rgba(255,255,255,0.55)', marginLeft: 'auto' },

  widgetBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: 'rgba(0,212,255,0.08)', borderWidth: 1, borderColor: 'rgba(0,212,255,0.18)', borderRadius: 14, padding: 14, marginTop: 12 },
  widgetBannerTitle: { fontFamily: 'Outfit', fontSize: 13, fontWeight: '700', color: '#00d4ff' },
  widgetBannerBody: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.subtle, lineHeight: 16, marginTop: 2 },
  widgetBannerDismiss: { paddingTop: 2 },

  todayGrid: { flexDirection: 'column', marginHorizontal: -16 },
  todayCard: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  todayCategoryLabel: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 2 },
  todayCardTitle: { fontFamily: 'Editorial', fontSize: 16, color: dark.text.primary, lineHeight: 21 },
  todayCardSub: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, marginTop: 1 },
  // 10px jammed 1px under the title read as part of it; this is the one
  // line telling you what NOT to put out, so give it room and size.
  todayCardExclusion: { fontFamily: 'Outfit', fontSize: 12, lineHeight: 16, marginTop: 5 },
  todayCardMeta: { fontFamily: 'Outfit', fontSize: 10, color: '#475569', textAlign: 'right' },

  holidayStrip: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 20, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  holidayStripBadge: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, flexShrink: 0 },
  holidayStripBadgeText: { fontFamily: 'Outfit', fontSize: 8, fontWeight: '700', letterSpacing: 0.9, color: '#fff' },
  // flex:1 so the notice wraps inside the strip instead of pushing the badge
  holidayStripText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.8)', flex: 1, lineHeight: 16 },

  cityRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  updatingText: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted },
  alertsUpdated: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, paddingHorizontal: 16, marginBottom: 8 },
  retryRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  retryText: { flex: 1, fontFamily: 'Outfit', fontSize: 13, color: dark.text.primary },
  retryPill: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  retryPillText: { fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: dark.text.primary },
  belowTodayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  moreServicesLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingVertical: 4 },
  moreServicesText: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.subtle },

  // "From Jamestown's Archives" — warm sepia accent, card-only (rest of
  // Home stays dark).
  ojCard: {
    marginTop: 20, borderRadius: 14, overflow: 'hidden',
    backgroundColor: 'rgba(42,28,16,0.5)', borderWidth: 1, borderColor: 'rgba(196,154,97,0.3)',
  },
  // Fixed 1200:630 header image — resizeMode="cover" at this wide aspect
  // ratio fills the full-width wrap with no letterboxing, unlike the old
  // full-clipping hero (some clippings were tall/narrow, so "contain" left
  // dark bars down the sides).
  ojImageWrap: { width: '100%', overflow: 'hidden', backgroundColor: '#1a1008' },
  ojImage: { width: '100%', height: '100%' },
  ojContent: { padding: 14, gap: 4 },
  ojLabel: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 1.2, color: '#d4a574' },
  ojTitle: { fontFamily: 'Syne', fontSize: 15, fontWeight: '700', color: '#fff', lineHeight: 19 },
  ojTeaser: { fontFamily: 'Outfit', fontSize: 12, color: 'rgba(237,220,200,0.7)', lineHeight: 17 },

  heroCard: { height: 220, borderRadius: 16, overflow: 'hidden', position: 'relative', marginHorizontal: 0 },
  heroAccentBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, borderRadius: 2, zIndex: 2 },
  heroContent: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, gap: 4, zIndex: 2 },
  heroBannerMeta: { fontFamily: 'DMSans_500Medium', fontSize: 11, color: 'rgba(255,255,255,0.50)' },
  heroTitle: { fontFamily: 'Editorial', fontSize: 15, color: '#fff', lineHeight: 21 },
  heroMeta: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 2 },

  eventCard: { backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border, borderRadius: 16, overflow: 'hidden', flexDirection: 'row', alignItems: 'stretch' },
  eventBar: { width: 4 },
  eventDateBlock: { alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, minWidth: 64 },
  eventDayLabel: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  eventDateNum: { fontFamily: 'Syne', fontSize: 26, fontWeight: '700', color: '#fff', lineHeight: 28, marginTop: 2 },
  eventTime: { fontFamily: 'Outfit', fontSize: 10, color: dark.text.subtle, marginTop: 4 },
  eventBody: { flex: 1, paddingRight: 14, paddingVertical: 14, justifyContent: 'center' },
  eventTitle: { fontFamily: 'Editorial', fontSize: 16, color: dark.text.primary, lineHeight: 21 },
  eventVenue: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, marginTop: 4 },
  eventCategory: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginTop: 6 },

  cdirCard: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 16, padding: 12, marginBottom: 8, overflow: 'hidden',
  },
  cdirRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cdirArtCol: { alignItems: 'center', gap: 5 },
  cdirExpandedPanel: { marginTop: 10 },
  cdirDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginBottom: 10 },
  cdirExpandedTitle: { fontFamily: 'DMSans_700Bold', fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  cdirExpandedDesc: { fontFamily: 'DMSans_400Regular', fontSize: 12, color: 'rgba(255,255,255,0.55)', lineHeight: 18 },
  cdirExpandedLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  cdirExpandedLinkText: { fontFamily: 'DMSans_500Medium', fontSize: 11 },
  mediaArt: { width: 52, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, overflow: 'hidden' },
  mediaLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  mediaLabel: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  liveLabel: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '800', color: '#fb7185', letterSpacing: 1 },
  mediaTitle: { fontFamily: 'Editorial', fontSize: 14, color: dark.text.primary, lineHeight: 19 },
  mediaSub: { fontFamily: 'Outfit', fontSize: 10, color: dark.text.subtle, marginTop: 2 },
  playBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

  factRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  factText: { fontFamily: 'Outfit', fontSize: 13, color: dark.text.primary, lineHeight: 20 },
  factMeta: { fontFamily: 'Outfit', fontSize: 10, color: dark.text.subtle, marginTop: 8 },

  gasPriceDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.07)' },
  gasPriceValue:   { fontFamily: 'Syne', fontSize: 26, fontWeight: '700', color: '#fb923c' },
  gasPriceUnit:    { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.55)' },
  gasPriceLabel:   { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  gasPriceCta:     { fontFamily: 'Outfit', fontSize: 12, fontWeight: '700', color: '#fb923c' },
  gasPriceMeta:    { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.55)' },

  updatedLine: { fontFamily: 'Outfit', fontSize: 11, textAlign: 'center', color: '#475569', marginTop: 24 },

  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 500 },
  overlayClose: { position: 'absolute', top: 52, right: 20, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: 6 },
});
