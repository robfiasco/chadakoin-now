import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/ThemeContext';
import { dark } from '../lib/colors';
import {
  FEATURED_FLAT_MONTHLY,
  FEATURED_ANNUAL_PRICE, FEATURED_ANNUAL_NOTE, FEATURED_WAITLIST_NOTE, FEATURED_SCARCITY_NOTE,
  PAYMENT_OPTIONS_NOTE,
} from '../lib/adPricing';

// Sample photo for the preview: the downtown art alley, already bundled for the
// walkthrough (native) with a small copy for the web, and not a real business.
const SAMPLE_PHOTO = Platform.OS === 'web' ? { uri: '/featured-sample.jpg' } : require('../assets/alley.jpg');

// Paid visibility, stated plainly. Editor's Picks are separate and never for sale.
const INCLUDES = [
  { icon: 'star-outline' as const,                text: 'Paid visibility in Visit, clearly labeled Featured' },
  { icon: 'eye-outline' as const,                 text: 'Shown every time someone opens Visit, alongside the other Featured partners. The top spot rotates hourly.' },
  { icon: 'card-outline' as const,                text: 'Your listing card with photo, description & direct links' },
  { icon: 'calendar-outline' as const,            text: 'Monthly: cancel anytime. Annual: paid up front for 12 months.' },
  { icon: 'ribbon-outline' as const,              text: "Separate from Editor's Picks, which are never for sale" },
  { icon: 'people-outline' as const,              text: FEATURED_SCARCITY_NOTE },
];

