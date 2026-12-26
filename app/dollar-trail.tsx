import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemedBackground } from '../components/ThemedBackground';
import { dark } from '../lib/colors';

type IoniconName = keyof typeof Ionicons.glyphMap;

const GREEN = '#34d399';
const BLUE  = '#22d3ee';
const AMBER = '#fbbf24';

// Copy rules: these stops are an illustrative scenario, not documented
// transactions. No multiplier, dollar-impact or "stays in Jamestown" claims
// unless a source and its method are added alongside them.

type Stop = {
  name: string;
  icon: IoniconName;
  action: string;
  detail: string;
};

// How money can keep circulating locally.
const STOPS: Stop[] = [
  {
    name: 'BioDome Project',
    icon: 'flower-outline',
    action: 'You buy a Chautauqua Lake mug on Pine Street',
    detail: 'Part of what you spend helps an independent shop stay open, and the mug may have been designed by a local artist.',
  },
  {
    name: 'Brazil Lounge / Labyrinth',
    icon: 'musical-notes-outline',
    action: 'The shop owner meets friends for a drink',
    detail: 'Some of that money becomes wages and tips for people who work here.',
  },
  {
    name: 'Jamestown Public Market',
    icon: 'nutrition-outline',
    action: 'A bartender shops the market on Saturday',
    detail: 'Buying from local growers sends some of it to Chautauqua County farms.',
  },
  {
    name: 'Chautauqua County farms',
    icon: 'leaf-outline',
    action: 'A farmer buys supplies nearby',
    detail: 'When local businesses buy from each other, the same money can keep moving around the area.',
  },
];

const BENEFITS: { icon: IoniconName; text: string }[] = [
  { icon: 'briefcase-outline', text: 'Supports local employment' },
  { icon: 'storefront-outline', text: 'Helps independent businesses thrive' },
  { icon: 'trending-up-outline', text: 'Can help strengthen the local economy' },
];

const glassWeb: any = Platform.OS === 'web'
  ? { backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }
  : {};

export default function DollarTrailScreen({ onClose, onExploreVisit }: { onClose: () => void; onExploreVisit?: () => void }) {
  return (
    <ThemedBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={s.backBtn} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={20} color={BLUE} />
            <Text style={s.backLabel}>Back</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.eyebrow}>The Dollar Trail</Text>
          <Text style={s.headline}>See how local spending goes further.</Text>
          <Text style={s.subhead}>
            When you spend money at a local business, some of that money can continue circulating throughout our community.
          </Text>

          {/* 1. Circulation */}
          <Text style={s.sectionHeading}>How money moves around town</Text>
          <Text style={s.note}>An example scenario, not real transactions.</Text>

          <View style={s.trail}>
            {STOPS.map((stop, i) => {
              const isLast = i === STOPS.length - 1;
              return (
                <View key={stop.name} style={s.stopRow}>
                  <View style={s.stopLeft}>
                    <View style={[s.stopDot, { backgroundColor: GREEN }]}>
                      <Ionicons name={stop.icon} size={13} color="#060e18" />
                    </View>
                    {!isLast && <View style={s.connector} />}
                  </View>
                  <View style={s.stopBody}>
                    <Text style={[s.stopName, { color: GREEN }]}>{stop.name}</Text>
                    <Text style={s.stopAction}>{stop.action}</Text>
                    <Text style={s.stopDetail}>{stop.detail}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* 2. Tourism: a separate idea, not the same dollar's journey */}
          {/* @ts-ignore */}
          <View style={[s.tourismCard, glassWeb]}>
            <View style={s.tourismTitleRow}>
              <View style={[s.stopDot, { backgroundColor: BLUE }]}>
                <Ionicons name="mic-outline" size={13} color="#060e18" />
              </View>
              <Text style={s.sectionHeadingInline}>Visitors bring new money in</Text>
            </View>
            <Text style={s.stopDetail}>
              When someone drives in for the National Comedy Center, their tickets, meals and hotel stay bring new spending into the community. Local businesses can then spend some of it here too.
            </Text>
          </View>

          {/* Benefits */}
          <Text style={s.sectionHeading}>Why it matters</Text>
          <View style={s.benefits}>
            {BENEFITS.map(b => (
              <View key={b.text} style={s.benefitRow}>
                <Ionicons name={b.icon} size={16} color={AMBER} />
                <Text style={s.benefitText}>{b.text}</Text>
              </View>
            ))}
          </View>

          {onExploreVisit && (
            <TouchableOpacity onPress={onExploreVisit} activeOpacity={0.85} style={s.cta} accessibilityRole="button">
              <Text style={s.ctaText}>Explore local businesses in Visit</Text>
              <Ionicons name="arrow-forward" size={15} color="#060e18" />
            </TouchableOpacity>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: dark.border,
  },
  backBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 4, paddingRight: 8,
  },
  backLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 14, color: BLUE },

  scroll: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 20 },

  eyebrow: {
    fontFamily: 'Outfit', fontSize: 11, fontWeight: '700',
    color: BLUE, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10,
  },
  headline: {
    fontFamily: 'Editorial', fontSize: 32, color: '#e2e8f0',
    lineHeight: 38, marginBottom: 14,
  },
  subhead: {
    fontFamily: 'Outfit', fontSize: 14, color: dark.text.muted,
    lineHeight: 21, marginBottom: 28,
  },

  sectionHeading: { fontFamily: 'DMSans_700Bold', fontSize: 17, color: dark.text.primary, marginBottom: 4 },
  sectionHeadingInline: { fontFamily: 'DMSans_700Bold', fontSize: 16, color: dark.text.primary, flexShrink: 1 },
  note: { fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted, marginBottom: 16 },

  trail: { marginBottom: 24 },

  stopRow: { flexDirection: 'row', gap: 14, marginBottom: 0 },

  stopLeft: { alignItems: 'center', width: 28 },
  stopDot: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  connector: { flex: 1, width: 2, backgroundColor: dark.border, minHeight: 20, marginVertical: 4 },

  stopBody: { flex: 1, paddingBottom: 18, gap: 3 },
  stopName: { fontFamily: 'DMSans_700Bold', fontSize: 13 },
  stopAction: {
    fontFamily: 'DMSans_500Medium', fontSize: 13,
    color: dark.text.primary, lineHeight: 18,
  },
  stopDetail: {
    fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted, lineHeight: 18,
  },

  tourismCard: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: dark.border,
    borderRadius: 14, padding: 16, gap: 10, marginBottom: 28,
  },
  tourismTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  benefits: { gap: 10, marginTop: 8 },
  cta: {
    marginTop: 28, minHeight: 48, borderRadius: 14, backgroundColor: GREEN,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16,
  },
  ctaText: { fontFamily: 'DMSans_700Bold', fontSize: 15, color: '#060e18' },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  benefitText: { fontFamily: 'Outfit', fontSize: 14, color: dark.text.primary },
});
