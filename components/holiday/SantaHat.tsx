import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

// Small Santa hat perched on the top-left corner of the "Chadakoin Now"
// wordmark. Absolutely positioned by the caller's wrapper so the title text
// doesn't move; decorative only, so it never takes taps or screen-reader focus.
export function SantaHat() {
  return (
    <View pointerEvents="none" style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={24} height={21} viewBox="0 0 32 28">
        <Path d="M5 21 Q9 5 21 4 Q28 4 29 12 Q25 9 21 11 Q23 16 24 21 Z" fill="#dc2626" />
        <Path d="M21 11 Q23 16 24 21 L19 21 Q19 15 21 11 Z" fill="#b91c1c" />
        <Rect x={2} y={19} width={25} height={7} rx={3.5} fill="#f8fafc" />
        <Circle cx={28.5} cy={13} r={3.3} fill="#f8fafc" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: -10, top: -14, transform: [{ rotate: '-16deg' }] },
});
