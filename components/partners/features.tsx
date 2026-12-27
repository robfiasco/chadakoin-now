import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from '../../lib/useReducedMotion';

// Animated feature panels for the "With thanks" cards. Every panel is driven
// by the card's `progress` (0 → 1 over LOOP_MS); LOCK is where the payoff
// lands. progress = 1 is the rest frame: what off-screen cards and Reduce
// Motion show, so a panel is never empty.

export const LOOP_MS = 7000;
export const LOCK = 4.5 / 7;
export const PANEL_H = 118;
export const NATIVE = Platform.OS !== 'web';

export interface FeatureProps {
  width: number;
  progress: Animated.Value;
  playing: boolean;
  accent: string;
  frequency?: number;
  tiles?: string[];
}

// Payoff ramp shared by panels: 0 before the lock, 1 from just after it.
export function lockRamp(progress: Animated.Value) {
  return progress.interpolate({ inputRange: [0, LOCK - 0.02, LOCK + 0.03, 1], outputRange: [0, 0, 1, 1] });
}

/* ───────────────────────── AM car-radio dial ───────────────────────── */

const AM_MIN = 540, AM_MAX = 1700, FM_MIN = 88, FM_MAX = 108;
// Needle hunts these kHz values, then eases onto the station.
const HUNT = [700, 1600, 640, 1340, 1160];

