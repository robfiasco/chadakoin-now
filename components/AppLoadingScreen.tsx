import { useEffect, useRef, useState } from 'react';
import {
  View, Text, Image, Animated, Easing, StyleSheet, Platform, TouchableOpacity,
  ImageSourcePropType, LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/ThemeContext';
import { ThemeId } from '../lib/themes';
import { WARN_COLOR } from '../lib/colors';
import { useReducedMotion } from '../lib/useReducedMotion';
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
const AFTER_CONTINUE_MS = 8_000;   // offer "Continue to Home"
const AUTO_CONTINUE_MS = 12_000;   // go on without the slow rows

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
  sections, retrySection, onFinished, onPhotoReady,
}: {
  sections: Record<SectionKey, SectionState>;
  retrySection: (key: SectionKey) => void;
  onFinished: () => void;
  onPhotoReady?: () => void;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  // The web build sits in a phone frame on desktop, so measure the frame
  // rather than trusting the window size.
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [elapsed, setElapsed] = useState<'early' | 'offer' | 'auto'>('early');
  const finished = useRef(false);
  const glow = useRef(new Animated.Value(0)).current;

  const doneCount = SECTION_KEYS.filter(k => sections[k].status === 'done').length;
  const allDone = doneCount === SECTION_KEYS.length;
  const essentialsDone = sections.weather.status === 'done' && sections.alerts.status === 'done';

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onFinished();
  };

  useEffect(() => {
    const offer = setTimeout(() => setElapsed('offer'), AFTER_CONTINUE_MS);
    const auto = setTimeout(() => setElapsed('auto'), AUTO_CONTINUE_MS);
    return () => { clearTimeout(offer); clearTimeout(auto); };
  }, []);

  // All five in: straight to Home, no hold. After ~12 s, weather and alerts
  // are enough; Home shows its own retry for the rest.
  useEffect(() => {
    if (allDone || (elapsed === 'auto' && essentialsDone)) finish();
  }, [allDone, essentialsDone, elapsed]);

  // "NOW" breathes like the old splash's neon (JS thread: textShadowRadius
  // isn't native-driver animatable).
  useEffect(() => {
    if (reduceMotion) { glow.setValue(0.5); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 1400, useNativeDriver: false }),
      Animated.timing(glow, { toValue: 0, duration: 1400, useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduceMotion]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(prev => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  };

  const container = [styles.container, { backgroundColor: theme.bg }];
  if (!box) return <View style={container} onLayout={onLayout} />;

  // Laid out on a 390×844 reference and scaled with the width.
  const s = Math.min(box.w / 390, 1.2);
  const showContinue = elapsed !== 'early' && !allDone;
  const photoH = box.w * PHOTO_ASPECT;
  const rowH = Math.max(46, 51 * s);
  const cardH = ROWS.length * rowH + 2;
  const contentH = 22 * s + 14 * s + 3 + 15 * s + cardH;
  const bottomH = insets.bottom + 18 + 14 * s + (showContinue ? 48 : 0);
  // The block starts just inside the photo's baked-in bottom fade. On short
  // screens it moves up and the photo moves with it, so the fade still
  // meets the block instead of ending in a hard edge.
  const idealTop = photoH - 26 * s;
  const contentTop = Math.min(idealTop, box.h - bottomH - contentH - 12);
  const photoTop = Math.min(0, contentTop - idealTop);
  const wordmarkTop = Math.max(insets.top + 8, 50 * s);
  const titleSize = 37 * s;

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

      <View style={[styles.wordmark, { top: wordmarkTop }]} accessibilityRole="header" accessibilityLabel="Chadakoin Now">
        <Text style={[styles.title, { fontSize: titleSize, lineHeight: 46 * s, letterSpacing: 4.5 * s }]}>CHADAKOIN</Text>
        <Animated.Text
          style={[styles.title, {
            fontSize: titleSize, lineHeight: 46 * s, letterSpacing: 4.5 * s,
            color: theme.acc, textShadowColor: theme.acc, textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: glow.interpolate({ inputRange: [0, 1], outputRange: [4, 18] }),
          }]}
        >
          NOW
        </Animated.Text>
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
              : sec.summary ?? 'Loaded';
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
                      : sec.status === 'done' ? <Ionicons name="checkmark-circle" size={iconSize + 2} color={theme.acc} />
                      : <Ionicons name="alert-circle-outline" size={iconSize + 2} color={WARN_COLOR} />}
                  </View>
                  <Text style={[styles.rowLabel, { fontSize: 16 * s }]} numberOfLines={1}>{row.label}</Text>
                  <Text
                    style={[styles.rowValue, { fontSize: 14.5 * s }, row.key === 'weather' && sec.status === 'done' && { color: theme.acc }]}
                    numberOfLines={1}
                  >
                    {valueText}
                  </Text>
                  {sec.status === 'failed' && (
                    <TouchableOpacity
                      onPress={() => retrySection(row.key)}
                      activeOpacity={0.7}
                      style={[styles.retry, { height: 30 * s, paddingHorizontal: 13 * s }]}
                      accessibilityRole="button"
                      accessibilityLabel={`Retry ${row.label.toLowerCase()}`}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                    >
                      <Text style={[styles.retryText, { fontSize: 14 * s }]}>Retry</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {showContinue && (
          <TouchableOpacity onPress={finish} activeOpacity={0.7} style={styles.continue} accessibilityRole="button">
            <Text style={[styles.continueText, { color: theme.acc, fontSize: 15 * s }]}>Continue to Home</Text>
          </TouchableOpacity>
        )}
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
  wordmark: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  title: { fontFamily: 'SpaceGrotesk_700Bold', color: '#fff', textAlign: 'center' },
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
  retry: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', borderRadius: 999, justifyContent: 'center' },
  retryText: { fontFamily: 'DMSans_500Medium', color: '#fff' },
  continue: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, marginTop: 4 },
  continueText: { fontFamily: 'DMSans_600SemiBold' },
  credit: {
    position: 'absolute', left: 16, right: 16, textAlign: 'center',
    fontFamily: 'DMSans_500Medium', color: 'rgba(255,255,255,0.45)',
  },
});
