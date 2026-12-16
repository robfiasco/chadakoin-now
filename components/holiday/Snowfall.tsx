import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { FLAKES } from './flakes';

// Light snowfall behind the Home screen's content: it fills its parent and is
// rendered before the header and list, so flakes drift behind cards and text,
// never over them. Never takes touches, and only animates while `active`
// (Home tab visible, app in the foreground). Reduce Motion turns it off.
export function Snowfall({ active }: { active: boolean }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  if (reduceMotion) return null;

  return (
    <View
      pointerEvents="none"
      style={styles.layer}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {box.h > 0 && FLAKES.map((f, i) => (
        <Flake key={i} flake={f} w={box.w} h={box.h} active={active} />
      ))}
    </View>
  );
}

function Flake({ flake, w, h, active }: { flake: typeof FLAKES[number]; w: number; h: number; active: boolean }) {
  const t = useRef(new Animated.Value(flake.phase)).current;

  useEffect(() => {
    if (!active) return;
    // First pass finishes the current fall from wherever the flake is, then
    // loops full falls, so pausing and resuming doesn't make flakes jump.
    let loop: Animated.CompositeAnimation | null = null;
    const first = Animated.timing(t, {
      toValue: 1,
      duration: flake.duration * (1 - (t as any)._value),
      easing: Easing.linear,
      useNativeDriver: true,
    });
    first.start(({ finished }) => {
      if (!finished) return;
      t.setValue(0);
      loop = Animated.loop(Animated.timing(t, {
        toValue: 1, duration: flake.duration, easing: Easing.linear, useNativeDriver: true,
      }));
      loop.start();
    });
    return () => { first.stop(); loop?.stop(); };
  }, [active, flake.duration, t]);

  const style = useMemo(() => ({
    left: flake.x * w,
    width: flake.size,
    height: flake.size,
    borderRadius: flake.size / 2,
    opacity: flake.opacity,
    transform: [
      { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-8, h + 8] }) },
      {
        translateX: t.interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [0, flake.sway, 0, -flake.sway, 0],
        }),
      },
    ],
  }), [flake, w, h, t]);

  return <Animated.View style={[styles.flake, style]} />;
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  flake: { position: 'absolute', top: 0, backgroundColor: '#fff' },
});
