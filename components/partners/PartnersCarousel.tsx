import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, NativeScrollEvent, NativeSyntheticEvent,
  ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { openLink } from '../../lib/openLink';
import { Partner } from '../../lib/usePartnerSpotlight';
import { AmDial, FeatureProps, FmOnAir, LOCK, LOOP_MS, NATIVE, PANEL_H, PlainPanel, Tiles, lockRamp } from './features';

// "With thanks" carousel on Home: one glass card per local source, paging
// horizontally. Auto-advance runs only while `active` (Home tab focused,
// carousel on screen, app in foreground), stops after one full cycle, and
// pauses for 12s after any touch. Reduce Motion: no auto-advance, every
// card shows its end state.

const ADVANCE_MS = 8000;
const TOUCH_PAUSE_MS = 12000;
const PAD = 20;

const FEATURES: Record<string, React.ComponentType<FeatureProps>> = {
  'am-dial': AmDial,
  'fm-onair': FmOnAir,
  tiles: Tiles,
};

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

function withAlpha(hex: string, a: number) {
  return `${hex}${Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0')}`;
}

function Orb({ color, size, opacity, style, id }: { color: string; size: number; opacity: number; style: object; id: string }) {
  return (
    <Svg width={size} height={size} style={[{ position: 'absolute' }, style]} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="0.55" stopColor={color} stopOpacity={opacity * 0.35} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

function PartnerCard({ partner, width, playing, reduceMotion, onAdvertise }: {
  partner: Partner; width: number; playing: boolean; reduceMotion: boolean; onAdvertise: () => void;
}) {
  const { theme } = partner;
  const progress = useRef(new Animated.Value(1)).current;
  const animate = playing && !reduceMotion;

  // Play from the start each time the card comes into view; otherwise hold
  // the end state, which doubles as the off-screen rest frame.
  useEffect(() => {
    if (!animate) { progress.setValue(1); return; }
    progress.setValue(0);
    const run = Animated.timing(progress, { toValue: 1, duration: LOOP_MS, easing: Easing.linear, useNativeDriver: NATIVE });
    run.start();
    return () => { run.stop(); progress.setValue(1); };
  }, [animate]);

  const lock = lockRamp(progress);
  const glow = theme.glow;
  // Accent glow: pulses at the lock, then holds a softer level.
  const pulse = progress.interpolate({
    inputRange: [0, LOCK - 0.01, LOCK + 0.05, LOCK + 0.14, 1],
    outputRange: [0, 0, glow, glow * 0.55, glow * 0.55],
  });

  const Feature = FEATURES[partner.feature] ?? PlainPanel;
  const inner = width - PAD * 2;

  return (
    <View style={[c.shell, { width, borderColor: withAlpha(theme.accent, 0.28) }]}>
      <LinearGradient colors={theme.shell} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* Soft color orbs behind the glass */}
      <Orb id={`o1-${partner.id}`} color={theme.orbs[0]} size={260} opacity={0.45} style={{ left: -110, top: -120 }} />
      <Orb id={`o2-${partner.id}`} color={theme.orbs[1]} size={240} opacity={0.4} style={{ right: -120, top: 120 }} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: pulse }]}>
        <Orb id={`o3-${partner.id}`} color={theme.accent} size={300} opacity={0.35} style={{ left: -120, top: -140 }} />
      </Animated.View>
      {/* Glass: translucent fill, specular top edge, thin inner border */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, c.glassFill]} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']} style={c.specular} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, c.innerBorder]} />

      <View style={{ paddingHorizontal: PAD, paddingTop: 18 }}>
        <Text style={c.kicker}>WITH THANKS</Text>
        <View style={[c.rule, { backgroundColor: theme.accent }]} />

        <View>
          <Text style={c.wordmark} numberOfLines={1} adjustsFontSizeToFit>{partner.name}</Text>
          <Animated.Text style={[c.wordmark, c.overlay, { opacity: lock.interpolate({ inputRange: [0, 1], outputRange: [0, glow] }), textShadowColor: 'rgba(255,255,255,0.75)', textShadowRadius: 14 }]} numberOfLines={1} adjustsFontSizeToFit>
            {partner.name}
          </Animated.Text>
        </View>
        <Text style={c.subtitle} numberOfLines={1}>{partner.subtitle}</Text>

        <View style={c.well}>
          <Feature width={inner} progress={progress} playing={animate} accent={theme.accent} frequency={partner.frequency} tiles={partner.tiles} />
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']} style={c.wellShade} />
        </View>

        <View>
          <Text style={[c.readout, { color: theme.accent }]} numberOfLines={1} adjustsFontSizeToFit>{partner.readout}</Text>
          <Animated.Text style={[c.readout, c.overlay, { color: theme.accent, opacity: lock.interpolate({ inputRange: [0, 1], outputRange: [0, glow] }), textShadowColor: theme.accent, textShadowRadius: 10 }]} numberOfLines={1} adjustsFontSizeToFit>
            {partner.readout}
          </Animated.Text>
        </View>
        <Text style={c.body} numberOfLines={3}>{partner.body}</Text>

        <TouchableOpacity
          onPress={() => openLink(partner.url)}
          activeOpacity={0.75}
          accessibilityRole="link"
          accessibilityLabel={`${partner.name}, opens ${partner.label}`}
          style={[c.pill, { backgroundColor: theme.pill, borderColor: withAlpha(theme.accent, 0.45) }]}
        >
          <Text style={c.pillText}>{partner.label}</Text>
          <Ionicons name="arrow-forward" size={13} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={c.footer}>
        <TouchableOpacity onPress={onAdvertise} activeOpacity={0.6} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={[c.footerText, { color: theme.accent }]}>Advertise on Chadakoin Now →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function PartnersCarousel({ partners, active, onAdvertise }: {
  partners: Partner[]; active: boolean; onAdvertise: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [pausedUntil, setPausedUntil] = useState(0);
  const [advances, setAdvances] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const gap = 12;
  const page = width + gap;

  const goTo = useCallback((i: number, animated = true) => {
    scrollRef.current?.scrollTo({ x: i * page, animated: animated && !reduceMotion });
    setIndex(i);
  }, [page, reduceMotion]);

  const pause = useCallback(() => setPausedUntil(Date.now() + TOUCH_PAUSE_MS), []);

  // Auto-advance: every 8s while active, loops 3 → 1, stops after one full cycle.
  useEffect(() => {
    if (!active || reduceMotion || partners.length < 2 || !width) return;
    if (advances >= partners.length) return;
    const wait = Math.max(ADVANCE_MS, pausedUntil - Date.now());
    const t = setTimeout(() => {
      goTo((index + 1) % partners.length);
      setAdvances(a => a + 1);
    }, wait);
    return () => clearTimeout(t);
  }, [active, reduceMotion, partners.length, width, index, pausedUntil, advances, goTo]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!page) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / page);
    setIndex(Math.max(0, Math.min(partners.length - 1, i)));
  };

  if (!partners.length) return null;
  return (
    <View onLayout={e => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 && (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled={!NATIVE}
          snapToInterval={NATIVE ? page : undefined}
          decelerationRate="fast"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          onTouchStart={pause}
          onScrollBeginDrag={pause}
          onMomentumScrollEnd={onMomentumEnd}
          onScroll={e => {
            // Web has no momentum-end event; settle the index from scroll position.
            if (!NATIVE && page) setIndex(Math.max(0, Math.min(partners.length - 1, Math.round(e.nativeEvent.contentOffset.x / page))));
          }}
          scrollEventThrottle={100}
          contentContainerStyle={{ gap }}
        >
          {partners.map((p, i) => (
            <PartnerCard key={p.id} partner={p} width={width} playing={active && i === index} reduceMotion={reduceMotion} onAdvertise={onAdvertise} />
          ))}
        </ScrollView>
      )}
      <View style={c.dots}>
        {partners.map((p, i) => (
          <TouchableOpacity key={p.id} onPress={() => { pause(); goTo(i); }} hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            accessibilityRole="button" accessibilityLabel={`Show ${p.name}`} accessibilityState={{ selected: i === index }}>
            <View style={[c.dot, i === index && { width: 18, backgroundColor: partners[index].theme.accent }]} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const c = StyleSheet.create({
  shell: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', paddingBottom: 0 },
  glassFill: { backgroundColor: 'rgba(255,255,255,0.025)' },
  specular: { position: 'absolute', top: 0, left: 0, right: 0, height: 56 },
  innerBorder: { borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', margin: 1 },
  kicker: { fontFamily: 'DMSans_700Bold', fontSize: 10, letterSpacing: 2.4, color: 'rgba(255,255,255,0.55)' },
  rule: { height: 2, borderRadius: 1, marginTop: 10, marginBottom: 12 },
  wordmark: { fontFamily: 'Editorial', fontSize: 40, lineHeight: 46, color: '#fff', letterSpacing: -1.6 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0 },
  subtitle: { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  well: {
    height: PANEL_H, marginTop: 14, borderRadius: 14, overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.32)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  wellShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 14 },
  readout: { fontFamily: 'DMSans_800ExtraBold', fontSize: 13, letterSpacing: 1.6, marginTop: 16 },
  body: { fontFamily: 'Outfit', fontSize: 14, lineHeight: 20, color: '#fff', marginTop: 8, minHeight: 60 },
  pill: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: 14,
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1,
  },
  pillText: { fontFamily: 'DMSans_700Bold', fontSize: 14, color: '#fff' },
  footer: {
    marginTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: PAD, paddingVertical: 13, alignItems: 'flex-end',
  },
  footerText: { fontFamily: 'DMSans_700Bold', fontSize: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
});
