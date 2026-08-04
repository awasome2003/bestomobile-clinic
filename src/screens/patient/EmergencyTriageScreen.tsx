/**
 * EmergencyTriageScreen
 * ─────────────────────────────────────────────────────────────────
 * Mobile patient-facing triage flow for urgent help.
 *
 * Phases:
 *   1. triage   — Connection type pick, symptom chips, pain selector,
 *                 free-form notes. Submits via portalApi.createEmergency.
 *   2. waiting  — Pulsing visual, elapsed timer, "Cancel request" CTA.
 *                 Listens for `emergency:accepted` over socket; when the
 *                 doctor picks up, auto-routes:
 *                   - type='video' → VideoCall modal
 *                   - type='chat'  → SessionChat modal
 *   3. ended    — Either patient cancelled or session ended/cancelled
 *                 server-side.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, ScrollView, StyleSheet, TouchableOpacity,
  Animated, Easing, Alert, StatusBar, BackHandler,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { KeyboardAwareView } from '../../components/layout/KeyboardAwareView';
import { Text, Button, TextInput, Card } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { emergencyApi } from '../../api/emergency.api';
import { usePatientStore } from '../../store/patient.store';
import {
  onEmergencyLifecycle, offEmergencyLifecycle,
  type EmergencyLifecycleType, type EmergencyLifecyclePayload,
} from '../../api/socket';
import type { EmergencySession } from '../../types/models';
import type { ModalParamList, RootStackParamList } from '../../types/navigation';
import { stripDrPrefix } from '../../utils/doctorName';

type Nav = NativeStackNavigationProp<RootStackParamList & ModalParamList>;
type ConnectionType = 'video' | 'chat';
type Phase = 'triage' | 'waiting' | 'ended';

const SYMPTOM_CHIPS = [
  { key: 'severe_pain',  label: 'Severe pain',          icon: 'flash-alert' },
  { key: 'bleeding',     label: 'Bleeding',             icon: 'water' },
  { key: 'swelling',     label: 'Swelling',             icon: 'circle-double' },
  { key: 'trauma',       label: 'Trauma / injury',      icon: 'bandage' },
  { key: 'chest_pain',   label: 'Chest pain',           icon: 'heart-pulse' },
  { key: 'breathing',    label: 'Difficulty breathing', icon: 'lungs' },
  { key: 'abscess',      label: 'Dental abscess',       icon: 'tooth' },
  { key: 'allergy',      label: 'Allergic reaction',    icon: 'allergy' },
  { key: 'fever',        label: 'High fever',           icon: 'thermometer-alert' },
  { key: 'dizziness',    label: 'Dizziness',            icon: 'rotate-3d-variant' },
];

const CONNECTION_TYPES: Array<{
  key: ConnectionType; title: string; hint: string; icon: string;
}> = [
  { key: 'video', title: 'Live video',  hint: 'Face-to-face urgent consult', icon: 'video' },
  { key: 'chat',  title: 'Secure chat', hint: 'Type with the on-call doctor', icon: 'message-text' },
];

function painLabel(level: number): string {
  if (level === 0) return 'No pain';
  if (level <= 2) return 'Mild';
  if (level <= 4) return 'Moderate';
  if (level <= 6) return 'Marked';
  if (level <= 8) return 'Severe';
  return 'Unbearable';
}

function painColorKey(level: number): 'success' | 'warning' | 'error' {
  if (level <= 3) return 'success';
  if (level <= 6) return 'warning';
  return 'error';
}

function formatElapsed(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function EmergencyTriageScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  // ── Form state ──
  const [phase, setPhase] = useState<Phase>('triage');
  const [type, setType] = useState<ConnectionType>('video');
  const [symptoms, setSymptoms] = useState<Set<string>>(new Set());
  const [pain, setPain] = useState<number>(5);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ── Waiting state ──
  const [session, setSession] = useState<EmergencySession | null>(null);
  const [waitStartedAt, setWaitStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [cancelling, setCancelling] = useState(false);

  // ── Animations ──
  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;

  // Tick elapsed timer
  useEffect(() => {
    if (phase !== 'waiting' || !waitStartedAt) return;
    setElapsed(Date.now() - waitStartedAt);
    const interval = setInterval(() => setElapsed(Date.now() - waitStartedAt), 1000);
    return () => clearInterval(interval);
  }, [phase, waitStartedAt]);

  // Pulse + breathe animations during waiting
  useEffect(() => {
    if (phase !== 'waiting') {
      pulse1.stopAnimation();
      pulse2.stopAnimation();
      breathe.stopAnimation();
      return;
    }
    const ring = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 2400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      );
    const breath = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    const r1 = ring(pulse1, 0);
    const r2 = ring(pulse2, 1200);
    r1.start(); r2.start(); breath.start();
    return () => { r1.stop(); r2.stop(); breath.stop(); };
  }, [phase, pulse1, pulse2, breathe]);

  // ── Socket: route on doctor accept / dismiss on cancel ──
  useEffect(() => {
    if (phase !== 'waiting' || !session?._id) return;
    const handler = (event: EmergencyLifecycleType, payload: EmergencyLifecyclePayload) => {
      if (payload.sessionId !== session._id) return;
      if (event === 'emergency:accepted') {
        const sessionType = (payload.type ?? type) as ConnectionType;
        const videoSessionId = payload.videoSessionId;
        if (sessionType === 'video' && videoSessionId) {
          navigation.replace('VideoCall', { sessionId: videoSessionId });
        } else if (sessionType === 'chat') {
          navigation.replace('SessionChat', {
            sessionId: videoSessionId ?? session._id,
            title: payload.doctor?.name ? `Dr. ${stripDrPrefix(payload.doctor.name)}` : 'On-call doctor',
            subtitle: 'Emergency chat · live',
            avatar: payload.doctor?.avatar,
            role: 'patient',
          });
        } else if (videoSessionId) {
          navigation.replace('VideoCall', { sessionId: videoSessionId });
        }
      } else if (event === 'emergency:cancelled' || event === 'emergency:ended') {
        setPhase('ended');
      }
    };
    onEmergencyLifecycle(handler);
    return () => offEmergencyLifecycle(handler);
  }, [phase, session, type, navigation]);

  // ── Computed ──
  const composedReason = useMemo(() => {
    const parts: string[] = [];
    if (symptoms.size) parts.push(`Symptoms: ${Array.from(symptoms).join(', ')}`);
    parts.push(`Pain: ${pain}/10 (${painLabel(pain)})`);
    if (notes.trim()) parts.push(`Notes: ${notes.trim()}`);
    return parts.join(' · ');
  }, [symptoms, pain, notes]);

  const canSubmit = !!activePatientId && !submitting && (symptoms.size > 0 || notes.trim().length > 0);

  // ── Handlers ──
  const toggleSymptom = (key: string) => {
    setSymptoms((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!activePatientId) {
      Alert.alert('No patient selected', 'Please select a patient profile first.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await portalApi.createEmergency(activePatientId, {
        type, reason: composedReason || undefined,
      });
      const created = (res as any)?.data as EmergencySession;
      if (!created?._id) throw new Error('Server returned an empty response');
      setSession(created);
      setWaitStartedAt(Date.now());
      setPhase('waiting');
    } catch (err: any) {
      Alert.alert('Could not send request', err?.message || 'Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = useCallback(async () => {
    if (!session?._id) return;
    setCancelling(true);
    try {
      await emergencyApi.cancel(session._id, { reason: 'Cancelled by patient' });
      setPhase('ended');
    } catch (err: any) {
      Alert.alert('Could not cancel', err?.message || 'Please try again.');
    } finally {
      setCancelling(false);
    }
  }, [session]);

  const confirmCancel = useCallback(() => {
    Alert.alert(
      'Cancel emergency request?',
      'Your clinic will stop searching for an available doctor.',
      [
        { text: 'Keep waiting', style: 'cancel' },
        { text: 'Cancel request', style: 'destructive', onPress: handleCancel },
      ],
    );
  }, [handleCancel]);

  // Block hardware back during waiting
  useEffect(() => {
    if (phase !== 'waiting') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmCancel(); return true;
    });
    return () => sub.remove();
  }, [phase, confirmCancel]);

  const handleClose = () => {
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PatientApp', { screen: 'HomeTab' } as any);
  };

  // ── Render ──
  if (phase === 'waiting') return renderWaiting();
  if (phase === 'ended') return renderEnded();
  return renderTriage();

  // ════════════════════════════════════════════════════════════
  // TRIAGE
  // ════════════════════════════════════════════════════════════
  function renderTriage() {
    return (
      <SafeScreen>
        <StatusBar barStyle="light-content" />
        <KeyboardAwareView>
          <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Hero */}
            <LinearGradient
              colors={['#7F1D1D', '#B91C1C', '#EF4444']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View style={styles.heroTopRow}>
                <TouchableOpacity onPress={handleClose} style={styles.heroIconBtn} hitSlop={8}>
                  <MaterialCommunityIcons name="close" size={22} color="#fff" />
                </TouchableOpacity>
                <View style={styles.heroBadge}>
                  <View style={styles.heroBadgeDot} />
                  <Text variant="caption" color="#FECACA" style={{ fontWeight: '700' }}>URGENT CARE</Text>
                </View>
                <View style={{ width: 40 }} />
              </View>
              <View style={{ alignItems: 'center', marginTop: 16 }}>
                <View style={styles.heroIcon}>
                  <MaterialCommunityIcons name="medical-bag" size={36} color="#fff" />
                </View>
                <Text variant="h2" color="#fff" style={{ marginTop: 12, textAlign: 'center' }}>
                  Get help right now
                </Text>
                <Text variant="body" color="#FECACA" style={{ marginTop: 6, textAlign: 'center', maxWidth: 320 }}>
                  Tell us what's happening. The first available doctor at your clinic will pick up within minutes.
                </Text>
              </View>
            </LinearGradient>

            <View style={{ paddingHorizontal: 20, marginTop: -28 }}>
              {/* Connection type */}
              <AnimatedSection delay={0}>
                <Card style={{ ...styles.card, padding: 16 }}>
                  <SectionLabel step="01" title="How do you want to connect?" hint="You can switch later only by ending and re-submitting." />
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                    {CONNECTION_TYPES.map((opt) => {
                      const active = type === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          activeOpacity={0.85}
                          onPress={() => setType(opt.key)}
                          style={[styles.typeBtn, {
                            borderColor: active ? colors.error : colors.border,
                            backgroundColor: active ? colors.errorLight : colors.surface,
                          }]}
                        >
                          <View style={[styles.typeIcon, { backgroundColor: active ? colors.error : colors.backgroundTertiary }]}>
                            <MaterialCommunityIcons name={opt.icon} size={22} color={active ? '#fff' : colors.textSecondary} />
                          </View>
                          <Text variant="label" color={active ? colors.error : colors.textPrimary} style={{ marginTop: 8, fontWeight: '700' }}>
                            {opt.title}
                          </Text>
                          <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2, textAlign: 'center' }}>
                            {opt.hint}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </Card>
              </AnimatedSection>

              {/* Symptoms */}
              <AnimatedSection delay={100}>
                <Card style={{ ...styles.card, padding: 16 }}>
                  <SectionLabel step="02" title="What are you feeling?" hint={`Tap all that apply${symptoms.size ? ` · ${symptoms.size} selected` : ''}`} />
                  <View style={styles.chipsWrap}>
                    {SYMPTOM_CHIPS.map((chip) => {
                      const active = symptoms.has(chip.label);
                      return (
                        <TouchableOpacity
                          key={chip.key}
                          activeOpacity={0.85}
                          onPress={() => toggleSymptom(chip.label)}
                          style={[styles.chip, {
                            borderColor: active ? colors.error : colors.border,
                            backgroundColor: active ? colors.error : colors.surface,
                          }]}
                        >
                          <MaterialCommunityIcons name={chip.icon} size={16} color={active ? '#fff' : colors.textSecondary} style={{ marginRight: 6 }} />
                          <Text variant="caption" color={active ? '#fff' : colors.textPrimary} style={{ fontWeight: '600' }}>
                            {chip.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </Card>
              </AnimatedSection>

              {/* Pain */}
              <AnimatedSection delay={200}>
                <Card style={{ ...styles.card, padding: 16 }}>
                  <SectionLabel step="03" title="Pain level" hint="0 = none · 10 = unbearable" />
                  <View style={styles.painHeader}>
                    <View style={[styles.painBadge, { backgroundColor: (colors as any)[`${painColorKey(pain)}Light`] }]}>
                      <Text variant="h1" color={(colors as any)[painColorKey(pain)]} style={{ fontSize: 28 }}>{pain}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text variant="label" style={{ fontWeight: '700' }}>{painLabel(pain)}</Text>
                      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                        How intense is the pain right now?
                      </Text>
                    </View>
                  </View>
                  <View style={styles.painGrid}>
                    {Array.from({ length: 11 }, (_, i) => i).map((n) => {
                      const active = pain === n;
                      const ck = painColorKey(n);
                      return (
                        <TouchableOpacity
                          key={n}
                          activeOpacity={0.8}
                          onPress={() => setPain(n)}
                          style={[styles.painCell, {
                            backgroundColor: active ? (colors as any)[ck] : colors.backgroundTertiary,
                            borderColor: active ? (colors as any)[ck] : colors.border,
                          }]}
                        >
                          <Text variant="label" color={active ? '#fff' : colors.textSecondary} style={{ fontWeight: '700' }}>{n}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </Card>
              </AnimatedSection>

              {/* Notes */}
              <AnimatedSection delay={300}>
                <Card style={{ ...styles.card, padding: 16 }}>
                  <SectionLabel step="04" title="Anything else the doctor should know?" hint="Optional · Mention recent meds, allergies, or what you were doing when it started." />
                  <TextInput
                    placeholder="e.g. Started about 30 minutes ago after eating something cold..."
                    value={notes}
                    onChangeText={(t) => setNotes(t.slice(0, 500))}
                    multiline
                    numberOfLines={4}
                    style={{ height: 120, textAlignVertical: 'top', marginTop: 8 }}
                  />
                  <Text variant="caption" color={colors.textTertiary} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
                    {notes.length}/500
                  </Text>
                </Card>
              </AnimatedSection>

              {/* Disclaimer */}
              <AnimatedSection delay={400}>
                <View style={[styles.disclaimer, { backgroundColor: colors.warningLight, borderRadius: r.lg }]}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colors.warning} />
                  <Text variant="caption" color={colors.warning} style={{ flex: 1, marginLeft: 8 }}>
                    If this is a life-threatening emergency, call your local emergency number immediately.
                  </Text>
                </View>
              </AnimatedSection>
            </View>
          </ScrollView>

          {/* Sticky CTA */}
          <View style={[styles.ctaBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
            <Button
              title={submitting ? 'Sending request…' : 'Request emergency care'}
              onPress={handleSubmit}
              disabled={!canSubmit}
              loading={submitting}
              fullWidth
              style={{ borderRadius: r.full, backgroundColor: colors.error }}
              leftIcon={<MaterialCommunityIcons name="bell-ring" size={18} color="#fff" />}
            />
          </View>
        </KeyboardAwareView>
      </SafeScreen>
    );
  }

  // ════════════════════════════════════════════════════════════
  // WAITING
  // ════════════════════════════════════════════════════════════
  function renderWaiting() {
    const ringStyle = (anim: Animated.Value) => ({
      transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.8] }) }],
      opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
    });
    const breatheStyle = {
      transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
    };

    return (
      <View style={{ flex: 1 }}>
        <StatusBar barStyle="light-content" />
        <LinearGradient
          colors={['#7F1D1D', '#991B1B', '#0B0B14']}
          style={styles.waitingRoot}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        >
          <SafeScreen noPadding style={{ flex: 1, backgroundColor: 'transparent' }}>
            <View style={styles.waitingTopRow}>
              <View style={styles.waitingPill}>
                <View style={styles.waitingPillDot} />
                <Text variant="caption" color="#FCA5A5" style={{ fontWeight: '700' }}>WAITING FOR DOCTOR</Text>
              </View>
            </View>

            <View style={styles.waitingHero}>
              <View style={styles.waitingAvatarWrap}>
                <Animated.View style={[styles.waitingRing, ringStyle(pulse1)]} />
                <Animated.View style={[styles.waitingRing, ringStyle(pulse2)]} />
                <Animated.View style={[styles.waitingAvatar, breatheStyle]}>
                  <MaterialCommunityIcons name={type === 'video' ? 'video' : 'message-text'} size={64} color="#fff" />
                </Animated.View>
              </View>

              <Text variant="h1" color="#fff" style={{ marginTop: 24, textAlign: 'center' }}>Hold tight</Text>
              <Text variant="body" color="#FCA5A5" style={{ marginTop: 8, textAlign: 'center', maxWidth: 320 }}>
                We've alerted every doctor on duty. The first one available will{' '}
                {type === 'video' ? 'start a video call' : 'open a chat'} with you.
              </Text>

              <View style={styles.waitingTimerWrap}>
                <Text variant="h1" color="#fff" style={{ fontVariant: ['tabular-nums'], fontSize: 44 }}>
                  {formatElapsed(elapsed)}
                </Text>
                <Text variant="caption" color="#FCA5A5" style={{ marginTop: 4 }}>Waiting time</Text>
              </View>
            </View>

            <View style={styles.waitingMetaRow}>
              <MetaChip icon={type === 'video' ? 'video-outline' : 'message-text-outline'} label={type === 'video' ? 'Video' : 'Chat'} />
              <MetaChip icon="hospital-building" label="On-call team" />
              <MetaChip icon="lightning-bolt" label="High priority" />
            </View>

            <View style={styles.waitingFooter}>
              <Button
                title={cancelling ? 'Cancelling…' : 'Cancel request'}
                onPress={confirmCancel}
                disabled={cancelling}
                loading={cancelling}
                fullWidth
                variant="ghost"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.16)',
                }}
                leftIcon={<MaterialCommunityIcons name="close-circle-outline" size={18} color="#fff" />}
              />
            </View>
          </SafeScreen>
        </LinearGradient>
      </View>
    );
  }

  // ════════════════════════════════════════════════════════════
  // ENDED
  // ════════════════════════════════════════════════════════════
  function renderEnded() {
    return (
      <SafeScreen>
        <View style={styles.endedRoot}>
          <View style={[styles.endedIconWrap, { backgroundColor: colors.backgroundTertiary, borderRadius: 999 }]}>
            <MaterialCommunityIcons name="check-circle-outline" size={64} color={colors.textSecondary} />
          </View>
          <Text variant="h2" style={{ marginTop: 20, textAlign: 'center' }}>Request closed</Text>
          <Text variant="body" color={colors.textTertiary} style={{ marginTop: 8, textAlign: 'center', maxWidth: 280 }}>
            Your emergency request has ended. If you still need help, you can start another one.
          </Text>
          <View style={{ width: '100%', maxWidth: 320, marginTop: 28, gap: 10 }}>
            <Button
              title="Start a new request"
              onPress={() => { setSession(null); setWaitStartedAt(null); setElapsed(0); setPhase('triage'); }}
              fullWidth
              style={{ borderRadius: r.full, backgroundColor: colors.error }}
              leftIcon={<MaterialCommunityIcons name="bell-ring" size={18} color="#fff" />}
            />
            <Button title="Close" onPress={handleClose} fullWidth variant="ghost" />
          </View>
        </View>
      </SafeScreen>
    );
  }
}

/* ── Helpers ── */

function SectionLabel({ step, title, hint }: { step: string; title: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: colors.errorLight, marginRight: 8 }}>
          <Text variant="caption" color={colors.error} style={{ fontWeight: '700' }}>{step}</Text>
        </View>
        <Text variant="label" style={{ fontWeight: '700', flex: 1 }}>{title}</Text>
      </View>
      {hint ? <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>{hint}</Text> : null}
    </View>
  );
}

