import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { dark } from '../lib/colors';

const ACC     = '#22d3ee';
const ACC_RGB = '34,211,238';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Body({ children }: { children: string }) {
  return <Text style={s.body}>{children}</Text>;
}

function Bullet({ children }: { children: string }) {
  return (
    <View style={s.bulletRow}>
      <Text style={s.bulletDot}>·</Text>
      <Text style={s.bulletText}>{children}</Text>
    </View>
  );
}

// Inside Settings it gets onBack and shows a back arrow; elsewhere it closes with an X.
export default function PrivacyPolicyScreen({ onClose, onBack }: { onClose?: () => void; onBack?: () => void }) {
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
            <Text style={s.title}>Privacy Policy</Text>
            <Text style={s.updated}>Last updated: December 26, 2026</Text>
          </View>
          {onClose && !onBack ? (
            <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={s.closeBtn} accessibilityRole="button" accessibilityLabel="Close" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={18} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          ) : null}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        <Body>
          I built Chadakoin Now. This explains what information the app and its website handle, and why.
        </Body>

        <Section title="Privacy at a glance">
          <Bullet>No accounts. You don't sign up, log in or create a profile.</Bullet>
          <Bullet>The app doesn't ask for your location, contacts, photos or microphone.</Bullet>
          <Bullet>No ad networks, no targeted ads and no tracking you across other apps or websites.</Bullet>
          <Bullet>The website (now.chadakoindigital.com) counts visits with privacy-friendly, cookieless analytics. The iPhone and Android apps don't include them.</Bullet>
          <Bullet>I don't sell or rent information about you.</Bullet>
        </Section>

        <Section title="Information collected">
          <Text style={s.body}>
            <Text style={s.bold}>What you choose to send. </Text>
            If you use the feedback or business inquiry form, I receive your message and, if you add it, your email address. The app version and platform (for example, iOS) are attached so I can track down bugs.
          </Text>
          <Text style={[s.body, { marginTop: 12 }]}>
            <Text style={s.bold}>Technical request data. </Text>
            Like any website or app, requests to my servers include basic metadata such as IP address, device or browser type and time. My hosting provider logs this, and the feedback form uses your IP address briefly to limit how many messages can be sent.
          </Text>
          <Text style={[s.body, { marginTop: 12 }]}>
            <Text style={s.bold}>Website analytics. </Text>
            On the website only, Vercel Web Analytics and Cloudflare Web Analytics record page views and general information like browser, device type, country and the page that referred you. Neither uses cookies or builds a profile of you across sites.
          </Text>
          <Text style={[s.body, { marginTop: 12 }]}>
            <Text style={s.bold}>Radio. </Text>
            When you press play on CDIR, the app connects to my radio server (radio.chadakoindigital.com). Like any streaming server, it logs the connection (IP address, time) to count listeners. Stopping playback ends the connection.
          </Text>
        </Section>

        <Section title="How information is used">
          <Bullet>Feedback and inquiries: to read and reply to you. I won't add you to a mailing list.</Bullet>
          <Bullet>Request data: to run the service, prevent abuse and fix problems.</Bullet>
          <Bullet>Website analytics: to see how many people visit and which pages are useful.</Bullet>
        </Section>

        <Section title="Third-party service providers">
          <Bullet>Vercel hosts the app's server and the website, and provides Web Analytics on the website.</Bullet>
          <Bullet>Cloudflare provides Web Analytics on the website.</Bullet>
          <Bullet>Resend delivers feedback and inquiry messages to my email. Messages aren't stored in a database by the app.</Bullet>
          <Bullet>Apple Weather provides the forecast through my server. The app asks for Jamestown's forecast, not yours, and never sends your location.</Bullet>
          <Bullet>News, events, sports and business information come from public sources (for example jamestownny.gov, jamestownnybpu.gov, wrfalp.com and wgrz.com). Most requests go through my server, so those sources see my server rather than you. Images, and some scores (ESPN), load directly from the source, which sees your IP address the way any website would.</Bullet>
          <Bullet>Tapping "Directions" opens your maps app with the destination address. What happens there is between you and that app.</Bullet>
        </Section>

        <Section title="Local device preferences">
          <Body>
            Some settings are saved on your device so the app remembers them: your color theme, whether you've seen the walkthrough, reminder choices and similar preferences. They stay on your device and aren't sent to me. Deleting the app, or clearing site data on the web, removes them.
          </Body>
        </Section>

        <Section title="Advertising and sponsorships">
          <Body>
            Some spots in the app are sponsored by local businesses. They're placed by hand, clearly labeled, and shown the same way to everyone. Sponsors receive no information about you. Editor's Picks are my own recommendations and are never for sale.
          </Body>
        </Section>

        <Section title="Platform permissions">
          <Text style={s.body}>
            <Text style={s.bold}>Notifications (iPhone and Android). </Text>
            Only if you turn on recycling or parking reminders. They're scheduled on your device; no push service or account is involved.
          </Text>
          <Text style={[s.body, { marginTop: 12 }]}>
            <Text style={s.bold}>Internet. </Text>
            To load news, events and weather, and to stream CDIR.
          </Text>
          <Text style={[s.body, { marginTop: 12 }]}>
            <Text style={s.bold}>RECORD_AUDIO (Android). </Text>
            This appears in the Android manifest because the audio library the app uses for playback includes it. The app doesn't record audio and never accesses your microphone.
          </Text>
        </Section>

        <Section title="Children's privacy">
          <Body>
            The app is for general audiences. I don't knowingly collect information from children under 13.
          </Body>
        </Section>

        <Section title="Changes to this policy">
          <Body>
            If what the app collects changes, I'll update this policy and the date at the top before the change ships.
          </Body>
        </Section>

        <Section title="Contact information">
          <Body>Questions? Email rob@chadakoindigital.com or use Send feedback in Settings.</Body>
        </Section>

        <Text style={s.footer}>
          Built by Rob Fiasco · Chadakoin Digital · Jamestown, NY
        </Text>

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
