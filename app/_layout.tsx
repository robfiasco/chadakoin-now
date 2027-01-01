import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import PagerView, { PagerViewHandle } from '../components/PagerViewCompat';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import Head from 'expo-router/head';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useTheme } from '../lib/ThemeContext';
import { CivicDataProvider, useCivic } from '../lib/CivicDataContext';
import { RadioProvider, useRadio } from '../lib/RadioContext';
import { OldJamestownProvider, useOldJamestown } from '../lib/OldJamestownContext';
import OldJamestownScreen from './old-jamestown';
import { Image } from 'react-native';
import { AppLoadingScreen } from '../components/AppLoadingScreen';
import { AddToHomeScreen } from '../components/AddToHomeScreen';
import { UpdateRequiredScreen } from '../components/UpdateRequiredScreen';
import { useUpdateCheck } from '../lib/useUpdateCheck';
import { onboardingResetRef } from '../lib/onboardingReset';
import { DEV_VISIT } from '../lib/devVisitPreview';
import { AppChromeProvider } from '../lib/AppChrome';
import { LinearGradient } from 'expo-linear-gradient';
import OnboardingScreen from './onboarding';

const ONBOARDING_KEY = 'onboarding_seen_v1';

import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
} from '@expo-google-fonts/dm-sans';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';

// Screens imported as components so PagerView can render them natively
import HomeScreen from './index';
import SportsScreen from './sports';
import NewsScreen from './news';
import EventsScreen from './events';
import VisitScreen from './visit';

SplashScreen.preventAutoHideAsync();

let bootSplashDismissed = false;
function dismissBootSplash() {
  if (bootSplashDismissed) return;
  bootSplashDismissed = true;
  SplashScreen.hideAsync().catch(() => {});
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.getElementById('boot-splash')?.remove();
  }
}

type IoniconName = keyof typeof Ionicons.glyphMap;

const TABS: { key: string; label: string; active: IoniconName; inactive: IoniconName }[] = [
  { key: 'home',   label: 'Home',   active: 'home',        inactive: 'home-outline'        },
  { key: 'sports', label: 'Sports', active: 'trophy',      inactive: 'trophy-outline'      },
  { key: 'news',   label: 'News',   active: 'newspaper',   inactive: 'newspaper-outline'   },
  { key: 'events', label: 'Events', active: 'calendar',    inactive: 'calendar-outline'    },
  { key: 'visit',  label: 'Visit',  active: 'map',         inactive: 'map-outline'         },
];