function MetaChip({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.metaChip}>
      <MaterialCommunityIcons name={icon} size={14} color="#FCA5A5" />
      <Text variant="caption" color="#FECACA" style={{ marginLeft: 6, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 48,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.18)',
  },
  heroBadgeDot: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: '#FCA5A5', marginRight: 6,
  },
  heroIcon: {
    width: 76, height: 76, borderRadius: 38,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)',
  },
  card: { marginBottom: 14, borderRadius: 20 },
  typeBtn: {
    flex: 1, borderWidth: 1.5, borderRadius: 16,
    padding: 14, alignItems: 'center',
  },
  typeIcon: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 999, borderWidth: 1.5,
  },
  painHeader: {
    flexDirection: 'row', alignItems: 'center', marginTop: 12,
  },
  painBadge: {
    width: 56, height: 56, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  painGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14,
  },
  painCell: {
    flexBasis: '8.4%', flexGrow: 1, aspectRatio: 1,
    borderRadius: 10, borderWidth: 1.5, minWidth: 30,
    alignItems: 'center', justifyContent: 'center',
  },
  disclaimer: {
    flexDirection: 'row', alignItems: 'center',
    padding: 12, marginTop: 4, marginBottom: 10,
  },
  ctaBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  waitingRoot: { flex: 1 },
  waitingTopRow: {
    paddingHorizontal: 20, paddingTop: 20,
    flexDirection: 'row', justifyContent: 'center',
  },
  waitingPill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  waitingPillDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#FCA5A5', marginRight: 8,
  },
  waitingHero: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24,
  },
  waitingAvatarWrap: {
    width: 220, height: 220,
    alignItems: 'center', justifyContent: 'center',
  },
  waitingRing: {
    position: 'absolute', width: 160, height: 160,
    borderRadius: 80, backgroundColor: '#FCA5A5',
  },
  waitingAvatar: {
    width: 156, height: 156, borderRadius: 78,
    backgroundColor: '#B91C1C',
    borderWidth: 4, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  waitingTimerWrap: { marginTop: 28, alignItems: 'center' },
  waitingMetaRow: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    gap: 8, paddingHorizontal: 20, marginBottom: 18,
  },
  metaChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },
  waitingFooter: { paddingHorizontal: 20, paddingBottom: 28 },
  endedRoot: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 20,
  },
  endedIconWrap: {
    width: 120, height: 120,
    alignItems: 'center', justifyContent: 'center',
  },
});
