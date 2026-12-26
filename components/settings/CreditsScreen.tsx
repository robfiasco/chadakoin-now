import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { dark } from '../../lib/colors';
import { SettingsSubpage, subpageText } from './SettingsSubpage';

// Every source here is one the app actually reads (hooks/useCivicData.ts
// FEEDS, api/*.js). Keep it in step when a feed is added or dropped. This
// supplements in-context attribution; it doesn't replace it (Apple Weather
// stays on the Home weather card).
const GROUPS: { title: string; items: string[] }[] = [
  { title: 'Local news', items: ['WRFA-LP', 'WGRZ', 'WNY News Now', 'WJTN', 'City of Jamestown news'] },
  { title: 'City and municipal information', items: ['City of Jamestown, including meeting calendar and public works updates', 'Jamestown Board of Public Utilities (BPU)', 'Chautauqua County'] },
  { title: 'Weather', items: ['Apple Weather', 'National Weather Service'] },
  { title: 'Sports', items: ['NHL (Buffalo Sabres)', 'MLB Stats API', 'ESPN', 'JCC Jayhawks'] },
  { title: 'Events', items: ['City of Jamestown calendar', 'Reg Lenna Center for the Arts', 'Fenton History Center', 'myCHQ', 'Events added by Chadakoin Now'] },
  { title: 'Community and cultural resources', items: ['Prendergast Library', 'Robert H. Jackson Center', 'NYS Historic Newspapers (Old Jamestown stories)', 'Live On Tape Delay podcast', 'CDIR, a living archive of recorded music from Jamestown and the surrounding area'] },
  { title: 'Other data providers', items: ['U.S. Energy Information Administration (gas prices)'] },
];

export function CreditsScreen({ onBack }: { onBack: () => void }) {
  return (
    <SettingsSubpage title="Data sources & credits" onBack={onBack}>
      <Text style={subpageText.muted}>
        Chadakoin Now brings together public information from these sources. Listing a source doesn't mean it endorses or partners with the app. If information conflicts, the original source is the official version.
      </Text>
      {GROUPS.map(g => (
        <View key={g.title} style={s.group}>
          <Text style={subpageText.heading} accessibilityRole="header">{g.title}</Text>
          {g.items.map(item => (
            <Text key={item} style={s.item}>{item}</Text>
          ))}
        </View>
      ))}
    </SettingsSubpage>
  );
}

const s = StyleSheet.create({
  group: { gap: 4, paddingTop: 14, borderTopWidth: 1, borderTopColor: dark.border },
  item: { fontFamily: 'Outfit', fontSize: 14, color: dark.text.primary, lineHeight: 21 },
});
