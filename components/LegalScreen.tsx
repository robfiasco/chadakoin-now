import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { dark } from '../lib/colors';
import { LEGAL_FOOTER, type Block, type LegalDoc } from '../lib/legal';

const ACC     = '#22d3ee';
const ACC_RGB = '34,211,238';

function BlockView({ block, first }: { block: Block; first: boolean }) {
  if ('bullets' in block) {
    return (
      <View style={!first && { marginTop: 10 }}>
        {block.bullets.map((b, i) => (
          <View key={i} style={s.bulletRow}>
            <Text style={s.bulletDot}>·</Text>
            <Text style={s.bulletText}>
              {typeof b === 'string' ? b : <><Text style={s.bold}>{b.label} </Text>{b.text}</>}
            </Text>
          </View>
        ))}
      </View>
    );
  }
  return (
    <Text style={[s.body, !first && { marginTop: 12 }]}>
      {block.label ? <Text style={s.bold}>{block.label} </Text> : null}
      {block.p}
    </Text>
  );
}

// Renders a document from lib/legal.ts. Inside Settings it gets onBack and
// shows a back arrow; elsewhere it closes with an X.
export function LegalScreen({ doc, onClose, onBack }: { doc: LegalDoc; onClose?: () => void; onBack?: () => void }) {
  return (
    <View style={s.container}>
      <SafeAreaView edges={['top']} style={s.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={s.backBtn} accessibilityRole="button" accessibilityLabel="Back to Settings" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="chevron-back" size={20} color={ACC} />
            <Text style={s.backLabel}>Settings</Text>
          </TouchableOpacity>
        )}
        <View style={s.headerRow}>
          <View>
            <Text style={s.title} accessibilityRole="header">{doc.title}</Text>
            <Text style={s.updated}>Last updated: {doc.updated}</Text>
          </View>
          {onClose && !onBack ? (
            <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={s.closeBtn} accessibilityRole="button" accessibilityLabel="Close" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={18} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          ) : null}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.body}>{doc.intro}</Text>
        {doc.sections.map(section => (
          <View key={section.title} style={s.section}>
            <Text style={s.sectionTitle} accessibilityRole="header">{section.title}</Text>
            {section.blocks.map((block, i) => <BlockView key={i} block={block} first={i === 0} />)}
          </View>
        ))}
        <Text style={s.footer}>{LEGAL_FOOTER}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.bg },

  header: { paddingHorizontal: 20, paddingBottom: 16, paddingTop: 40, borderBottomWidth: 1, borderBottomColor: dark.border },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', minHeight: 44, marginBottom: 4 },
  backLabel: { fontFamily: 'DMSans_600SemiBold', fontSize: 15, color: ACC },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { fontFamily: 'Syne', fontSize: 24, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  updated: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, marginTop: 4, letterSpacing: 0.5 },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
    marginTop: 4,
  },

  content: { padding: 20, paddingBottom: 48, gap: 4 },

  section: { marginTop: 24 },
  sectionTitle: {
    fontFamily: 'Syne', fontSize: 15, fontWeight: '700', color: ACC,
    letterSpacing: -0.2, marginBottom: 10,
  },

  body: { fontFamily: 'Outfit', fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 22 },
  bold: { fontFamily: 'Outfit', fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.85)' },

  bulletRow: { flexDirection: 'row', gap: 10, marginBottom: 8, alignItems: 'flex-start' },
  bulletDot: { fontFamily: 'Outfit', fontSize: 14, color: `rgba(${ACC_RGB},0.5)`, lineHeight: 22, width: 10, textAlign: 'center' },
  bulletText: { fontFamily: 'Outfit', fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 22, flex: 1 },

  footer: {
    fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted,
    textAlign: 'center', marginTop: 36, lineHeight: 18,
  },
});