function Knob({ size, id }: { size: number; id: string }) {
  const r = size / 2;
  const knurls = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return (
      <Line key={i}
        x1={r + Math.cos(a) * (r - 1)} y1={r + Math.sin(a) * (r - 1)}
        x2={r + Math.cos(a) * (r - 6)} y2={r + Math.sin(a) * (r - 6)}
        stroke="rgba(40,50,60,0.55)" strokeWidth={1.1} />
    );
  });
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={`chrome-${id}`} cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset="0.45" stopColor="#c9d2da" />
          <Stop offset="0.8" stopColor="#7d8a96" />
          <Stop offset="1" stopColor="#4a5560" />
        </RadialGradient>
        <RadialGradient id={`cap-${id}`} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#3a4652" />
          <Stop offset="1" stopColor="#0b1218" />
        </RadialGradient>
      </Defs>
      <Circle cx={r} cy={r} r={r - 0.5} fill={`url(#chrome-${id})`} />
      {knurls}
      <Circle cx={r} cy={r} r={r * 0.56} fill={`url(#cap-${id})`} stroke="rgba(255,255,255,0.25)" strokeWidth={0.8} />
      {/* Pointer, drawn pointing up; the wrapper rotates the whole knob. */}
      <Line x1={r} y1={r - r * 0.5} x2={r} y2={r - r * 0.22} stroke="#e23b3b" strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function AmDial({ width, progress, accent, frequency = 1240 }: FeatureProps) {
  const H = PANEL_H;
  const knob = Math.min(58, Math.round(width * 0.17));
  const pad = 10;
  const winX = pad + knob + 8;
  const winW = width - 2 * winX;
  const winY = 16, winH = H - 32;
  const sx = winX + 22;              // scale start, after the FM/AM labels
  const sw = winW - 22 - 28;         // leaves room for MHz/kHz at the right
  const xAM = (f: number) => sx + ((f - AM_MIN) / (AM_MAX - AM_MIN)) * sw;
  const xFM = (f: number) => sx + ((f - FM_MIN) / (FM_MAX - FM_MIN)) * sw;
  const fmY = winY + 24, amY = winY + winH - 26;

  // Keyframes (progress → kHz): hunt, then ease onto the station by LOCK.
  const ease = [frequency - 60, frequency - 18, frequency - 4];
  const times = [0, 0.12, 0.24, 0.36, 0.46, 0.53, 0.58, 0.62, LOCK, 1];
  const freqs = [...HUNT, ...ease, frequency, frequency];
  const needleX = progress.interpolate({ inputRange: times, outputRange: freqs.map(f => xAM(f) - 1.5) });
  // Tuning knob turns with the needle: one full turn across the band.
  const knobDeg = progress.interpolate({ inputRange: times, outputRange: freqs.map(f => `${((f - AM_MIN) / (AM_MAX - AM_MIN)) * 360}deg`) });
  // Lock: red bloom pulses twice behind the needle, then settles.
  const bloom = progress.interpolate({
    inputRange: [0, LOCK - 0.01, LOCK + 0.04, LOCK + 0.08, LOCK + 0.12, LOCK + 0.17, 1],
    outputRange: [0, 0, 1, 0.35, 1, 0.55, 0.55],
  });

  const fmTicks = [];
  for (let f = FM_MIN; f <= FM_MAX; f += 1) {
    const major = [88, 92, 96, 100, 104, 108].includes(f);
    fmTicks.push(<Line key={`f${f}`} x1={xFM(f)} y1={fmY} x2={xFM(f)} y2={fmY + (major ? 7 : 4)} stroke="rgba(230,236,240,0.75)" strokeWidth={major ? 1 : 0.6} />);
  }
  const amTicks = [];
  for (let f = AM_MIN; f <= AM_MAX; f += 20) {
    const major = f % 100 === 0;
    amTicks.push(<Line key={`a${f}`} x1={xAM(f)} y1={amY} x2={xAM(f)} y2={amY - (major ? 7 : 4)} stroke="rgba(230,236,240,0.75)" strokeWidth={major ? 1 : 0.6} />);
  }
  const hatch = Array.from({ length: Math.ceil((width + H) / 6) }, (_, i) => (
    <Line key={i} x1={i * 6} y1={0} x2={i * 6 - H} y2={H} stroke="rgba(255,255,255,0.035)" strokeWidth={1} />
  ));

  return (
    <View style={{ width, height: H }}>
      <Svg width={width} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="plate" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#23495a" />
            <Stop offset="1" stopColor="#0c1f2b" />
          </LinearGradient>
          <LinearGradient id="win" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#05090d" />
            <Stop offset="1" stopColor="#111a22" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={H} rx={12} fill="url(#plate)" />
        <G>{hatch}</G>
        <Rect x={winX - 2} y={winY - 2} width={winW + 4} height={winH + 4} rx={8} fill="rgba(180,200,215,0.35)" />
        <Rect x={winX} y={winY} width={winW} height={winH} rx={7} fill="url(#win)" />
        <Line x1={winX + 6} y1={winY + winH / 2} x2={winX + winW - 6} y2={winY + winH / 2} stroke="rgba(255,255,255,0.08)" strokeWidth={0.8} />
        {fmTicks}
        {amTicks}
        {[88, 92, 96, 100, 105, 108].map(f => (
          <SvgText fontFamily="DMSans_700Bold" key={`fl${f}`} x={xFM(f)} y={fmY - 4} fontSize={8} fontWeight="700" fill="#e6ecf0" textAnchor="middle">{f}</SvgText>
        ))}
        {[700, 900, 1100, 1300, 1500].map(f => (
          <SvgText fontFamily="DMSans_700Bold" key={`al${f}`} x={xAM(f)} y={amY + 11} fontSize={8} fontWeight="700" fill="#e6ecf0" textAnchor="middle">{f}</SvgText>
        ))}
        <SvgText fontFamily="DMSans_700Bold" x={winX + 6} y={fmY + 6} fontSize={6.5} fontWeight="700" fill="rgba(230,236,240,0.7)">FM</SvgText>
        <SvgText fontFamily="DMSans_700Bold" x={winX + 6} y={amY - 1} fontSize={6.5} fontWeight="700" fill="rgba(230,236,240,0.7)">AM</SvgText>
        <SvgText fontFamily="DMSans_700Bold" x={winX + winW - 6} y={fmY + 6} fontSize={6} fill="rgba(230,236,240,0.6)" textAnchor="end">MHz</SvgText>
        <SvgText fontFamily="DMSans_700Bold" x={winX + winW - 6} y={amY - 1} fontSize={6} fill="rgba(230,236,240,0.6)" textAnchor="end">kHz</SvgText>
      </Svg>

      {/* Bloom behind the needle, centered on the station's tick. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: xAM(frequency) - 22, top: winY + winH / 2 - 22, width: 44, height: 44, opacity: bloom }}>
        <Svg width={44} height={44}>
          <Defs>
            <RadialGradient id="bloom" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={accent} stopOpacity={0.9} />
              <Stop offset="1" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={22} cy={22} r={22} fill="url(#bloom)" />
        </Svg>
      </Animated.View>

      {/* Needle */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: winY + 4, height: winH - 8, width: 3, transform: [{ translateX: needleX }] }}>
        <View style={{ flex: 1, backgroundColor: accent, borderRadius: 1.5 }} />
        <View style={{ position: 'absolute', left: -3.5, top: amY - winY - 4 - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: accent, borderWidth: 1.5, borderColor: '#ffd2d2' }} />
      </Animated.View>

      {/* Volume knob: never moves. */}
      <View style={{ position: 'absolute', left: pad, top: (H - knob) / 2 }}>
        <Knob size={knob} id="l" />
      </View>
      {/* Tuning knob: turns with the needle. */}
      <Animated.View style={{ position: 'absolute', right: pad, top: (H - knob) / 2, transform: [{ rotate: knobDeg }] }}>
        <Knob size={knob} id="r" />
      </Animated.View>
    </View>
  );
}

