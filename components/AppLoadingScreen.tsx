import { useEffect, useRef, useState } from 'react';
import {
  View, Text, Image, Animated, Easing, StyleSheet, Platform,
  ImageSourcePropType, LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/ThemeContext';
import { ThemeId } from '../lib/themes';
import { WARN_COLOR } from '../lib/colors';
import { useReducedMotion } from '../lib/useReducedMotion';
import { LinearGradient } from 'expo-linear-gradient';
import { SPLASH_WORDMARK as WM, wordmarkMetrics } from '../lib/splashLayout';
import { SECTION_KEYS, SectionKey, SectionState } from '../hooks/useCivicData';

// Pre-rendered per theme (grayscale West Third Street, shadows blended into
// the theme's bg, faint accent wash, top darkening and bottom fade baked
// in), so nothing is tinted or filtered here. Static table: Metro can't
// bundle a dynamic require.
const SPLASH_PHOTOS: Record<ThemeId, ImageSourcePropType> = {
  green:     require('../assets/splash/splash-west-third-green.jpg'),
  solar:     require('../assets/splash/splash-west-third-solar.jpg'),
  dahlstrom: require('../assets/splash/splash-west-third-dahlstrom.jpg'),
  violet:    require('../assets/splash/splash-west-third-violet.jpg'),
  crescent:  require('../assets/splash/splash-west-third-crescent.jpg'),
  aldos:     require('../assets/splash/splash-west-third-aldos.jpg'),
  swede:     require('../assets/splash/splash-west-third-swede.jpg'),
  lake:      require('../assets/splash/splash-west-third-lake.jpg'),
  niteline:  require('../assets/splash/splash-west-third-niteline.jpg'),
};

// The production web build also copies these to /splash/ (vercel.json), the
// URL the pre-JS splash in +html.tsx already loaded, so the photo is one
// download and appears in the same frame.
function photoFor(id: ThemeId): ImageSourcePropType {
  if (Platform.OS === 'web' && !__DEV__) return { uri: `/splash/splash-west-third-${id}.jpg` };
  return SPLASH_PHOTOS[id];
}

export const PHOTO_CREDIT = {
  short: 'Photo: Andre Carrotflower · CC BY-SA 4.0 · edited',
  title: 'Jamestown Downtown Historic District – West Third Street',
  author: 'Andre Carrotflower',
  photoUrl: 'https://commons.wikimedia.org/wiki/File:Jamestown_Downtown_Historic_District,_Jamestown,_New_York_-_20190916_-_04_-_West_Third_Street.jpg',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
};

const PHOTO_ASPECT = 1500 / 1170;
const MUTED_CHECK = 'rgba(255,255,255,0.6)';
// Hard cap: anything still loading by then keeps loading in the background
// and fills in on Home.
const MAX_SPLASH_MS = 10_000;

// "Saved 2h ago" for a section served from a saved copy.
function savedLabel(at: number | null | undefined): string {
  if (!at) return 'Saved copy';
  const min = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (min < 1) return 'Saved just now';
  if (min < 60) return `Saved ${min}m ago`;
  const h = Math.round(min / 60);
  return h < 48 ? `Saved ${h}h ago` : `Saved ${Math.round(h / 24)}d ago`;
}

const ROWS: { key: SectionKey; label: string }[] = [
  { key: 'weather', label: 'Weather' },
  { key: 'alerts',  label: 'City alerts' },
  { key: 'news',    label: 'News' },
  { key: 'events',  label: 'Events' },
  { key: 'notices', label: 'City notices' },
];

function Spinner({ size, color }: { size: number; color: string }) {
  const spin = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(Animated.timing(spin, {
      toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    }));
    loop.start();
    return () => loop.stop();
  }, [reduceMotion]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{
      width: size, height: size, borderRadius: size / 2, borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.17)', borderTopColor: color,
      transform: [{ rotate }],
    }} />
  );
}

