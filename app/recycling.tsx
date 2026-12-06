import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Platform, RefreshControl, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemedBackground } from '../components/ThemedBackground';
import { dark } from '../lib/colors';
import { RecyclingWeek } from '../hooks/useCivicData';
import { useCivic } from '../lib/CivicDataContext';
import { getHolidayNotice, BPU_HOTLINE } from '../data/bpuHolidays';
import { getRecyclingSchedule } from '../lib/recyclingSchedule';
import { openLink } from '../lib/openLink';

const ACC     = '#34d399';
const ACC_RGB = '52,211,153';

// Color per material type — no emojis
function materialColor(material: string): string {
  const m = material.toLowerCase();
  if (m.includes('cardboard') || m.includes('boxboard')) return '#d97706'; // amber
  if (m.includes('plastic'))  return '#0891b2'; // cyan
  if (m.includes('metal') || m.includes('can')) return '#64748b'; // slate
  if (m.includes('paper'))    return '#16a34a'; // green
  if (m.includes('glass'))    return '#7c3aed'; // violet
  return ACC;
}

function materialIcon(material: string): keyof typeof Ionicons.glyphMap {
  const m = material.toLowerCase();
  if (m.includes('cardboard') || m.includes('boxboard')) return 'cube-outline';
  if (m.includes('plastic'))  return 'water-outline';
  if (m.includes('metal') || m.includes('can')) return 'ellipse-outline';
  if (m.includes('paper'))    return 'document-outline';
  if (m.includes('glass'))    return 'wine-outline';
  return 'refresh-outline';
}

const NOT_ACCEPTED: { icon: keyof typeof Ionicons.glyphMap; label: string; detail: string | null }[] = [
  { icon: 'bag-outline',          label: 'Plastic bags',                    detail: 'Drop off at grocery store bins' },
  { icon: 'pizza-outline',        label: 'Pizza boxes & waxed cartons',     detail: 'Grease-contaminated cardboard is trash' },
  { icon: 'cube-outline',         label: 'Styrofoam & foam packaging',      detail: null },
  { icon: 'restaurant-outline',   label: 'Food residue containers',         detail: 'Rinse before recycling' },
  { icon: 'apps-outline',         label: 'Buckets, pots, pans & toys',      detail: null },
  { icon: 'shirt-outline',        label: 'Laundry baskets & totes',         detail: 'No lids either' },
  { icon: 'medkit-outline',       label: 'Medical waste & syringes',        detail: null },
  { icon: 'git-branch-outline',   label: 'Garden hoses, hangers & brooms',  detail: null },
  { icon: 'archive-outline',      label: 'Bubblewrap & packing peanuts',    detail: null },
  { icon: 'document-outline',     label: 'Shredded paper',                  detail: 'Bag it and place in trash' },
  { icon: 'construct-outline',    label: 'Vinyl, PVC & furniture',          detail: null },
];

