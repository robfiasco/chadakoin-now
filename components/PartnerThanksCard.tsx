import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { dark } from '../lib/colors';
import { openLink } from '../lib/openLink';
import { Partner } from '../lib/usePartnerSpotlight';

// Home "With thanks" card: one local source a week, text only. Built to the
// same standard as a paid placement so it doubles as a showcase, but tagged
// as a thank-you and kept out of the ad inventory.

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

export function PartnerThanksCard({ partner, onAdvertise }: { partner: Partner; onAdvertise: () => void }) {
  const rgb = hexToRgb(partner.accent);
  const host = partner.url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');

  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => openLink(partner.url)}
        accessibilityRole="link"
        accessibilityLabel={`${partner.name}. ${partner.credit} ${partner.cta}`}
        style={[s.card, { borderColor: `rgba(${rgb},0.28)` }, Platform.OS === 'web' ? webGlass : null]}
      >
        {/* Soft wash of the partner's accent from the top-left corner */}
        <LinearGradient
          pointerEvents="none"
          colors={[`rgba(${rgb},0.16)`, `rgba(${rgb},0.04)`, `rgba(${rgb},0)`]}
          locations={[0, 0.45, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={s.tagRow}>
          <Ionicons name="heart" size={10} color={partner.accent} />
          <Text style={[s.tag, { color: partner.accent }]}>THANK YOU</Text>
          <Text style={s.tagMeta}>· Local source this week</Text>
        </View>

        <Text style={s.name}>{partner.name}</Text>
        <Text style={s.kind}>{partner.kind}</Text>

        <View style={[s.rule, { backgroundColor: `rgba(${rgb},0.18)` }]} />

        <Text style={s.credit}>{partner.credit}</Text>

        <View style={s.footer}>
          <View style={[s.cta, { backgroundColor: `rgba(${rgb},0.12)`, borderColor: `rgba(${rgb},0.35)` }]}>
            <Text style={[s.ctaText, { color: partner.accent }]}>{partner.cta}</Text>
            <Ionicons name="arrow-forward" size={12} color={partner.accent} />
          </View>
          <Text style={s.host} numberOfLines={1}>{host}</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={onAdvertise} activeOpacity={0.6} style={s.advertise}>
        <Text style={s.advertiseText}>Your business could be here · <Text style={s.advertiseLink}>Advertise</Text></Text>
      </TouchableOpacity>
    </View>
  );
}

const webGlass = { backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' } as any;

const s = StyleSheet.create({
  card: {
    backgroundColor: dark.surface,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 12 },
  tag: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.6 },
  tagMeta: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '600', letterSpacing: 0.4, color: dark.text.subtle },
  name: { fontFamily: 'Editorial', fontSize: 22, lineHeight: 26, color: '#fff', letterSpacing: -0.3 },
  kind: { fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted, marginTop: 4 },
  rule: { height: 1, marginTop: 14, marginBottom: 14 },
  credit: { fontFamily: 'Outfit', fontSize: 13, lineHeight: 20, color: dark.text.primary },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16 },
  cta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
  },
  ctaText: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '700' },
  host: { flexShrink: 1, fontFamily: 'Outfit', fontSize: 11, color: dark.text.subtle },
  advertise: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 8 },
  advertiseText: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.28)' },
  advertiseLink: { fontWeight: '700', color: 'rgba(255,255,255,0.45)' },
});