export function AppLoadingScreen({
  sections, onFinished, onPhotoReady,
}: {
  sections: Record<SectionKey, SectionState>;
  onFinished: () => void;
  onPhotoReady?: () => void;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  // The web build sits in a phone frame on desktop, so measure the frame
  // rather than trusting the window size.
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const finished = useRef(false);

  const doneCount = SECTION_KEYS.filter(k => sections[k].status === 'done').length;
  // Settled = done (live or saved) or failed. Nothing waits on a failed row;
  // Home has a Retry for each one.
  const allSettled = SECTION_KEYS.every(k => sections[k].status !== 'loading');

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onFinished();
  };

  useEffect(() => { if (allSettled) finish(); }, [allSettled]);
  useEffect(() => {
    const t = setTimeout(finish, MAX_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(prev => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  };

  const container = [styles.container, { backgroundColor: theme.bg }];
  if (!box) return <View style={container} onLayout={onLayout} />;

  // Laid out on a 390×844 reference and scaled with the width.
  const wm = wordmarkMetrics(box.w);
  const { s } = wm;
  const photoH = box.w * PHOTO_ASPECT;
  const rowH = Math.max(46, 51 * s);
  const cardH = ROWS.length * rowH + 2;
  const contentH = 22 * s + 14 * s + 3 + 15 * s + cardH;
  const bottomH = insets.bottom + 18 + 14 * s;
  // The block starts just inside the photo's baked-in bottom fade. On short
  // screens it moves up and the photo moves with it, so the fade still
  // meets the block instead of ending in a hard edge.
  const idealTop = photoH - 26 * s;
  const contentTop = Math.min(idealTop, box.h - bottomH - contentH - 12);
  const photoTop = Math.min(0, contentTop - idealTop);
  const wordmarkTop = Math.max(insets.top + 8, WM.top * s);

  return (
    <View style={container} onLayout={onLayout} accessibilityViewIsModal>
      <Image
        source={photoFor(theme.id)}
        style={{ position: 'absolute', top: photoTop, left: 0, width: box.w, height: photoH }}
        resizeMode="cover"
        accessible={false}
        onLoad={onPhotoReady}
        onError={onPhotoReady}
      />

      {/* Soft dark wash behind the wordmark, for separation from the sky. */}
      <LinearGradient
        colors={[`rgba(0,0,0,${WM.washOpacity})`, 'rgba(0,0,0,0)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: wordmarkTop + wm.blockHeight + WM.washExtra * s }}
        pointerEvents="none"
      />

      <View
        style={{ position: 'absolute', top: wordmarkTop, left: wm.left, width: wm.contentWidth }}
        accessibilityRole="header"
        accessibilityLabel="Chadakoin Now, Jamestown, NY"
      >
        <Text
          style={[styles.title, { fontSize: wm.titleSize, lineHeight: wm.titleLine, letterSpacing: wm.titleTracking }]}
          numberOfLines={1}
          // Sized to span the width exactly; if iOS measures it a hair
          // wider, shrink slightly rather than truncate with "…".
          adjustsFontSizeToFit
          minimumFontScale={0.92}
        >
          CHADAKOIN
        </Text>
        <View style={[styles.badgeRow, { marginTop: wm.rowGap, height: wm.rowHeight }]}>
          <Text style={[styles.city, { fontSize: WM.cityFont * s, letterSpacing: WM.cityTracking * s }]} numberOfLines={1}>
            JAMESTOWN, NY
          </Text>
          <View style={[styles.rule, { marginHorizontal: WM.ruleGap * s }]} />
          <View style={[styles.badge, { width: WM.badgeWidth * s, height: wm.rowHeight, borderRadius: WM.badgeRadius, backgroundColor: theme.acc }]}>
            <Text style={[styles.badgeText, { fontSize: WM.badgeFont * s, letterSpacing: WM.badgeTracking * s, color: theme.bg }]}>NOW</Text>
          </View>
        </View>
      </View>

      <View style={{ position: 'absolute', top: contentTop, left: 28 * s, right: 28 * s }}>
        <View style={[styles.headRow, { height: 22 * s }]}>
          <Text style={[styles.headText, { fontSize: 15 * s }]}>Loading today’s Jamestown</Text>
          <Text style={[styles.headCount, { fontSize: 15 * s }]}>{doneCount} of {SECTION_KEYS.length}</Text>
        </View>

        <View
          style={[styles.bar, { marginTop: 14 * s, gap: 5 * s }]}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: SECTION_KEYS.length, now: doneCount }}
        >
          {SECTION_KEYS.map((k, i) => (
            <View key={k} style={[styles.segment, { backgroundColor: i < doneCount ? theme.acc : 'rgba(255,255,255,0.17)' }]} />
          ))}
        </View>

        <View style={[styles.card, {
          marginTop: 15 * s, borderRadius: 16 * s,
          backgroundColor: `rgba(${theme.accRGB},0.055)`, borderColor: `rgba(${theme.accRGB},0.25)`,
        }]}>
          {ROWS.map((row, i) => {
            const sec = sections[row.key];
            const iconSize = 20 * s;
            const valueText = sec.status === 'loading' ? 'Loading'
              : sec.status === 'failed' ? 'Unavailable'
              : sec.saved ? savedLabel(sec.savedAt)
              : sec.summary ?? 'Loaded';
            // A saved copy is done but not live: same check, muted.
            const checkColor = sec.saved ? MUTED_CHECK : theme.acc;
            return (
              <View key={row.key}>
                {i > 0 && <View style={[styles.divider, { marginHorizontal: 18 * s }]} />}
                <View
                  style={[styles.row, { height: rowH, paddingHorizontal: 18 * s, gap: 14 * s }]}
                  accessible
                  accessibilityLabel={`${row.label}, ${valueText}`}
                >
                  <View style={{ width: iconSize, alignItems: 'center' }}>
                    {sec.status === 'loading' ? <Spinner size={iconSize - 1} color={theme.acc} />
                      : sec.status === 'done' ? <Ionicons name="checkmark-circle" size={iconSize + 2} color={checkColor} />
                      : <Ionicons name="alert-circle-outline" size={iconSize + 2} color={WARN_COLOR} />}
                  </View>
                  <Text style={[styles.rowLabel, { fontSize: 16 * s }]} numberOfLines={1}>{row.label}</Text>
                  <Text
                    style={[styles.rowValue, { fontSize: 14.5 * s }, row.key === 'weather' && sec.status === 'done' && { color: theme.acc }]}
                    numberOfLines={1}
                  >
                    {valueText}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

      </View>

      <Text
        style={[styles.credit, { bottom: insets.bottom + 18, fontSize: 10.5 * s }]}
        {...(Platform.OS === 'web'
          ? { href: PHOTO_CREDIT.photoUrl, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' }, accessibilityRole: 'link' }
          : {}) as object}
      >
        {PHOTO_CREDIT.short}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, zIndex: 999, overflow: 'hidden' },
  title: { fontFamily: 'SpaceGrotesk_700Bold', color: '#fff' },
  badgeRow: { flexDirection: 'row', alignItems: 'center' },
  city: { fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.75)' },
  rule: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.35)' },
  badge: {
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  badgeText: { fontFamily: 'SpaceGrotesk_700Bold' },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headText: { fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.95)' },
  headCount: { fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.75)' },
  bar: { flexDirection: 'row' },
  segment: { flex: 1, height: 3, borderRadius: 1.5 },
  card: { borderWidth: 1, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowLabel: { flex: 1, fontFamily: 'DMSans_500Medium', color: '#fff' },
  rowValue: { fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.75)', flexShrink: 1 },
  credit: {
    position: 'absolute', left: 16, right: 16, textAlign: 'center',
    fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.45)',
  },
});
