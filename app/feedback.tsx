import React, { useRef, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { APP_VERSION } from '../lib/version';
import { Ionicons } from '@expo/vector-icons';
import { dark } from '../lib/colors';
import { apiUrl } from '../lib/api';
import { useHideTabBar } from '../lib/AppChrome';

const ACC     = '#22d3ee';
const ACC_RGB = '34,211,238';
const MAX_LEN = 1500;
// The counter only shows once the message gets close to the limit.
const COUNTER_AT = 200;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormType = { key: string; label: string; placeholder: string };

// Keys are what /api/feedback receives. The old keys (general, bug,
// suggestion, correction, business, event, team) must keep working: older
// installed builds still send them.
const GENERAL_TYPES: FormType[] = [
  { key: 'general',    label: 'General feedback',              placeholder: "What's on your mind?" },
  { key: 'bug',        label: 'Report a problem',              placeholder: 'What happened, and which screen were you on?' },
  { key: 'suggestion', label: 'Suggest an improvement',        placeholder: 'What would you like to see in the app?' },
  { key: 'correction', label: 'Report incorrect information',  placeholder: "Which business or event? What's wrong, and what should it be?" },
];

const BUSINESS_TYPES: FormType[] = [
  { key: 'advertise',      label: 'Advertise or sponsor',          placeholder: 'Which placement interests you, and for how long?' },
  { key: 'business',       label: 'Feature my business',           placeholder: "Tell me about your business and what you'd like to know about Featured placement." },
  { key: 'event',          label: 'Promote an event',              placeholder: "What's the event, and when is it?" },
  { key: 'story',          label: 'Submit a business story',       placeholder: 'What story would you like to tell about your business?' },
  { key: 'team',           label: 'Sports / team sponsorship',     placeholder: "Which team or league, and what would you like to know?" },
  { key: 'listing_update', label: 'Update my business information', placeholder: 'Which business, and what should change (hours, address, links)?' },
  { key: 'business_other', label: 'Other business inquiry',        placeholder: 'How can I help?' },
];

const BUSINESS_KEYS = new Set(BUSINESS_TYPES.map(t => t.key));

type Status = 'idle' | 'sending' | 'sent' | 'error';

function errorMessage(status: number | null): string {
  if (status === 429) return "You've sent several messages in a short time. Please try again in about 15 minutes.";
  if (status === 400) return 'Something in the form needs a fix. Check your email address and try again.';
  return "That didn't go through. Check your connection and try again in a minute, or email rob@chadakoindigital.com.";
}

export default function FeedbackScreen({
  onClose,
  initialType = 'general',
  initialMessage = '',
}: {
  onClose: () => void;
  initialType?: string;
  initialMessage?: string;
}) {
  // A business type (from Settings, the rate card, Home, Events, Sports or
  // Visit) opens the business inquiry form; anything else is general feedback.
  const isBusiness = BUSINESS_KEYS.has(initialType);
  const types = isBusiness ? BUSINESS_TYPES : GENERAL_TYPES;
  const startType = types.some(t => t.key === initialType) ? initialType : types[0].key;

  const [formType, setFormType] = useState(startType);
  const [message, setMessage]   = useState(initialMessage);
  const [replyTo, setReplyTo]   = useState('');
  const [status, setStatus]     = useState<Status>('idle');
  const [error, setError]       = useState('');
  const sendingRef = useRef(false);
  useHideTabBar();

  const remaining = MAX_LEN - message.length;
  const email = replyTo.trim();
  const emailInvalid = email.length > 0 && !EMAIL_RE.test(email);
  const canSend = message.trim().length > 0 && !emailInvalid && status !== 'sending';
  const current = types.find(t => t.key === formType) ?? types[0];
  const title = isBusiness ? 'Business inquiry' : 'Send feedback';

  async function handleSubmit() {
    // The ref blocks a double tap before the 'sending' state re-renders.
    if (!canSend || sendingRef.current) return;
    sendingRef.current = true;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch(apiUrl('/api/feedback'), {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type:       formType,
          message:    message.trim(),
          replyTo:    email || null,
          appVersion: `${APP_VERSION}-${Platform.OS}`,
          timestamp:  new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        setError(errorMessage(res.status));
        setStatus('error');
        return;
      }
      setStatus('sent');
      setMessage('');
      setReplyTo('');
    } catch {
      setError(errorMessage(null));
      setStatus('error');
    } finally {
      sendingRef.current = false;
    }
  }

  const header = (
    <SafeAreaView edges={['top']} style={s.header}>
      <View style={s.headerRow}>
        <Text style={s.title} accessibilityRole="header">{title}</Text>
        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.7}
          style={s.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={18} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  if (status === 'sent') {
    return (
      <View style={s.container}>
        {header}
        <View style={s.sentWrap}>
          <View style={s.sentCard} accessibilityLiveRegion="polite">
            <View style={s.sentIconWrap}>
              <Ionicons name="checkmark" size={28} color="#34d399" />
            </View>
            <Text style={s.sentTitle}>Thanks — it's on its way.</Text>
            <Text style={s.sentBody}>
              Your message went straight to my inbox. If you added an email, I'll reply there.
            </Text>
            <TouchableOpacity onPress={() => setStatus('idle')} activeOpacity={0.7} style={s.sentResetBtn} accessibilityRole="button">
              <Text style={s.sentReset}>Send another</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {header}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          <Text style={s.intro}>
            {isBusiness
              ? "Tell me about your business and what you're interested in. I'll reply by email."
              : 'Found something wrong or have an idea? Let me know.'}
          </Text>

          {/* 1. Type */}
          <Text style={s.fieldLabel} nativeID="typeLabel">{isBusiness ? 'Inquiry type' : 'Feedback type'}</Text>
          <View style={s.chips} accessibilityRole="radiogroup" accessibilityLabelledBy="typeLabel">
            {types.map(t => {
              const active = t.key === formType;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setFormType(t.key)}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active, selected: active }}
                  style={[s.chip, active && s.chipActive]}
                >
                  {active && <Ionicons name="checkmark" size={14} color={ACC} />}
                  <Text style={[s.chipLabel, active && s.chipLabelActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 2. Message */}
          <View style={s.fieldHeader}>
            <Text style={s.fieldLabel} nativeID="messageLabel">Your message</Text>
            {remaining <= COUNTER_AT && (
              <Text style={[s.charCount, remaining < 50 && { color: '#fbbf24' }]}>{remaining} characters left</Text>
            )}
          </View>
          <TextInput
            style={s.textarea}
            multiline
            numberOfLines={6}
            value={message}
            onChangeText={t => setMessage(t.slice(0, MAX_LEN))}
            placeholder={current.placeholder}
            placeholderTextColor="rgba(255,255,255,0.4)"
            textAlignVertical="top"
            accessibilityLabelledBy="messageLabel"
            accessibilityLabel="Your message"
          />

          {/* 3. Email */}
          <View style={s.fieldHeader}>
            <Text style={s.fieldLabel} nativeID="emailLabel">
              Email <Text style={s.fieldLabelOptional}>(optional)</Text>
            </Text>
          </View>
          <TextInput
            style={[s.input, emailInvalid && s.inputInvalid]}
            value={replyTo}
            onChangeText={setReplyTo}
            placeholder="you@example.com"
            placeholderTextColor="rgba(255,255,255,0.4)"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            accessibilityLabelledBy="emailLabel"
            accessibilityLabel="Email, optional"
          />
          <Text style={[s.inputNote, emailInvalid && { color: '#fda4af' }]}>
            {emailInvalid ? 'That email address looks incomplete.' : 'Only used to respond to your message.'}
          </Text>

          {status === 'error' && (
            <View style={s.errorCard} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle-outline" size={16} color="#fb7185" />
              <Text style={s.errorText}>{error}</Text>
            </View>
          )}

          {/* 4. Send */}
          <TouchableOpacity
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSend, busy: status === 'sending' }}
            style={[s.submitBtn, !canSend && s.submitBtnDisabled]}
          >
            <Text style={s.submitText}>
              {status === 'sending' ? 'Sending…' : isBusiness ? 'Send inquiry' : 'Send feedback'}
            </Text>
            {status !== 'sending' && <Ionicons name="send" size={15} color="#060e18" />}
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.bg },

  header: { paddingHorizontal: 20, paddingBottom: 14, paddingTop: 34, borderBottomWidth: 1, borderBottomColor: dark.border },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: 'Syne', fontSize: 24, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  content: { padding: 20, paddingBottom: 48, gap: 4 },

  intro: { fontFamily: 'Outfit', fontSize: 15, color: dark.text.primary, lineHeight: 22, marginBottom: 18 },

  fieldLabel: { fontFamily: 'Outfit', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', color: dark.text.muted, marginBottom: 8 },
  fieldLabelOptional: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, fontWeight: '400', textTransform: 'none', letterSpacing: 0 },
  fieldHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 0, marginTop: 18 },
  charCount: { fontFamily: 'Outfit', fontSize: 11, color: dark.text.muted, marginBottom: 8 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    minHeight: 40, paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: dark.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 20,
  },
  chipActive: { backgroundColor: `rgba(${ACC_RGB},0.12)`, borderColor: ACC, borderWidth: 2 },
  chipLabel: { fontFamily: 'Outfit', fontSize: 14, color: dark.text.primary },
  chipLabelActive: { color: '#fff', fontWeight: '600' },

  textarea: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: 'Outfit', fontSize: 15, color: '#fff',
    lineHeight: 22, minHeight: 130,
  },

  input: {
    backgroundColor: dark.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13,
    fontFamily: 'Outfit', fontSize: 15, color: '#fff',
  },
  inputInvalid: { borderColor: '#fb7185' },
  inputNote: { fontFamily: 'Outfit', fontSize: 12, color: dark.text.muted, marginTop: 6, lineHeight: 16 },

  errorCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: 'rgba(251,113,133,0.08)', borderWidth: 1,
    borderColor: 'rgba(251,113,133,0.3)', borderRadius: 12,
    padding: 12, marginTop: 14,
  },
  errorText: { fontFamily: 'Outfit', fontSize: 13, color: '#fda4af', lineHeight: 19, flex: 1 },

  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: ACC, borderRadius: 14, minHeight: 52,
    marginTop: 22,
  },
  submitBtnDisabled: { opacity: 0.4 },
  submitText: { fontFamily: 'Syne', fontSize: 15, fontWeight: '700', color: '#060e18' },

  // Sent state
  sentWrap: { flex: 1, padding: 20, justifyContent: 'center' },
  sentCard: {
    backgroundColor: 'rgba(52,211,153,0.06)', borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.25)', borderRadius: 20,
    padding: 32, alignItems: 'center',
  },
  sentIconWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(52,211,153,0.1)', borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.35)', alignItems: 'center', justifyContent: 'center',
    marginBottom: 20,
  },
  sentTitle: { fontFamily: 'Syne', fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3, marginBottom: 8 },
  sentBody: { fontFamily: 'Outfit', fontSize: 14, color: dark.text.primary, lineHeight: 21, textAlign: 'center' },
  sentResetBtn: { marginTop: 20, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  sentReset: { fontFamily: 'Outfit', fontSize: 14, fontWeight: '700', color: ACC },
});