export default function RecyclingScreen() {
  const civic = useCivic();
  const { recycling } = civic;
  const [refreshing, setRefreshing] = useState(false);
  // Null outside a BPU holiday week, so the banner hides itself.
  const holidayNotice = getHolidayNotice(new Date(), getRecyclingSchedule().holidays);

  async function onRefresh() {
    setRefreshing(true);
    await civic.refresh();
    setRefreshing(false);
  }

  const glassWeb = Platform.OS === 'web'
    ? { backdropFilter: 'blur(30px)', WebkitBackdropFilter: 'blur(30px)' }
    : {};

  const allWeeks: Array<RecyclingWeek & { label: string; isThis: boolean }> = [
    recycling.thisWeek.startDate ? { ...recycling.thisWeek, label: 'THIS WEEK', isThis: true }  : null,
    recycling.nextWeek.startDate ? { ...recycling.nextWeek, label: 'NEXT WEEK', isThis: false } : null,
    ...recycling.upcomingWeeks.map(w => ({ ...w, label: '', isThis: false })),
  ].filter(Boolean) as Array<RecyclingWeek & { label: string; isThis: boolean }>;

  return (
    <ThemedBackground>
      <SafeAreaView edges={['top']} style={styles.header}>
        <Text style={styles.title}>Recycling</Text>
        <Text style={styles.subhead}>Jamestown pickup schedule</Text>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACC} colors={[ACC]} />
        }
      >
        <Text style={styles.sectionLabel}>SCHEDULE</Text>

        {recycling.calendarMissing ? (
          // No week found in the built-in calendar or the server's additions.
          // @ts-ignore
          <View style={[styles.scheduleCard, glassWeb, { padding: 20, gap: 10 }]}>
            <Text style={styles.missingTitle}>{new Date().getFullYear()} calendar not posted yet</Text>
            <Text style={styles.missingBody}>Check the BPU recycling calendar or call the garbage hotline for this week's material.</Text>
            <View style={styles.delayActions}>
              <TouchableOpacity onPress={() => openLink(getRecyclingSchedule().calendarUrl)} activeOpacity={0.75} style={[styles.delayAction, { borderColor: `rgba(${ACC_RGB},0.35)` }]}>
                <Ionicons name="calendar-outline" size={12} color={ACC} />
                <Text style={[styles.delayActionText, { color: ACC }]}>BPU recycling calendar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${BPU_HOTLINE.replace(/-/g, '')}`)} activeOpacity={0.75} style={[styles.delayAction, { borderColor: `rgba(${ACC_RGB},0.35)` }]}>
                <Ionicons name="call-outline" size={12} color={ACC} />
                <Text style={[styles.delayActionText, { color: ACC }]}>{BPU_HOTLINE}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // @ts-ignore
          <View style={[styles.scheduleCard, glassWeb]}>
            {allWeeks.map((week, i) => {
              const color = materialColor(week.material);
              const icon  = materialIcon(week.material);
              const pm    = week.material.match(/^(.+?)\s*\((.+)\)$/);
              const name   = pm ? pm[1].trim() : week.material;
              const detail = pm ? pm[2].trim() : '';

              return (
                <View
                  key={week.startDate || i}
                  style={[
                    styles.weekRow,
                    week.isThis && { backgroundColor: `${color}0d` },
                    i < allWeeks.length - 1 && { borderBottomWidth: 1, borderBottomColor: dark.border },
                  ]}
                >
                  {/* Left color stripe */}
                  <View style={[styles.stripe, { backgroundColor: week.isThis ? color : `${color}44` }]} />

                  {/* Date column */}
                  <View style={styles.weekDate}>
                    {week.label ? (
                      <Text style={[styles.weekLabel, { color: week.isThis ? color : `${color}70` }]}>
                        {week.label}
                      </Text>
                    ) : null}
                    <Text style={[styles.weekRange, { color: week.isThis ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.35)' }]}>
                      {week.dateRange || '—'}
                    </Text>
                  </View>

                  {/* Material column */}
                  <View style={styles.weekMaterial}>
                    <View style={[styles.iconWrap, { backgroundColor: `${color}18` }]}>
                      <Ionicons name={icon} size={16} color={week.isThis ? color : `${color}88`} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[
                        styles.materialName,
                        { color: week.isThis ? '#fff' : 'rgba(255,255,255,0.45)' },
                      ]}>
                        {name}
                      </Text>
                      {detail && week.isThis ? (
                        <Text style={styles.materialDetail}>{detail}</Text>
                      ) : null}
                      {week.note && week.isThis ? (
                        <Text style={[styles.materialDetail, { color: 'rgba(255,255,255,0.55)' }]}>
                          {week.note}
                        </Text>
                      ) : null}
                      {week.exclusions && week.isThis ? (
                        <View style={styles.exclusionRow}>
                          <Ionicons name="close-circle" size={13} color={`${color}cc`} />
                          <Text style={[styles.exclusions, { color: `${color}e6` }]}>{week.exclusions}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>HOLIDAY RULE</Text>
        {/* @ts-ignore */}
        <View style={[styles.infoCard, glassWeb]}>
          <Ionicons name="information-circle-outline" size={18} color={ACC} />
          <Text style={styles.infoText}>If a holiday falls on your pickup day, your pickup shifts to the next day — and every pickup after it that week shifts one day too. A Monday holiday means Monday pickup moves to Tuesday, Tuesday moves to Wednesday, and so on.</Text>
        </View>

        {holidayNotice && (
          <View style={styles.delayBanner}>
            <View style={styles.delayHeaderRow}>
              <Ionicons name="warning-outline" size={14} color="#f59e0b" />
              <View style={styles.delayBadge}>
                <Text style={styles.delayBadgeText}>{holidayNotice.badgeLabel}</Text>
              </View>
            </View>
            <Text style={styles.delayText}>{holidayNotice.text}</Text>
            <View style={styles.delayActions}>
              <TouchableOpacity onPress={() => openLink(getRecyclingSchedule().calendarUrl)} activeOpacity={0.75} style={styles.delayAction}>
                <Ionicons name="calendar-outline" size={12} color="#f59e0b" />
                <Text style={styles.delayActionText}>BPU collection calendar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${BPU_HOTLINE.replace(/-/g, '')}`)} activeOpacity={0.75} style={styles.delayAction}>
                <Ionicons name="call-outline" size={12} color="#f59e0b" />
                <Text style={styles.delayActionText}>{BPU_HOTLINE}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>RECYCLING CREDIT</Text>
        {/* @ts-ignore */}
        <View style={[styles.creditCard, glassWeb]}>
          <View style={styles.creditTop}>
            <View style={styles.creditIconWrap}>
              <Ionicons name="cash-outline" size={20} color="#4ade80" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.creditAmount}>$11 / month</Text>
              <Text style={styles.creditSub}>credit on your Solid Waste bill</Text>
            </View>
          </View>
          <Text style={styles.creditBody}>
            Recycle at least once per billing period using your assigned orange bin and BPU automatically applies the credit to your account. The RFID chip in your bin does the tracking — no sign-up needed.
          </Text>
          <View style={styles.creditNote}>
            <Ionicons name="alert-circle-outline" size={13} color="rgba(74,222,128,0.5)" />
            <Text style={styles.creditNoteText}>Only the assigned orange bin at your address earns the credit. Extra blue bins don't count.</Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>NOT ACCEPTED</Text>
        {/* @ts-ignore */}
        <View style={[styles.scheduleCard, glassWeb]}>
          {NOT_ACCEPTED.map((item, i) => (
            <View
              key={item.label}
              style={[
                styles.notAcceptedRow,
                i < NOT_ACCEPTED.length - 1 && { borderBottomWidth: 1, borderBottomColor: dark.border },
              ]}
            >
              <View style={styles.naIconWrap}>
                <Ionicons name={item.icon} size={14} color="rgba(255,255,255,0.3)" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.naLabel}>{item.label}</Text>
                {item.detail ? <Text style={styles.naDetail}>{item.detail}</Text> : null}
              </View>
              <Ionicons name="close-circle" size={14} color="rgba(251,113,133,0.4)" />
            </View>
          ))}
        </View>

        <Text style={styles.updatedLine}>
          {civic.lastUpdated
            ? `Updated ${new Date(civic.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'Loading…'}
        </Text>
      </ScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  missingTitle: { fontFamily: 'Syne', fontSize: 17, fontWeight: '700', color: '#fff' },
  missingBody: { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 19 },
  header:  { paddingHorizontal: 20, paddingBottom: 14, paddingTop: 40, zIndex: 10 },
  title:   { fontFamily: 'Syne', fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  subhead: { fontFamily: 'Outfit', fontSize: 11, marginTop: 4, letterSpacing: 1.5, textTransform: 'uppercase', color: ACC },
  content: { padding: 16, paddingTop: 4, paddingBottom: 32, gap: 0 },

  sectionLabel: {
    fontFamily: 'Outfit', fontSize: 9, fontWeight: '700', letterSpacing: 1.8,
    textTransform: 'uppercase', marginBottom: 8, marginTop: 4, paddingLeft: 2,
    color: `rgba(${ACC_RGB},0.45)`,
  },

  scheduleCard: {
    borderRadius: 18, borderWidth: 1,
    backgroundColor: dark.surface,
    borderColor: dark.border,
    overflow: 'hidden',
  },

  weekRow:  { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingRight: 16, gap: 12 },
  stripe:   { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  weekDate: { width: 76, gap: 3 },
  weekLabel:  { fontFamily: 'Outfit', fontSize: 8, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  weekRange:  { fontFamily: 'Outfit', fontSize: 11, fontWeight: '500', lineHeight: 15 },

  weekMaterial: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconWrap:     { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },

  materialName:    { fontFamily: 'Syne', fontSize: 14, fontWeight: '700', lineHeight: 19 },
  materialDetail:  { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2, lineHeight: 14 },
  // flex-start + more top margin so a wrapped exclusion list doesn't sit
  // vertically centred against its icon or crowd the line above it.
  exclusionRow:    { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 7 },
  exclusions:      { fontFamily: 'Outfit', fontSize: 12, lineHeight: 16, flex: 1 },

  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 16,
    borderRadius: 14, borderWidth: 1,
    backgroundColor: dark.surface, borderColor: dark.border,
  },
  infoText: { fontFamily: 'Outfit', flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 20 },

  delayBanner: {
    gap: 8, borderWidth: 1, borderRadius: 10,
    padding: 12, marginTop: 8,
    backgroundColor: 'rgba(245,158,11,0.1)', borderColor: 'rgba(245,158,11,0.25)',
  },
  delayHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  delayBadge: { backgroundColor: 'rgba(245,158,11,0.85)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  delayBadgeText: { fontFamily: 'Outfit', fontSize: 8, fontWeight: '700', letterSpacing: 0.9, color: '#1a1206' },
  delayText: { fontFamily: 'Outfit', fontSize: 12, color: '#f59e0b', lineHeight: 17 },
  delayActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  delayAction: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.35)', borderRadius: 7,
    paddingHorizontal: 9, paddingVertical: 6,
  },
  delayActionText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '600', color: '#f59e0b' },

  updatedLine: {
    fontFamily: 'Outfit', fontSize: 11, textAlign: 'center', marginTop: 28,
    color: `rgba(${ACC_RGB},0.3)`,
  },

  creditCard: {
    borderRadius: 18, borderWidth: 1, padding: 16, gap: 12,
    backgroundColor: 'rgba(74,222,128,0.06)', borderColor: 'rgba(74,222,128,0.2)',
  },
  creditTop:     { flexDirection: 'row', alignItems: 'center', gap: 12 },
  creditIconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(74,222,128,0.12)', alignItems: 'center', justifyContent: 'center' },
  creditAmount:  { fontFamily: 'Syne', fontSize: 20, fontWeight: '700', color: '#4ade80', lineHeight: 24 },
  creditSub:     { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(74,222,128,0.6)', marginTop: 1 },
  creditBody:    { fontFamily: 'Outfit', fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 20 },
  creditNote:    { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  creditNoteText: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.35)', flex: 1, lineHeight: 16 },

  notAcceptedRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, gap: 12 },
  naIconWrap: { width: 28, height: 28, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' },
  naLabel:  { fontFamily: 'Outfit', fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.6)', lineHeight: 18 },
  naDetail: { fontFamily: 'Outfit', fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 1, lineHeight: 14 },
});
