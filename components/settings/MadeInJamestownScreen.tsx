import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/ThemeContext';
import { openLink } from '../../lib/openLink';
import { SettingsSubpage, subpageText } from './SettingsSubpage';

export function MadeInJamestownScreen({ onBack }: { onBack: () => void }) {
  const { theme } = useTheme();
  return (
    <SettingsSubpage title="Made in Jamestown" onBack={onBack}>
      <Text style={subpageText.body}>
        I built Chadakoin Now to make it easier to keep up with our city. Local information shouldn't be scattered across a dozen websites and social media accounts.
      </Text>
      <Text style={subpageText.body}>
        Whether you live here or you're just visiting, this is one free place to discover what's happening in Jamestown and support the community.
      </Text>
      <Text style={[subpageText.muted, s.signature]}>— Rob Fiasco, Chadakoin Digital</Text>
      <TouchableOpacity
        onPress={() => openLink('https://chadakoindigital.com/')}
        activeOpacity={0.7}
        style={s.link}
        accessibilityRole="link"
      >
        <Text style={[s.linkText, { color: theme.acc }]}>About Chadakoin Digital</Text>
        <Ionicons name="open-outline" size={14} color={theme.acc} />
      </TouchableOpacity>
    </SettingsSubpage>
  );
}

const s = StyleSheet.create({
  signature: { fontStyle: 'italic' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  linkText: { fontFamily: 'DMSans_600SemiBold', fontSize: 14 },
});