/* ───────────────────────── FM readout + ON AIR + EQ ───────────────────────── */

const BARS = 30;

// Deterministic pseudo-random so bars don't reshuffle on every render.
function seeded(i: number, k: number) {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function FmOnAir({ width, progress, playing, accent, frequency = 107.9 }: FeatureProps) {
  const lock = lockRamp(progress);
  const [shown, setShown] = useState(frequency);
  const reduceMotion = useReducedMotion();
  const beat = useRef(new Animated.Value(0)).current;

  // Digits roll up from 88.0 to the station while playing.
  useEffect(() => {
    if (!playing) { setShown(frequency); return; }
    let raf = 0;
    const start = Date.now();
    const end = LOCK * LOOP_MS;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / end);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round((88 + (frequency - 88) * eased) * 10) / 10);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    setShown(88);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, frequency]);

  // Bars dance while the card is on screen.
  useEffect(() => {
    if (!playing || reduceMotion) { beat.setValue(0.35); return; }
    const loop = Animated.loop(Animated.timing(beat, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: NATIVE }));
    beat.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [playing, reduceMotion]);

  const barW = Math.max(3, (width - 32 - (BARS - 1) * 3) / BARS);
  const barMax = 46;
  const bars = useMemo(() => Array.from({ length: BARS }, (_, i) => {
    const pts = [0, 1, 2, 3].map(k => 0.35 + seeded(i, k) * 0.65);
    return {
      idle: 0.12 + seeded(i, 9) * 0.18,
      dance: beat.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [pts[0], pts[1], pts[2], pts[3], pts[0]] }),
    };
  }), [beat]);

  const lampBg = lock.interpolate({ inputRange: [0, 1], outputRange: ['rgba(255,255,255,0.06)', `${accent}33`] });
  return (
    <View style={{ width, height: PANEL_H, paddingHorizontal: 16, paddingTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Text style={fm.band}>FM</Text>
        <Text style={fm.digits}>{shown.toFixed(1)}</Text>
        <Text style={fm.unit}>MHz</Text>
        <View style={{ flex: 1 }} />
        <View style={{ alignSelf: 'center' }}>
          <View style={[fm.lamp, { borderColor: 'rgba(255,255,255,0.12)' }]}>
            <View style={[fm.dot, { backgroundColor: 'rgba(255,255,255,0.25)' }]} />
            <Text style={[fm.lampText, { color: 'rgba(255,255,255,0.55)' }]}>ON AIR</Text>
          </View>
          {/* Lit lamp fades in over the unlit one at the lock. */}
          <Animated.View style={[fm.lamp, StyleSheet.absoluteFill, { borderColor: accent, opacity: lock, backgroundColor: lampBg as any }]}>
            <View style={[fm.dot, { backgroundColor: accent }]} />
            <Text style={[fm.lampText, { color: '#fff', textShadowColor: accent, textShadowRadius: 8 }]}>ON AIR</Text>
          </Animated.View>
        </View>
      </View>

      <View style={{ height: barMax, marginTop: 8 }}>
        {/* Idle level, fades out at the lock */}
        <Animated.View style={[fm.barRow, { opacity: lock.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
          {bars.map((b, i) => (
            <View key={i} style={{ width: barW, height: barMax * b.idle, borderRadius: 1.5, backgroundColor: `${accent}88` }} />
          ))}
        </Animated.View>
        {/* Full level, dancing */}
        <Animated.View style={[fm.barRow, { opacity: lock }]}>
          {bars.map((b, i) => (
            <Animated.View key={i} style={{
              width: barW, height: barMax, borderRadius: 1.5, backgroundColor: accent,
              transformOrigin: 'bottom', transform: [{ scaleY: b.dance }],
            }} />
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

const fm = StyleSheet.create({
  band: { fontFamily: 'DMSans_700Bold', fontSize: 11, letterSpacing: 1.5, color: 'rgba(255,255,255,0.6)', marginBottom: 8, marginRight: 6 },
  digits: { fontFamily: 'Editorial', fontSize: 40, lineHeight: 44, color: '#fff', letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: 'DMSans_700Bold', fontSize: 10, color: 'rgba(255,255,255,0.55)', marginBottom: 8, marginLeft: 5 },
  lamp: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  lampText: { fontFamily: 'DMSans_800ExtraBold', fontSize: 10, letterSpacing: 1.8 },
  barRow: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
});

/* ───────────────────────── Lit tiles ───────────────────────── */

const TILE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  EVENTS: 'calendar-outline',
  BUSINESSES: 'storefront-outline',
  RESOURCES: 'book-outline',
  MEDIA: 'play-circle-outline',
};

export function Tiles({ width, progress, accent, tiles = ['EVENTS', 'BUSINESSES', 'RESOURCES'] }: FeatureProps) {
  const n = tiles.length;
  const gap = 8, padX = 12;
  const tileW = (width - padX * 2 - gap * (n - 1)) / n;
  // Selector visits tiles in this order before the lock.
  const seq = n >= 3 ? [0, 1, 2, 1, 2, 0, 1] : [0, 1, 0, 1, 0, 1, 0];
  const times = seq.map((_, k) => (k / (seq.length - 1)) * (LOCK - 0.06));
  const selX = progress.interpolate({
    inputRange: [...times, LOCK, 1],
    outputRange: [...seq.map(i => padX + i * (tileW + gap)), padX + seq[seq.length - 1] * (tileW + gap), padX + seq[seq.length - 1] * (tileW + gap)],
  });
  const lock = lockRamp(progress);
  const selOpacity = lock.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <View style={{ width, height: PANEL_H, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', paddingHorizontal: padX, gap }}>
        {tiles.map((label, i) => (
          // Lit while the selector sits on it, and all lit after the lock.
          <Tile key={label} label={label} width={tileW} accent={accent} litValue={tileLit(progress, times, seq, i)} />
        ))}
      </View>
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', left: 0, top: (PANEL_H - 86) / 2 - 3, width: tileW + 6, height: 92, marginLeft: -3,
        borderRadius: 14, borderWidth: 1.5, borderColor: accent, opacity: selOpacity, transform: [{ translateX: selX }],
      }} />
      {/* All-lit frame at the lock */}
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', left: padX - 5, right: padX - 5, top: (PANEL_H - 86) / 2 - 5, height: 96,
        borderRadius: 16, borderWidth: 1.5, borderColor: `${accent}aa`, opacity: lock,
      }} />
    </View>
  );
}

// Opacity of tile i's lit layer: on while the selector visits, on after lock.
function tileLit(progress: Animated.Value, times: number[], seq: number[], i: number) {
  const input: number[] = [];
  const output: number[] = [];
  times.forEach((t, k) => {
    const on = seq[k] === i ? 1 : 0;
    const a = Math.max(input.length ? input[input.length - 1] + 0.001 : 0, t - 0.02);
    input.push(a); output.push(on);
    input.push(t + 0.02); output.push(on);
  });
  input.push(LOCK - 0.02); output.push(0);
  input.push(LOCK + 0.03); output.push(1);
  input.push(1); output.push(1);
  // Keep inputRange strictly increasing.
  for (let k = 1; k < input.length; k++) if (input[k] <= input[k - 1]) input[k] = input[k - 1] + 0.0005;
  return progress.interpolate({ inputRange: input, outputRange: output });
}

function Tile({ label, width, accent, litValue }: { label: string; width: number; accent: string; litValue: Animated.AnimatedInterpolation<number> }) {
  const icon = TILE_ICONS[label] ?? 'ellipse-outline';
  return (
    <View style={{ width, height: 86 }}>
      <View style={[tl.tile, { borderColor: 'rgba(255,255,255,0.08)' }]}>
        <Ionicons name={icon} size={20} color="rgba(255,255,255,0.35)" />
        <Text style={[tl.label, { color: 'rgba(255,255,255,0.55)' }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
      </View>
      <Animated.View style={[tl.tile, StyleSheet.absoluteFill, { borderColor: `${accent}99`, backgroundColor: `${accent}14`, opacity: litValue }]}>
        <Ionicons name={icon} size={20} color={accent} />
        <Text style={[tl.label, { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
      </Animated.View>
    </View>
  );
}

const tl = StyleSheet.create({
  tile: { flex: 1, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 4 },
  label: { fontFamily: 'DMSans_800ExtraBold', fontSize: 10, letterSpacing: 1.1 },
});

/* ───────────────────────── Fallback ───────────────────────── */

export function PlainPanel({ width, accent }: FeatureProps) {
  return (
    <View style={{ width, height: PANEL_H, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="heart" size={26} color={accent} />
    </View>
  );
}
