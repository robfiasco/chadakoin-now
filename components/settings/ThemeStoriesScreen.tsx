import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { THEMES, DEFAULT_THEME_ID } from '../../lib/themes';
import { dark } from '../../lib/colors';
import { SettingsSubpage, subpageText } from './SettingsSubpage';

// Read-only history for each theme, kept apart from choosing a theme.
// The text comes straight from lib/themes.ts; edit it there.
export function ThemeStoriesScreen({ onBack }: { onBack: () => void }) {
  return (
    <SettingsSubpage title="The stories behind our themes" onBack={onBack}>
      <Text style={subpageText.muted}>
        Each color theme is named for a piece of Jamestown history.
      </Text>
      {THEMES.map(t => (
        <View key={t.id} style={s.story}>
          <View style={s.nameRow}>
            <View style={s.swatches} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {[t.acc, t.acc2, t.acc3].map((c, i) => (
                <View key={i} style={[s.swatch, { backgroundColor: c }]} />
              ))}
            </View>
            <Text style={[s.name, { color: t.acc }]} accessibilityRole="header">
              {t.label}{t.id === DEFAULT_THEME_ID ? ' (default)' : ''}
            </Text>
          </View>
          <Text style={s.sub}>{t.sub}</Text>
          <Text style={subpageText.body}>{t.description}</Text>
        </View>
      ))}
    </SettingsSubpage>
  );
}

const s = StyleSheet.create({
  story: { gap: 6, paddingTop: 16, borderTopWidth: 1, borderTopColor: dark.border },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatches: { flexDirection: 'row', gap: 4 },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  name: { fontFamily: 'DMSans_700Bold', fontSize: 18, flexShrink: 1 },
  sub: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: dark.text.muted },
});
