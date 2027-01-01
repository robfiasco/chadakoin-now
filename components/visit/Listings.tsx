import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/ThemeContext';
import { useReducedMotion } from '../../lib/useReducedMotion';
import type { IconName } from '../../lib/placeStyle';
import type { Placement } from '../../lib/placementRules';

// Visit tab listings. Standard places are rows inside one grouped
// container (ListingGroup + ListingRow); a Local Spotlight or paid
// Featured placement is an EnhancedCard. Both take the same expanded
// details as children, so nothing a free listing offers is held back.

const HAIRLINE = StyleSheet.hairlineWidth;
const OPEN_GREEN = '#34d399';
const GOLD = '#fbbf24';
const TILE = 40;
const ROW_PAD_X = 12;
export const DETAILS_INSET = ROW_PAD_X + TILE + 12;

function Chevron({ expanded }: { expanded: boolean }) {
  const reduce = useReducedMotion();
  const turn = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) { turn.setValue(expanded ? 1 : 0); return; }
    Animated.timing(turn, { toValue: expanded ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  }, [expanded, reduce, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Ionicons name="chevron-down" size={15} color="rgba(255,255,255,0.32)" />
    </Animated.View>
  );
}

export function OpenLabel() {
  return (
    <View style={s.open}>
      <View style={s.openDot} />
      <Text style={s.openText} maxFontSizeMultiplier={1.6}>OPEN</Text>
    </View>
  );
}

function IconTile({ icon, color, size = TILE }: { icon: IconName; color: string; size?: number }) {
  return (
    <View style={[s.tile, { width: size, height: size, borderRadius: size / 4, backgroundColor: `${color}1f` }]}>
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={color} />
    </View>
  );
}

function Meta({ address, open }: { address?: string; open: boolean }) {
  if (!address && !open) return null;
  return (
    <View style={s.meta}>
      {address ? <Text style={s.address} numberOfLines={2}>{address}</Text> : null}
      {open ? <OpenLabel /> : null}
    </View>
  );
}

const a11y = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join(', ');

// ─── Standard ──────────────────────────────────────────────────────