export function FeatureYourBusiness({
  onContact,
  onViewRateCard,
  defaultExpanded = false,
}: {
  onContact?: () => void;
  onViewRateCard?: () => void;
  defaultExpanded?: boolean;
}) {
  const { theme } = useTheme();
  const acc = theme.acc;
  const accRGB = theme.accRGB;
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <View style={[s.container, { borderColor: `rgba(${accRGB},0.18)`, backgroundColor: `rgba(${accRGB},0.04)` }]}>

      {/* ── Collapsed header row ── */}
      <TouchableOpacity onPress={() => setExpanded(e => !e)} activeOpacity={0.8} style={s.collapseRow}>
        <View style={[s.badge, { backgroundColor: `rgba(${accRGB},0.1)`, borderColor: `rgba(${accRGB},0.2)`, marginBottom: 0 }]}>
          <Ionicons name="sparkles" size={10} color={acc} />
          <Text style={[s.badgeText, { color: acc }]}>FEATURED PLACEMENT</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color="rgba(255,255,255,0.3)" />
      </TouchableOpacity>

      {!expanded && (
        <Text style={[s.collapsedHint, { color: dark.text.muted }]}>
          Reach locals and visitors where they're already looking. Tap to learn more.
        </Text>
      )}

      {expanded && <>
      <Text style={s.headline}>
        Reach locals and visitors{'\n'}where they're already looking.
      </Text>

      {/* ── Mock listing preview ── */}
      <Text style={[s.subLabel, { color: dark.text.muted }]}>WHAT IT LOOKS LIKE</Text>
      <View style={s.mockCard}>
        {/* Mock image header */}
        <View style={s.mockImg}>
          {/* Example photo; the business supplies its own */}
          <Image source={SAMPLE_PHOTO} style={s.mockPhoto} resizeMode="cover" accessibilityLabel="Example photo. Your own photo goes here." />
          <View style={s.mockPhotoShade} />
          <View style={s.mockPhotoTag}>
            <Ionicons name="image-outline" size={11} color="#fff" />
            <Text style={s.mockPhotoTagText}>Your photo here</Text>
          </View>
          <View style={s.mockBadgeRow}>
            <View style={s.mockCatPill}>
              <Text style={s.mockCatText}>CATEGORY</Text>
            </View>
            <View style={[s.mockOpenPill, { backgroundColor: 'rgba(52,211,153,0.15)', borderColor: 'rgba(52,211,153,0.3)' }]}>
              <View style={[s.mockOpenDot, { backgroundColor: '#34d399' }]} />
              <Text style={[s.mockOpenText, { color: '#34d399' }]}>OPEN NOW</Text>
            </View>
          </View>
          <View style={[s.mockFeaturedPill, { backgroundColor: `rgba(${accRGB},0.15)`, borderColor: `rgba(${accRGB},0.3)` }]}>
            <Ionicons name="star" size={8} color={acc} />
            <Text style={[s.mockFeaturedText, { color: acc }]}>FEATURED</Text>
          </View>
        </View>

        {/* Mock body */}
        <View style={s.mockBody}>
          <Text style={s.mockName}>Your Business Here</Text>
          <View style={s.mockAddrRow}>
            <Ionicons name="location-outline" size={10} color="rgba(255,255,255,0.3)" />
            <Text style={s.mockAddr}>Your address, Jamestown</Text>
          </View>
          <View style={s.mockDivider} />
          <Text style={s.mockQuote}>A short description of what makes your place worth a visit.</Text>
          <View style={s.mockDivider} />
          <View style={s.mockLinks}>
            <TouchableOpacity activeOpacity={0.7} style={[s.mockLinkBtn, { borderColor: `rgba(${accRGB},0.2)` }]}>
              <Ionicons name="globe-outline" size={11} color={`rgba(${accRGB},0.6)`} />
              <Text style={[s.mockLinkText, { color: `rgba(${accRGB},0.6)` }]}>Website</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} style={[s.mockLinkBtn, { borderColor: `rgba(${accRGB},0.2)` }]}>
              <Ionicons name="navigate-outline" size={11} color={`rgba(${accRGB},0.6)`} />
              <Text style={[s.mockLinkText, { color: `rgba(${accRGB},0.6)` }]}>Directions</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ── What's included ── */}
      <Text style={[s.subLabel, { color: dark.text.muted, marginTop: 16 }]}>WHAT'S INCLUDED</Text>
      <View style={[s.includesList, { borderColor: `rgba(${accRGB},0.1)` }]}>
        {INCLUDES.map((item, i) => (
          <View key={i}>
            {i > 0 && <View style={[s.includesDivider, { backgroundColor: `rgba(${accRGB},0.07)` }]} />}
            <View style={s.includesRow}>
              <View style={[s.includesIcon, { backgroundColor: `rgba(${accRGB},0.08)` }]}>
                <Ionicons name={item.icon} size={13} color={`rgba(${accRGB},0.6)`} />
              </View>
              <Text style={s.includesText}>{item.text}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* ── Pricing — straight, year-round, no seasonal tiers ── */}
      <View style={[s.pricingBlock, { borderColor: `rgba(${accRGB},0.12)`, backgroundColor: `rgba(${accRGB},0.05)` }]}>
        <Text style={[s.pricingMain, { color: acc }]}>${FEATURED_FLAT_MONTHLY}<Text style={s.pricingPer}>/mo</Text></Text>
        <View style={[s.pricingDivider, { backgroundColor: `rgba(${accRGB},0.1)` }]} />
        <View style={s.annualRow}>
          <Text style={[s.annualPrice, { color: acc }]}>${FEATURED_ANNUAL_PRICE}<Text style={s.annualPer}>/yr</Text></Text>
          <Text style={s.annualNote}>{FEATURED_ANNUAL_NOTE}</Text>
        </View>
      </View>

      {/* ── Primary CTA ── */}
      <TouchableOpacity
        onPress={onContact}
        activeOpacity={0.85}
        style={[s.ctaBtn, { backgroundColor: acc }]}
      >
        <Text style={s.ctaBtnText}>Get featured</Text>
        <Ionicons name="arrow-forward" size={14} color="#000" />
      </TouchableOpacity>

      {/* ── Waitlist note ── */}
      <Text style={[s.waitlistNote, { color: dark.text.muted }]}>
        {FEATURED_WAITLIST_NOTE}
      </Text>
      <Text style={[s.waitlistNote, { color: dark.text.muted, marginTop: 4 }]}>
        {PAYMENT_OPTIONS_NOTE}
      </Text>

      {onViewRateCard && (
        <TouchableOpacity onPress={onViewRateCard} activeOpacity={0.7} style={{ marginTop: 14, alignItems: 'center' }}>
          <Text style={[s.rateCardLink, { color: acc }]}>Advertising & sponsorship rates →</Text>
        </TouchableOpacity>
      )}

      <View style={[s.addonsDivider, { backgroundColor: `rgba(${accRGB},0.1)` }]} />

      {/* ── Secondary CTA ── */}
      <View style={s.secondaryCta}>
        <Text style={[s.secondaryCtaLabel, { color: dark.text.muted }]}>Not ready for a featured slot?</Text>
        <TouchableOpacity
          onPress={onContact}
          activeOpacity={0.75}
          style={[s.secondaryCtaPill, { borderColor: `rgba(${accRGB},0.25)`, backgroundColor: `rgba(${accRGB},0.08)` }]}
        >
          <Text style={[s.secondaryCtaLink, { color: acc }]}>Boost an event, add your story, or update your profile</Text>
          <Ionicons name="arrow-forward" size={12} color={acc} />
        </TouchableOpacity>
      </View>
      </>}

    </View>
  );
}

