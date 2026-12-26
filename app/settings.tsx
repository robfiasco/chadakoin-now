import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch,
  Platform, BackHandler, PixelRatio, LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { onboardingResetRef } from '../lib/onboardingReset';
import { ThemedBackground } from '../components/ThemedBackground';
import { useTheme } from '../lib/ThemeContext';
import { useCivic } from '../lib/CivicDataContext';
import { useHideTabBar } from '../lib/AppChrome';
import { APP_VERSION } from '../lib/version';
import PrivacyPolicyScreen from './privacy';
import TermsOfUseScreen from './terms';
import FeedbackScreen from './feedback';
import { THEMES, ThemeId, DEFAULT_THEME_ID } from '../lib/themes';
import { dark } from '../lib/colors';
import { BusinessScreen } from '../components/settings/BusinessScreen';
import { shareApp } from '../lib/shareApp';
import { ThemeStoriesScreen } from '../components/settings/ThemeStoriesScreen';
import { MadeInJamestownScreen } from '../components/settings/MadeInJamestownScreen';
import { CreditsScreen } from '../components/settings/CreditsScreen';
import DollarTrailScreen from './dollar-trail';
import RateCardScreen from './rate-card';
import {
  getReminderPrefs, setReminderPref, requestNotificationPermission,
  syncRecyclingReminders, syncParkingReminders,
  RECYCLING_PREF_KEY, PARKING_PREF_KEY,
} from '../lib/reminders';

type IoniconName = keyof typeof Ionicons.glyphMap;
type Page = 'main' | 'stories' | 'made' | 'credits' | 'business' | 'privacy' | 'terms' | 'feedback' | 'dollar' | 'rate';

const VISIT_TAB = 4;
// Inquiry types that belong to the business page, so closing the form goes back there.
const BUSINESS_TYPES = new Set(['advertise', 'business', 'event', 'story', 'team', 'listing_update', 'business_other']);
const GRID_GAP = 8;

