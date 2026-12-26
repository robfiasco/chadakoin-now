import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemedBackground } from '../ThemedBackground';
import { useTheme } from '../../lib/ThemeContext';
import { dark } from '../../lib/colors';

// Shared frame for Settings subpages: one back control, a title, and a
// scroll area that clears the bottom safe area.
export function SettingsSubpage({
  title, onBack, children,
}: { title: string; onBack: () => void; children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <ThemedBackground>
      <SafeAreaView edges={['top']} style={s.header}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={s.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back to Settings"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={20} color={theme.acc} />
          <Text style={[s.backLabel, { color: theme.acc }]}>Settings</Text>
        </TouchableOpacity>
        <Text style={s.title} accessibilityRole="header">{title}</Text>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

export const subpageText = StyleSheet.create({
  body: { fontFamily: 'Outfit', fontSize: 15, color: dark.text.primary, lineHeight: 23 },
  muted: { fontFamily: 'Outfit', fontSize: 13, color: dark.text.muted, lineHeight: 20 },
  heading: { fontFamily: 'DMSans_700Bold', fontSize: 16, color: dark.text.primary },
});

const s = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 32, paddingBottom: 10, gap: 6 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', minHeight: 44 },
  backLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 15 },
  title: { fontFamily: 'DMSans_700Bold', fontSize: 26, color: '#fff', letterSpacing: -0.5, paddingHorizontal: 4 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 16 },
});