function NowPlayingBar({ activePage }: { activePage: number }) {
  const { radioPlaying, nowPlaying, toggleRadio } = useRadio();
  if (!radioPlaying || activePage === 0) return null;
  return (
    <TouchableOpacity
      onPress={toggleRadio}
      activeOpacity={0.85}
      style={styles.nowPlayingBar}
    >
      {nowPlaying?.artwork ? (
        <Image
          source={{ uri: nowPlaying.artwork }}
          style={styles.nowPlayingArt}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.nowPlayingArt, { alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="radio" size={14} color="rgba(255,255,255,0.6)" />
        </View>
      )}
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={styles.nowPlayingTitle} numberOfLines={1}>
          {nowPlaying?.title ?? 'CDIR'}
        </Text>
        {nowPlaying?.artist ? (
          <Text style={styles.nowPlayingArtist} numberOfLines={1}>{nowPlaying.artist}</Text>
        ) : null}
      </View>
      <Ionicons name="stop-circle" size={22} color="rgba(255,255,255,0.55)" />
    </TouchableOpacity>
  );
}

function AppLayout() {
  const { theme, themeReady } = useTheme();
  const { boot, sections } = useCivic();
  const { required: updateRequired, storeUrl } = useUpdateCheck();
  const { selectedStory, closeStory } = useOldJamestown();
  // Dev builds can open straight on Visit for reviewing listings
  // (lib/devVisitPreview.ts); production always starts on Home.
  const startPage = __DEV__ && DEV_VISIT.openOnLaunch ? 4 : 0;
  const [activePage, setActivePage] = useState(startPage);
  const [tabBarHiders, setTabBarHiders] = useState(0);
  const tabBarHidden = tabBarHiders > 0;
  const appChrome = useMemo(() => ({
    hideTabBar: () => {
      setTabBarHiders(n => n + 1);
      return () => setTabBarHiders(n => n - 1);
    },
  }), []);
  const pagerRef = useRef<PagerViewHandle>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  // null until the cache check decides: a warm start (weather, alerts and
  // notices cached) goes straight to Home; a cold start shows the loading
  // screen until its rows are in.
  const [showLoading, setShowLoading] = useState<boolean | null>(null);
  useEffect(() => {
    if (boot !== 'pending' && showLoading === null) setShowLoading(boot === 'cold');
  }, [boot]);
  const splashDone = showLoading === false;
  const firstFrameReady = themeReady && showLoading !== null;

  // The native splash (and on web, the static one in +html.tsx) stays up
  // until the saved theme and the warm/cold decision are both in, then
  // goes after the real first frame has painted, so there's never a frame
  // of default colors or of Home before the loading screen.
  // On a cold start that also waits for the loading screen's photo, so the
  // hand-off isn't a frame of plain background.
  const [splashPhotoReady, setSplashPhotoReady] = useState(false);
  useEffect(() => {
    if (!firstFrameReady) return;
    if (showLoading && !splashPhotoReady) {
      const t = setTimeout(() => setSplashPhotoReady(true), 1500);
      return () => clearTimeout(t);
    }
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => { raf2 = requestAnimationFrame(dismissBootSplash); });
    return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); };
  }, [firstFrameReady, splashPhotoReady]);
  useEffect(() => {
    // Never strand someone on the boot splash if storage hangs.
    const t = setTimeout(dismissBootSplash, 5000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY).then(val => {
      setShowOnboarding(val !== 'true');
    }).catch(() => setShowOnboarding(false));
  }, []);

  // Replaying from Settings never clears the flag, and finishing or skipping
  // the first-run walkthrough marks it seen, so it shows once on its own.
  const [onboardingReplay, setOnboardingReplay] = useState(false);

  function handleOnboardingDone() {
    AsyncStorage.setItem(ONBOARDING_KEY, 'true').catch(() => {});
    setShowOnboarding(false);
    setOnboardingReplay(false);
  }

  const goToPage = (index: number) => {
    pagerRef.current?.setPage(index);
  };

  onboardingResetRef.reset = () => {
    setOnboardingReplay(true);
    setShowOnboarding(true);
  };

  return (
    <AppChromeProvider value={appChrome}>
    <View style={{ flex: 1 }}>
      <PagerView
        ref={pagerRef}
        style={{ flex: 1 }}
        initialPage={startPage}
        onPageSelected={(e: { nativeEvent: { position: number } }) => setActivePage(e.nativeEvent.position)}
        overdrag
      >
        <View key="home"   style={{ flex: 1 }}><HomeScreen onNavigateToTab={goToPage} isActive={activePage === 0} /></View>
        <View key="sports" style={{ flex: 1 }}><SportsScreen /></View>
        <View key="news"   style={{ flex: 1 }}><NewsScreen /></View>
        <View key="events" style={{ flex: 1 }}><EventsScreen /></View>
        <View key="visit"  style={{ flex: 1 }}><VisitScreen /></View>
      </PagerView>

      {/* Hidden while Settings is open so it never covers Settings' footer */}
      <View style={tabBarHidden ? { display: 'none' } : undefined}>
        {/* Now-playing banner — appears above the tab bar when CDIR is active (not on Home) */}
        <NowPlayingBar activePage={activePage} />

        <LinearGradient
          colors={['transparent', theme.tabBarBg ?? 'rgba(0,5,15,0.97)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          // @ts-ignore
          style={styles.tabGradient}
          pointerEvents="none"
        />
        <SafeAreaView
          edges={['bottom']}
          style={{ backgroundColor: theme.tabBarBg ?? 'rgba(0,5,15,0.92)' }}
        >
          <View style={[styles.tabBar, { borderTopColor: `rgba(${theme.accRGB},0.14)` }]}>
            {TABS.map((tab, index) => {
              const active = activePage === index;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={styles.tabItem}
                  onPress={() => goToPage(index)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.tabPillBase,
                    active && {
                      backgroundColor: `rgba(${theme.accRGB},0.06)`,
                      borderWidth: 1,
                      borderColor: `rgba(${theme.accRGB},0.15)`,
                      borderRadius: 14,
                      paddingHorizontal: 16,
                      paddingVertical: 7,
                    },
                  ]}>
                    <Ionicons
                      name={active ? tab.active : tab.inactive}
                      size={22}
                      color={active ? theme.acc : 'rgba(255,255,255,0.55)'}
                      style={active && Platform.OS === 'android' ? { elevation: 3 } : undefined}
                    />
                    <Text style={[
                      styles.tabLabel,
                      { color: active ? theme.acc : 'rgba(255,255,255,0.5)' },
                    ]}>
                      {tab.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </SafeAreaView>
      </View>

      {/* Opaque, over a fully rendered Home; removed in one frame when done. */}
      {showLoading && (
        <AppLoadingScreen sections={sections} onPhotoReady={() => setSplashPhotoReady(true)} onFinished={() => setShowLoading(false)} />
      )}

      {/* Update-required overlay — takes priority over onboarding; an
          outdated build shouldn't proceed into the app at all */}
      {splashDone && updateRequired && (
        <View style={[StyleSheet.absoluteFillObject, { zIndex: 2000 }]}>
          <UpdateRequiredScreen storeUrl={storeUrl} />
        </View>
      )}

      {/* Onboarding overlay — waits for loading screen to finish first */}
      {splashDone && !updateRequired && showOnboarding === true && (
        <View style={[StyleSheet.absoluteFillObject, { zIndex: 1000 }]}>
          <OnboardingScreen onDone={handleOnboardingDone} replay={onboardingReplay} />
        </View>
      )}

      {/* PWA install banner — floats above tab bar, shown after loading */}
      {splashDone && !updateRequired && !tabBarHidden && <AddToHomeScreen />}

      {/* Old Jamestown story detail — opened from either the Home card or
          the News archive list, so it's rendered once here rather than
          duplicated in both tabs (same reasoning as RadioContext). */}
      {selectedStory && (
        <View style={[StyleSheet.absoluteFillObject, { zIndex: 900 }]}>
          <OldJamestownScreen story={selectedStory} onClose={closeStory} />
        </View>
      )}
    </View>
    </AppChromeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', '{"token": "7053ba8c9b0a4e93ab6e27c45ae017d3"}');
    document.head.appendChild(s);
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    SpaceGrotesk_700Bold,
    // All three aliases point to DM Sans — single typeface throughout the app
    Syne: DMSans_700Bold,        // display headers, UI chrome
    Outfit: DMSans_500Medium,    // body text, labels, meta
    Editorial: DMSans_800ExtraBold, // article headlines, hero titles
  });

  // Hidden by AppLayout once the first real frame is ready, not on fonts
  // alone. A font error would otherwise leave the splash up for good.
  useEffect(() => {
    if (fontError) dismissBootSplash();
  }, [fontError]);

  // Web: render the app only after mount. The static export renders in Node,
  // where expo-audio's useAudioPlayer (RadioProvider) calls `new Audio()` and
  // throws — React #419 — and anything that did render would be baked with
  // build-day dates and no localStorage, so hydration would mismatch (#418).
  // The browser was already client-rendering everything; this makes it clean.
  const [mounted, setMounted] = useState(Platform.OS !== 'web');
  useEffect(() => setMounted(true), []);

  return (
    <>
      {/* Above the mount gate so the static HTML carries the title for
          crawlers. Expo's static renderer emits an empty helmet <title>
          first in <head>, so a <title> in +html.tsx alone is ignored. */}
      <Head>
        <title>Chadakoin Now: Jamestown, NY news, events, recycling and things to do</title>
      </Head>
      {fontsLoaded && mounted ? (
        <SafeAreaProvider>
          <ThemeProvider>
            <CivicDataProvider>
              <RadioProvider>
                <OldJamestownProvider>
                  <AppLayout />
                </OldJamestownProvider>
              </RadioProvider>
            </CivicDataProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  nowPlayingBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: 'rgba(6,14,24,0.97)',
    borderTopWidth: 1, borderTopColor: 'rgba(34,211,238,0.18)',
  },
  nowPlayingArt: {
    width: 36, height: 36, borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  nowPlayingTitle: {
    fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: '#fff',
  },
  nowPlayingArtist: {
    fontFamily: 'DMSans_400Regular', fontSize: 11, color: 'rgba(255,255,255,0.55)',
  },

  tabGradient: {
    position: 'absolute',
    top: -32,
    left: 0,
    right: 0,
    height: 32,
    zIndex: 0,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillBase: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  tabLabel: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 9,
    letterSpacing: 0.3,
  },
});