export function ListingGroup({ children }: { children: React.ReactNode }) {
  const rows = React.Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  return (
    <View style={s.group}>
      {rows.map((row, i) => (
        <React.Fragment key={(row as any).key ?? i}>
          {i > 0 ? <View style={s.separator} /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}

export function ListingRow({
  name, address, icon, color, open = false, initiallyExpanded = false, onExpand, children,
}: {
  name: string;
  address?: string;
  icon: IconName;
  color: string;
  open?: boolean;
  initiallyExpanded?: boolean;   // development previews only
  onExpand?: () => void;
  children?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const toggle = () => { if (!expanded) onExpand?.(); setExpanded(!expanded); };
  return (
    <View>
      <Pressable
        onPress={toggle}
        style={({ pressed }) => [s.row, pressed && s.pressed]}
        accessibilityRole="button"
        accessibilityLabel={a11y([name, address, open && 'open now'])}
        accessibilityState={{ expanded }}
        accessibilityHint={expanded ? 'Hides details' : 'Shows details'}
      >
        <IconTile icon={icon} color={color} />
        <View style={s.body}>
          <Text style={s.name}>{name}</Text>
          <Meta address={address} open={open} />
        </View>
        <Chevron expanded={expanded} />
      </Pressable>
      {expanded && children ? <View style={s.details}>{children}</View> : null}
    </View>
  );
}

// ─── Enhanced (Local Spotlight / paid Featured) ────────────────────

function PlacementBadge({ type }: { type: Placement['placementType'] }) {
  const { theme } = useTheme();
  if (type === 'spotlight') {
    return (
      <View style={[s.badge, { backgroundColor: `rgba(${theme.accRGB},0.12)` }]}>
        <Ionicons name="sparkles" size={10} color={theme.acc} />
        <Text style={[s.badgeText, { color: theme.acc }]} maxFontSizeMultiplier={1.6}>LOCAL SPOTLIGHT</Text>
      </View>
    );
  }
  return (
    <View style={s.badgeRow}>
      <View style={[s.badge, { backgroundColor: 'rgba(251,191,36,0.12)' }]}>
        <Ionicons name="star" size={9} color={GOLD} />
        <Text style={[s.badgeText, { color: GOLD }]} maxFontSizeMultiplier={1.6}>FEATURED</Text>
      </View>
      <Text style={s.sponsored} maxFontSizeMultiplier={1.6}>Sponsored</Text>
    </View>
  );
}

const PANEL = 96;

// Full-height panel on the card's left edge, clipped by the card's
// rounded corners. Fixed width so nothing shifts while the image loads;
// a failed or missing image becomes the category icon.
function PlacementImage({ placement, icon, color }: { placement: Placement; icon: IconName; color: string }) {
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const source = placement.devImage ?? (placement.imageUrl ? { uri: placement.imageUrl } : null);
  if (!source || failed) {
    return (
      <View style={[s.panel, s.panelCenter, { backgroundColor: `${color}1f` }]}>
        <Ionicons name={icon} size={34} color={color} />
      </View>
    );
  }
  const logo = placement.imageType === 'logo';
  return (
    <View style={[s.panel, logo && s.logoWrap]}>
      <Image
        source={source}
        style={logo ? s.logo : StyleSheet.absoluteFill}
        contentFit={logo ? 'contain' : 'cover'}
        transition={reduce ? 0 : 150}
        cachePolicy="memory-disk"
        onError={() => setFailed(true)}
        accessible={false}
      />
    </View>
  );
}

export function EnhancedCard({
  placement, name, address, description, icon, color, open = false, initiallyExpanded = false, onExpand, children,
}: {
  placement: Placement;
  name: string;
  address?: string;
  description?: string;
  icon: IconName;
  color: string;
  open?: boolean;
  initiallyExpanded?: boolean;   // development previews only
  onExpand?: () => void;
  children?: React.ReactNode;
}) {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const toggle = () => { if (!expanded) onExpand?.(); setExpanded(!expanded); };
  const featured = placement.placementType === 'featured';
  const border = featured ? 'rgba(251,191,36,0.2)' : `rgba(${theme.accRGB},0.2)`;
  const kind = featured ? 'Featured, sponsored listing' : 'Local Spotlight';

  return (
    <View style={[s.card, { borderColor: border }]}>
      <Pressable
        onPress={toggle}
        style={({ pressed }) => [s.cardRow, pressed && s.pressed]}
        accessibilityRole="button"
        accessibilityLabel={a11y([kind, name, address, open && 'open now', description])}
        accessibilityState={{ expanded }}
        accessibilityHint={expanded ? 'Hides details' : 'Shows details'}
      >
        <PlacementImage placement={placement} icon={icon} color={color} />
        <View style={s.cardContent}>
          <View style={s.body}>
            <PlacementBadge type={placement.placementType} />
            <Text style={[s.name, s.cardName]}>{name}</Text>
            <Meta address={address} open={open} />
            {description ? <Text style={s.cardDesc} numberOfLines={2}>{description}</Text> : null}
          </View>
          <View style={s.cardChevron}><Chevron expanded={expanded} /></View>
        </View>
      </Pressable>
      {expanded && children ? <View style={s.cardDetails}>{children}</View> : null}
    </View>
  );
}

const s = StyleSheet.create({
  group: {
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderRadius: 14,
    borderWidth: HAIRLINE,
    borderColor: 'rgba(148,163,184,0.16)',
    overflow: 'hidden',
    marginBottom: 6,
  },
  separator: { height: HAIRLINE, backgroundColor: 'rgba(148,163,184,0.16)', marginLeft: DETAILS_INSET },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    minHeight: 68, paddingVertical: 12, paddingLeft: ROW_PAD_X, paddingRight: 14,
  },
  pressed: { backgroundColor: 'rgba(255,255,255,0.03)' },
  tile: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  body: { flex: 1, minWidth: 0 },
  name: { fontFamily: 'Syne', fontSize: 16, lineHeight: 21, color: '#f1f5f9', letterSpacing: -0.1 },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 8, rowGap: 2, marginTop: 2 },
  address: { fontFamily: 'Outfit', fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.55)', flexShrink: 1 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  openDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: OPEN_GREEN },
  openText: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 0.6, color: OPEN_GREEN },
  details: { paddingLeft: DETAILS_INSET, paddingRight: 14, paddingBottom: 14, gap: 10 },

  card: {
    backgroundColor: 'rgba(15,23,42,0.7)',
    borderRadius: 16, borderWidth: 1,
    marginBottom: 8, overflow: 'hidden',
  },
  cardRow: { flexDirection: 'row', alignItems: 'stretch', minHeight: 104 },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, paddingLeft: 14 },
  cardName: { fontSize: 16.5, marginTop: 6 },
  cardDesc: { fontFamily: 'Outfit', fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.72)', marginTop: 5 },
  cardChevron: { paddingTop: 2 },
  cardDetails: {
    borderTopWidth: HAIRLINE, borderTopColor: 'rgba(148,163,184,0.16)',
    paddingHorizontal: 12, paddingTop: 12, paddingBottom: 14, gap: 10,
  },
  panel: { width: PANEL, alignSelf: 'stretch', overflow: 'hidden', backgroundColor: 'rgba(148,163,184,0.1)', flexShrink: 0 },
  panelCenter: { alignItems: 'center', justifyContent: 'center' },
  logoWrap: { backgroundColor: 'rgba(0,0,0,0.35)', borderRightWidth: HAIRLINE, borderRightColor: 'rgba(148,163,184,0.18)', alignItems: 'center', justifyContent: 'center' },
  logo: { width: PANEL - 20, height: PANEL - 20 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  badgeText: { fontFamily: 'Outfit', fontSize: 9.5, fontWeight: '700', letterSpacing: 0.8 },
  sponsored: { fontFamily: 'Outfit', fontSize: 11, color: 'rgba(255,255,255,0.5)' },
});