function Row({ icon, label, sub, onPress, external }: {
  icon: IoniconName; label: string; sub?: string; onPress: () => void; external?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity activeOpacity={0.7} style={styles.row} onPress={onPress} accessibilityRole="button" accessibilityHint={sub}>
      <Ionicons name={icon} size={18} color={theme.acc} />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Ionicons name={external ? 'open-outline' : 'chevron-forward'} size={16} color={dark.text.muted} />
    </TouchableOpacity>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View>
      <Text style={styles.sectionLabel} accessibilityRole="header">{title}</Text>
      <View style={styles.card}>
        {items.map((child, i) => (
          <View key={i}>
            {i > 0 && <View style={styles.rowDivider} />}
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

export default function SettingsScreen({ onClose, onNavigateToTab }: {
  onClose?: () => void;
  onNavigateToTab?: (index: number) => void;
}) {
  const { theme, themeId, setThemeId } = useTheme();
  const { recycling } = useCivic();
  const [page, setPage] = useState<Page>('main');
  const [feedback, setFeedback] = useState({ type: 'general', message: '' });
  const [shareNote, setShareNote] = useState('');
  const [gridWidth, setGridWidth] = useState(0);

  useHideTabBar(true);

  // Android back: a subpage goes back to Settings, Settings closes.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page !== 'main') { setPage('main'); return true; }
      if (onClose) { onClose(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [page, onClose]);

  const [recyclingReminders, setRecyclingReminders] = useState(false);
  const [parkingReminders, setParkingReminders] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    getReminderPrefs().then(({ recycling, parking }) => {
      setRecyclingReminders(recycling);
      setParkingReminders(parking);
    });
  }, []);

  async function onToggleRecycling(next: boolean) {
    if (next) {
      const granted = await requestNotificationPermission();
      if (!granted) { setPermissionDenied(true); return; }
    }
    setPermissionDenied(false);
    setRecyclingReminders(next);
    await setReminderPref(RECYCLING_PREF_KEY, next);
    await syncRecyclingReminders(recycling);
  }

  async function onToggleParking(next: boolean) {
    if (next) {
      const granted = await requestNotificationPermission();
      if (!granted) { setPermissionDenied(true); return; }
    }
    setPermissionDenied(false);
    setParkingReminders(next);
    await setReminderPref(PARKING_PREF_KEY, next);
    await syncParkingReminders();
  }

  async function share() {
    const result = await shareApp();
    const note = result === 'copied' ? 'Link copied' : result === 'failed' ? "Couldn't share. Try again." : '';
    setShareNote(note);
    if (note) setTimeout(() => setShareNote(''), 3000);
  }

  function openFeedback(type: string, message = '') {
    setFeedback({ type, message });
    setPage('feedback');
  }

  // Three columns when there's room; two on narrow screens or large text.
  const columns = gridWidth >= 300 && PixelRatio.getFontScale() <= 1.3 ? 3 : 2;
  // Rounded down with 1px spare: onLayout rounds the row width, and an exact fit can wrap a tile.
  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - GRID_GAP * (columns - 1)) / columns) - 1 : undefined;
  const onGridLayout = (e: LayoutChangeEvent) => setGridWidth(e.nativeEvent.layout.width);

  const back = () => setPage('main');

  // Subpages sit on top of Settings rather than replacing it, so going back
  // keeps the Settings scroll position.
  const subpage: React.ReactNode =
    page === 'stories'  ? <ThemeStoriesScreen onBack={back} /> :
    page === 'made'     ? <MadeInJamestownScreen onBack={back} /> :
    page === 'credits'  ? <CreditsScreen onBack={back} /> :
    page === 'privacy'  ? <PrivacyPolicyScreen onBack={back} /> :
    page === 'terms'    ? <TermsOfUseScreen onBack={back} /> :
    page === 'rate'     ? <RateCardScreen onClose={() => setPage('business')} /> :
    page === 'feedback' ? (
      <FeedbackScreen
        key={`${feedback.type}|${feedback.message}`}
        onClose={() => setPage(BUSINESS_TYPES.has(feedback.type) ? 'business' : 'main')}
        initialType={feedback.type}
        initialMessage={feedback.message}
      />
    ) :
    page === 'dollar'   ? (
      <DollarTrailScreen
        onClose={back}
        onExploreVisit={onNavigateToTab ? () => onNavigateToTab(VISIT_TAB) : undefined}
      />
    ) :
    page === 'business' ? (
      <BusinessScreen onBack={back} onInquire={openFeedback} onRateCard={() => setPage('rate')} />
    ) : null;

  return (
    <ThemedBackground>
      {/* Hidden from screen readers while a subpage covers it */}
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={!!subpage}
        importantForAccessibility={subpage ? 'no-hide-descendants' : 'auto'}
        // @ts-ignore — react-native-web passes aria-hidden through to the DOM
        aria-hidden={!!subpage}
      >
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Settings</Text>
        {onClose && (
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close Settings"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={18} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        )}
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* ── Appearance ─────────────────────────────────── */}
          <View>
            <Text style={styles.sectionLabel} accessibilityRole="header">Appearance</Text>
            <View style={[styles.card, styles.themeCard]}>
              <Text style={styles.subLabel}>Color theme</Text>
              <View style={styles.themeGrid} onLayout={onGridLayout} accessibilityRole="radiogroup">
                {THEMES.map(t => {
                  const isActive = t.id === themeId;
                  const isDefault = t.id === DEFAULT_THEME_ID;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      onPress={() => setThemeId(t.id as ThemeId)}
                      activeOpacity={0.75}
                      accessibilityLabel={`${t.label} theme${isDefault ? ', default' : ''}`}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isActive, selected: isActive }}
                      style={[styles.themeTile, tileWidth ? { width: tileWidth } : null, {
                        backgroundColor: isActive ? `rgba(${t.accRGB},0.14)` : 'rgba(255,255,255,0.04)',
                        // Same 2px border on every tile so selecting one doesn't shift the grid
                        borderColor: isActive ? t.acc : 'rgba(255,255,255,0.1)',
                        borderWidth: 2,
                      }]}
                    >
                      <View style={styles.themeTopRow}>
                        <View style={styles.themeDotsRow}>
                          {[t.acc, t.acc2, t.acc3].map((c, i) => (
                            <View key={i} style={[styles.themeDot, { backgroundColor: c }]} />
                          ))}
                        </View>
                        {isActive && <Ionicons name="checkmark-circle" size={16} color={t.acc} />}
                      </View>
                      <Text style={[styles.themeTileLabel, { color: isActive ? t.acc : dark.text.primary }]} numberOfLines={2}>
                        {t.label}
                      </Text>
                      {isDefault && <Text style={styles.themeDefault}>Default</Text>}
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity onPress={() => setPage('stories')} activeOpacity={0.7} style={styles.storiesLink} accessibilityRole="button">
                <Ionicons name="book-outline" size={15} color={theme.acc} />
                <Text style={[styles.storiesText, { color: theme.acc }]}>The stories behind our themes</Text>
                <Ionicons name="chevron-forward" size={14} color={theme.acc} />
              </TouchableOpacity>
            </View>
          </View>

          {/* ── App & Support ──────────────────────────────── */}
          <Group title="App & Support">
            <Row icon="share-outline" label="Share this app" sub={shareNote || undefined} onPress={share} />
            <Row icon="chatbubble-outline" label="Send feedback" onPress={() => openFeedback('general')} />
            <Row icon="play-circle-outline" label="App walkthrough" onPress={() => onboardingResetRef.reset()} />
            {Platform.OS !== 'web' && (
              <View style={styles.notifRow}>
                <Ionicons name="refresh-circle-outline" size={18} color={theme.acc} />
                <View style={styles.rowText}>
                  <Text style={styles.rowLabel}>Recycling reminders</Text>
                  <Text style={styles.rowSub}>A heads-up each collection week</Text>
                </View>
                <Switch
                  value={recyclingReminders} onValueChange={onToggleRecycling}
                  accessibilityLabel="Recycling reminders"
                  trackColor={{ false: 'rgba(255,255,255,0.15)', true: `${theme.acc}70` }}
                  thumbColor={recyclingReminders ? theme.acc : 'rgba(255,255,255,0.6)'}
                />
              </View>
            )}
            {Platform.OS !== 'web' && (
              <View>
                <View style={styles.notifRow}>
                  <Ionicons name="car-outline" size={18} color={theme.acc} />
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>Winter parking reminders</Text>
                    <Text style={styles.rowSub}>Daily, Nov–Mar — move your car by 10 AM</Text>
                  </View>
                  <Switch
                    value={parkingReminders} onValueChange={onToggleParking}
                    accessibilityLabel="Winter parking reminders"
                    trackColor={{ false: 'rgba(255,255,255,0.15)', true: `${theme.acc}70` }}
                    thumbColor={parkingReminders ? theme.acc : 'rgba(255,255,255,0.6)'}
                  />
                </View>
                {permissionDenied && (
                  <Text style={styles.notifDenied}>
                    Notifications are off for Chadakoin Now — enable them in your device Settings to turn this on.
                  </Text>
                )}
              </View>
            )}
          </Group>

          {/* ── Our Community ──────────────────────────────── */}
          <Group title="Our Community">
            <Row icon="footsteps-outline" label="The Dollar Trail" sub="Why shopping locally matters" onPress={() => setPage('dollar')} />
            <Row icon="storefront-outline" label="For local businesses" sub="Advertising, listings & sponsorships" onPress={() => setPage('business')} />
          </Group>

          {/* ── About ──────────────────────────────────────── */}
          <Group title="About">
            <Row icon="heart-outline" label="Made in Jamestown" onPress={() => setPage('made')} />
            <Row icon="layers-outline" label="Data sources & credits" onPress={() => setPage('credits')} />
            <Row icon="shield-outline" label="Privacy policy" onPress={() => setPage('privacy')} />
            <Row icon="document-text-outline" label="Terms of use" onPress={() => setPage('terms')} />
          </Group>

          <View style={styles.footerBlock}>
            <Text style={styles.footer}>Chadakoin Now · v{APP_VERSION}</Text>
            <Text style={styles.footer}>Built by Chadakoin Digital in Jamestown, NY</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
      </View>

      {subpage && <View style={styles.subpage}>{subpage}</View>}
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  header:  { paddingHorizontal: 20, paddingBottom: 8, paddingTop: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeBtn: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 22, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title:   { fontFamily: 'DMSans_700Bold', fontSize: 28, color: '#fff', letterSpacing: -0.5, lineHeight: 36 },
  content: { padding: 16, paddingTop: 4, paddingBottom: 32, gap: 18 },

  sectionLabel: {
    fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', color: dark.text.muted,
    letterSpacing: 1.4, textTransform: 'uppercase',
    marginBottom: 6, marginLeft: 4,
  },
  subLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: dark.text.primary, marginBottom: 10 },

  card: { borderRadius: 14, overflow: 'hidden', backgroundColor: dark.surface },
  rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.12)', marginLeft: 46 },

  row:      { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 52, paddingVertical: 10 },
  rowText:  { flex: 1, gap: 2 },
  rowLabel: { fontFamily: 'Outfit', fontSize: 15, color: dark.text.primary },
  rowSub:   { fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted, lineHeight: 16 },

  themeCard: { padding: 12 },
  themeGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  themeTile:      { width: '48%', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, gap: 6, minHeight: 64 },
  themeTopRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  themeDotsRow:   { flexDirection: 'row', gap: 4 },
  themeDot:       { width: 10, height: 10, borderRadius: 5 },
  themeTileLabel: { fontFamily: 'Syne', fontSize: 13, fontWeight: '700' },
  themeDefault:   { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, marginTop: -3 },
  storiesLink:    { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 6, paddingHorizontal: 4 },
  storiesText:    { fontFamily: 'DMSans_600SemiBold', fontSize: 14, flex: 1 },

  notifRow:   { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 56, paddingVertical: 10 },
  notifDenied: { fontFamily: 'Outfit', fontSize: 12, color: '#fb923c', paddingHorizontal: 16, paddingBottom: 14, lineHeight: 16 },

  footerBlock: { alignItems: 'center', gap: 2, marginTop: 4 },
  subpage: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  footer:  { fontFamily: 'Outfit', fontSize: 12, textAlign: 'center', color: dark.text.muted },
});
