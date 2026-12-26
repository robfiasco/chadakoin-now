import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/ThemeContext';
import { dark } from '../../lib/colors';
import { FeatureYourBusiness } from '../FeatureYourBusiness';
import {
  FOUNDING_ANNUAL_PRICE, FEATURED_SLOTS, FEATURED_FLAT_MONTHLY, FEATURED_ANNUAL_PRICE,
  HOME_SPONSOR_MONTHLY, HOME_SPONSOR_ANNUAL, EVENT_BOOST_PRICES, FEATURED_EVENT_SLOTS,
  EXTENDED_PROFILE_PRICE, BUSINESS_STORY_PRICE, BUSINESS_STORY_CAP_NOTE,
} from '../../lib/adPricing';
import { SettingsSubpage, subpageText } from './SettingsSubpage';

type Inquire = (type: string, message: string) => void;

// Every offering, priced from lib/adPricing.ts so this page, the rate card
// and the in-tab ads can't disagree. The Sports team slot has no published
// price, so none is shown.
const OFFERINGS = [
  {
    title: 'Founding Featured', price: `$${FOUNDING_ANNUAL_PRICE}/yr prepaid`,
    note: `First ${FEATURED_SLOTS} partners, Visit list only. Founders add-ons available.`,
    type: 'business', message: `I'm interested in Founding Featured ($${FOUNDING_ANNUAL_PRICE}/yr, first ${FEATURED_SLOTS} partners). `,
  },
  {
    title: 'Featured placement in Visit', price: `$${FEATURED_FLAT_MONTHLY}/mo or $${FEATURED_ANNUAL_PRICE}/yr`,
    note: 'Opens once the Founding spots are placed.',
    type: 'business', message: `I'd like to reserve a Featured slot on Visit ($${FEATURED_FLAT_MONTHLY}/mo or $${FEATURED_ANNUAL_PRICE}/yr). `,
  },
  {
    title: 'Home "Presented by"', price: `$${HOME_SPONSOR_MONTHLY}/mo or $${HOME_SPONSOR_ANNUAL.toLocaleString('en-US')}/yr`,
    note: 'One sponsor at a time on the Home screen.',
    type: 'advertise', message: `I'm interested in the Home "Presented by" sponsor slot ($${HOME_SPONSOR_MONTHLY}/mo or $${HOME_SPONSOR_ANNUAL}/yr). `,
  },
  {
    title: 'Events Featured', price: EVENT_BOOST_PRICES.join(' or '),
    note: `Up to ${FEATURED_EVENT_SLOTS} at the top of Events.`,
    type: 'event', message: "I'd like to feature an upcoming event on Events. ",
  },
  {
    title: 'Extended Profile', price: EXTENDED_PROFILE_PRICE,
    note: 'For businesses already on the Visit list.',
    type: 'business', message: `I'd like to add Extended Profile (${EXTENDED_PROFILE_PRICE}) to my Visit listing. `,
  },
  {
    title: 'Business Story', price: BUSINESS_STORY_PRICE,
    note: BUSINESS_STORY_CAP_NOTE,
    type: 'story', message: `I'd like to book a Business Story (${BUSINESS_STORY_PRICE}). `,
  },
  {
    title: 'Sports featured team', price: 'Ask for details',
    note: 'The sponsor spot on the Sports tab.',
    type: 'team', message: "I'd like to reserve the Featured Team slot on Sports. ",
  },
];

export function BusinessScreen({ onBack, onInquire, onRateCard }: {
  onBack: () => void; onInquire: Inquire; onRateCard: () => void;
}) {
  const { theme } = useTheme();
  return (
    <SettingsSubpage title="For local businesses" onBack={onBack}>
      <Text style={subpageText.body}>
        Ways to put your business in front of people using the app. Paid placements are always labeled, and Editor's Picks are never for sale.
      </Text>

      <FeatureYourBusiness
        defaultExpanded
        onContact={() => onInquire('business', '')}
        onViewRateCard={onRateCard}
      />

      <Text style={s.heading} accessibilityRole="header">All placements</Text>
      <View style={s.card}>
        {OFFERINGS.map((o, i) => (
          <View key={o.title}>
            {i > 0 && <View style={s.divider} />}
            <TouchableOpacity
              style={s.row}
              activeOpacity={0.7}
              onPress={() => onInquire(o.type, o.message)}
              accessibilityRole="button"
              accessibilityLabel={`${o.title}, ${o.price}. Ask about this placement`}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.rowTitle}>{o.title}</Text>
                <Text style={[s.rowPrice, { color: theme.acc }]}>{o.price}</Text>
                <Text style={s.rowNote}>{o.note}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={dark.text.muted} />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={s.card}>
        <TouchableOpacity style={s.row} activeOpacity={0.7} onPress={onRateCard} accessibilityRole="button">
          <Ionicons name="pricetags-outline" size={18} color={theme.acc} />
          <Text style={[s.rowTitle, { flex: 1 }]}>Advertising & sponsorship rates</Text>
          <Ionicons name="chevron-forward" size={16} color={dark.text.muted} />
        </TouchableOpacity>
        <View style={s.divider} />
        <TouchableOpacity style={s.row} activeOpacity={0.7} onPress={() => onInquire('listing_update', '')} accessibilityRole="button">
          <Ionicons name="create-outline" size={18} color={theme.acc} />
          <Text style={[s.rowTitle, { flex: 1 }]}>Update my business information</Text>
          <Ionicons name="chevron-forward" size={16} color={dark.text.muted} />
        </TouchableOpacity>
        <View style={s.divider} />
        <TouchableOpacity style={s.row} activeOpacity={0.7} onPress={() => onInquire('business_other', '')} accessibilityRole="button">
          <Ionicons name="mail-outline" size={18} color={theme.acc} />
          <Text style={[s.rowTitle, { flex: 1 }]}>Other business inquiry</Text>
          <Ionicons name="chevron-forward" size={16} color={dark.text.muted} />
        </TouchableOpacity>
      </View>
    </SettingsSubpage>
  );
}

const s = StyleSheet.create({
  heading: { fontFamily: 'DMSans_700Bold', fontSize: 17, color: dark.text.primary, marginTop: 8 },
  card: { borderRadius: 14, overflow: 'hidden', backgroundColor: dark.surface },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.12)', marginLeft: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 52 },
  rowTitle: { fontFamily: 'Outfit', fontSize: 15, color: dark.text.primary },
  rowPrice: { fontFamily: 'DMSans_600SemiBold', fontSize: 13 },
  rowNote: { fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted, lineHeight: 16 },
});