const s = StyleSheet.create({
  container: {
    borderWidth: 1, borderRadius: 18,
    padding: 18, gap: 0,
    overflow: 'hidden',
  },
  collapseRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  collapsedHint: { fontFamily: 'Outfit', fontSize: 12, lineHeight: 18, marginBottom: 4 },

  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderRadius: 20,
    marginBottom: 12,
  },
  badgeText: { fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  headline: {
    fontFamily: 'DMSans_700Bold', fontSize: 18,
    color: '#fff', lineHeight: 26, letterSpacing: -0.3,
    marginBottom: 16,
  },
  subLabel: {
    fontFamily: 'Outfit', fontSize: 9, fontWeight: '700',
    letterSpacing: 1.5, textTransform: 'uppercase',
    marginBottom: 8,
  },

  // ── Mock card ──
  mockCard: {
    borderRadius: 14, overflow: 'hidden',
    borderWidth: 1, borderColor: dark.border,
    backgroundColor: dark.surface,
  },
  mockImg: {
    height: 120, backgroundColor: '#1a2332',
    position: 'relative', justifyContent: 'flex-end',
  },
  mockPhoto: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  // Keeps the badges readable over a bright photo
  mockPhotoShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  mockPhotoTag: {
    position: 'absolute', bottom: 8, right: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  mockPhotoTagText: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '600', color: '#fff', letterSpacing: 0.3 },
  mockBadgeRow: {
    position: 'absolute', top: 8, left: 10,
    flexDirection: 'row', gap: 5,
  },
  mockCatPill: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3,
  },
  mockCatText: {
    fontFamily: 'Outfit', fontSize: 7, fontWeight: '700',
    letterSpacing: 0.8, color: 'rgba(255,255,255,0.5)',
  },
  mockOpenPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3,
  },
  mockOpenDot: { width: 4, height: 4, borderRadius: 2 },
  mockOpenText: { fontFamily: 'Outfit', fontSize: 7, fontWeight: '700', letterSpacing: 0.8 },
  mockFeaturedPill: {
    position: 'absolute', top: 8, right: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3,
  },
  mockFeaturedText: { fontFamily: 'Outfit', fontSize: 7, fontWeight: '700', letterSpacing: 0.8 },

  mockBody: { padding: 12, gap: 8 },
  mockName: { fontFamily: 'DMSans_700Bold', fontSize: 15, color: '#fff', letterSpacing: -0.2 },
  mockAddrRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mockAddr: { fontFamily: 'Outfit', fontSize: 10, color: dark.text.muted },
  mockDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 2 },
  mockQuote: { fontFamily: 'Outfit', fontSize: 10, fontStyle: 'italic', color: dark.text.muted, lineHeight: 15 },
  mockLinks: { flexDirection: 'row', gap: 8 },
  mockLinkBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1, borderRadius: 7,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  mockLinkText: { fontFamily: 'Outfit', fontSize: 10, fontWeight: '700' },

  // ── Includes ──
  includesList: {
    borderWidth: 1, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.02)',
    overflow: 'hidden',
  },
  includesDivider: { height: 1, marginHorizontal: 14 },
  includesRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  includesIcon: {
    width: 30, height: 30, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
  },
  includesText: {
    fontFamily: 'Outfit', fontSize: 13,
    color: 'rgba(255,255,255,0.7)', flex: 1,
  },

  // ── Pricing ──
  pricingBlock: {
    borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 14, alignItems: 'center', gap: 4,
  },
  pricingMain: { fontFamily: 'Syne', fontSize: 32, fontWeight: '700', letterSpacing: -1 },
  pricingPer:  { fontFamily: 'Outfit', fontSize: 14, fontWeight: '400', letterSpacing: 0 },
  pricingDivider: { height: 1, width: '100%', marginVertical: 8 },
  annualRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, justifyContent: 'center', flexWrap: 'wrap' },
  annualPrice: { fontFamily: 'Syne', fontSize: 16, fontWeight: '700' },
  annualPer: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '400' },
  annualNote: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted },

  // ── Button ──
  ctaBtn: {
    marginTop: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 46, borderRadius: 12,
  },
  ctaBtnText: { fontFamily: 'Syne', fontSize: 14, fontWeight: '700', color: '#000' },

  waitlistNote: { fontFamily: 'Outfit', fontSize: 11, textAlign: 'center', lineHeight: 17, marginTop: 10 },
  rateCardLink: { fontFamily: 'Outfit', fontSize: 12, fontWeight: '700' },

  addonsDivider: { height: 1, marginVertical: 20 },

  // ── Secondary CTA ──
  secondaryCta: { marginTop: 14, alignItems: 'center', gap: 8 },
  secondaryCtaLabel: { fontFamily: 'Outfit', fontSize: 11 },
  secondaryCtaPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 9,
  },
  secondaryCtaLink:  { fontFamily: 'Outfit', fontSize: 12, fontWeight: '700' },
});
