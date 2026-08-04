import React from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, Card } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

const LOGO = require('../../assets/splash_logo.png');

/* ── Specialties ── */
const SPECIALTIES = [
  { name: 'General Dentistry', icon: 'tooth-outline' },
  { name: 'Orthodontics', icon: 'format-align-bottom' },
  { name: 'Endodontics', icon: 'needle' },
  { name: 'Periodontics', icon: 'wave' },
  { name: 'Oral Surgery', icon: 'hospital-box-outline' },
  { name: 'Pediatric', icon: 'baby-face-outline' },
];

/* ── How It Works steps ── */
const STEPS = [
  { num: '1', icon: 'magnify', title: 'Search', desc: 'Find doctors by specialty, location, or name' },
  { num: '2', icon: 'calendar-clock', title: 'Book', desc: 'Pick a real-time available slot instantly' },
  { num: '3', icon: 'heart-pulse', title: 'Visit', desc: 'Get the care you need with full records' },
];

/* ── Trust features ── */
const FEATURES = [
  { icon: 'shield-check-outline', title: 'Verified Doctors', desc: 'Licensed, credentialed & peer-reviewed', colorKey: 'primary' as const },
  { icon: 'calendar-check', title: 'Real-Time Slots', desc: 'See live availability, book in seconds', colorKey: 'secondary' as const },
  { icon: 'lock-outline', title: 'Secure Records', desc: 'End-to-end encrypted health data', colorKey: 'info' as const },
  { icon: 'credit-card-check-outline', title: 'Digital Payments', desc: 'Invoices, receipts & payment splits', colorKey: 'warning' as const },
];

/* ── Platform stats ── */
const STATS = [
  { value: '500+', label: 'Doctors', icon: 'doctor' },
  { value: '50+', label: 'Clinics', icon: 'hospital-building' },
  { value: '10K+', label: 'Appointments', icon: 'calendar-check' },
];

/* ── Helpers ── */
function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Screen ── */
export function WelcomeScreen({ navigation }: Props) {
  const { colors, spacing: s } = useTheme();

  const featureColorMap: Record<string, { bg: string; fg: string }> = {
    primary: { bg: colors.primaryLight, fg: colors.primary },
    secondary: { bg: colors.secondaryLight, fg: colors.secondary },
    info: { bg: colors.infoLight, fg: colors.info },
    warning: { bg: colors.warningLight, fg: colors.warning },
  };

  return (
    <>
    <SafeScreen noPadding scroll>
      <View style={styles.body}>

        {/* ═══════════════════════════════════
            A. BRANDING
        ═══════════════════════════════════ */}
        <AnimatedSection delay={0}>
          <View style={styles.brandRow}>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
            <Text variant="h3" style={{ marginLeft: s.sm }}>BestoClinic</Text>
          </View>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            B. HERO — The pitch
        ═══════════════════════════════════ */}
        <AnimatedSection delay={50}>
          <View style={styles.heroSection}>
            <Text variant="h1" style={styles.heroTitle}>
              Find & Book{'\n'}Top Doctors Near You
            </Text>
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: s.sm, lineHeight: 22 }}>
              Verified clinics. Real-time availability.{'\n'}Instant booking. All in one app.
            </Text>
          </View>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            B2. QR SCAN CARD — First-class entry point
        ═══════════════════════════════════ */}
        <AnimatedSection delay={75}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('ClinicCode')}
            style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: colors.primary }]}
          >
            <View style={[styles.qrIconCircle, { backgroundColor: colors.primaryLight }]}>
              <MaterialCommunityIcons name="qrcode-scan" size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: s.md }}>
              <Text variant="label">Scan Clinic QR Code</Text>
              <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 2, lineHeight: 16 }}>
                Point your camera at reception QR for instant access
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            C. SEARCH BAR — Discovery entry point
        ═══════════════════════════════════ */}
        <AnimatedSection delay={100}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Browse')}
            style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons name="magnify" size={22} color={colors.textTertiary} />
            <Text variant="body" color={colors.textTertiary} style={{ marginLeft: s.sm, flex: 1 }}>
              Search doctors, clinics, specialties...
            </Text>
            <View style={[styles.searchArrow, { backgroundColor: colors.primary }]}>
              <MaterialCommunityIcons name="arrow-right" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            D. SPECIALTY CHIPS — Quick discovery paths
        ═══════════════════════════════════ */}
        <AnimatedSection delay={150}>
          <Text variant="label" color={colors.textSecondary} style={{ marginTop: s.xl, marginBottom: s.sm }}>
            Popular Specialties
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
          >
            {SPECIALTIES.map((spec) => (
              <TouchableOpacity
                key={spec.name}
                activeOpacity={0.7}
                onPress={() => navigation.navigate('Browse', { specialty: spec.name })}
                style={[styles.specChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <MaterialCommunityIcons name={spec.icon as any} size={18} color={colors.primary} />
                <Text variant="labelSmall" style={{ marginLeft: 6 }}>{spec.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            E. HOW IT WORKS — 3-step flow
        ═══════════════════════════════════ */}
        <AnimatedSection delay={250}>
          <View style={styles.sectionHeader}>
            <Text variant="h3">How It Works</Text>
            <Text variant="bodySmall" color={colors.textTertiary}>3 simple steps</Text>
          </View>

          <View style={styles.stepsRow}>
            {STEPS.map((step, i) => (
              <View key={step.num} style={styles.stepItem}>
                {/* Step number circle */}
                <View style={[styles.stepCircle, { backgroundColor: colors.primary }]}>
                  <Text variant="label" color="#fff" style={{ fontSize: 14 }}>{step.num}</Text>
                </View>
                {/* Connector line (not on last) */}
                {i < STEPS.length - 1 && (
                  <View style={[styles.stepConnector, { backgroundColor: colors.primaryLight }]} />
                )}
                {/* Icon */}
                <View style={[styles.stepIconWrap, { backgroundColor: colors.primaryLight }]}>
                  <MaterialCommunityIcons name={step.icon as any} size={24} color={colors.primary} />
                </View>
                <Text variant="label" style={{ marginTop: 8, textAlign: 'center' }}>{step.title}</Text>
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2, textAlign: 'center', lineHeight: 16 }}>
                  {step.desc}
                </Text>
              </View>
            ))}
          </View>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            F. WHY BESTOCLINIC — Trust-building 2x2 grid
        ═══════════════════════════════════ */}
        <AnimatedSection delay={350}>
          <View style={styles.sectionHeader}>
            <Text variant="h3">Why BestoClinic</Text>
          </View>

          <View style={styles.featureGrid}>
            {FEATURES.map((feat, i) => {
              const c = featureColorMap[feat.colorKey] || featureColorMap.primary;
              return (
                <Card key={i} variant="sunken" style={styles.featureCard}>
                  <View style={[styles.featureIcon, { backgroundColor: c.bg }]}>
                    <MaterialCommunityIcons name={feat.icon as any} size={22} color={c.fg} />
                  </View>
                  <Text variant="label" style={{ marginTop: s.sm, fontSize: 13 }}>{feat.title}</Text>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 3, lineHeight: 16 }}>{feat.desc}</Text>
                </Card>
              );
            })}
          </View>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            G. AI DENTAL SCAN — Differentiator
        ═══════════════════════════════════ */}
        <AnimatedSection delay={400}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('DentalScanChatbot')}
          >
            <Card variant="elevated" style={styles.scanCard}>
              <View style={styles.scanContent}>
                <View style={[styles.scanIcon, { backgroundColor: colors.secondaryLight }]}>
                  <MaterialCommunityIcons name="tooth" size={32} color={colors.secondary} />
                </View>
                <View style={{ flex: 1, marginLeft: s.md }}>
                  <View style={styles.scanBadgeRow}>
                    <Text variant="label">AI Dental Assessment</Text>
                    <View style={[styles.freeBadge, { backgroundColor: colors.secondaryLight }]}>
                      <Text variant="caption" color={colors.secondary} style={{ fontWeight: '700', fontSize: 10 }}>FREE</Text>
                    </View>
                  </View>
                  <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 3, lineHeight: 16 }}>
                    Snap a photo of your teeth and get a preliminary AI-powered checkup from home
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
              </View>
            </Card>
          </TouchableOpacity>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            G2. PRESCRIPTION READER
        ═══════════════════════════════════ */}
        <AnimatedSection delay={420}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('PrescriptionScanner')}
          >
            <Card variant="elevated" style={styles.scanCard}>
              <View style={styles.scanContent}>
                <View style={[styles.scanIcon, { backgroundColor: colors.infoLight }]}>
                  <MaterialCommunityIcons name="text-recognition" size={32} color={colors.info} />
                </View>
                <View style={{ flex: 1, marginLeft: s.md }}>
                  <View style={styles.scanBadgeRow}>
                    <Text variant="label">Prescription Reader</Text>
                    <View style={[styles.freeBadge, { backgroundColor: colors.infoLight }]}>
                      <Text variant="caption" color={colors.info} style={{ fontWeight: '700', fontSize: 10 }}>FREE</Text>
                    </View>
                  </View>
                  <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 3, lineHeight: 16 }}>
                    Snap a handwritten prescription and get clean, readable text instantly
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
              </View>
            </Card>
          </TouchableOpacity>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            H. SOCIAL PROOF — Platform stats
        ═══════════════════════════════════ */}
        <AnimatedSection delay={470}>
          <View style={[styles.statsCard, { backgroundColor: colors.primaryLight }]}>
            <Text variant="label" color={colors.primary} style={{ marginBottom: s.md }}>
              Trusted by thousands
            </Text>
            <View style={styles.statsRow}>
              {STATS.map((stat, i) => (
                <View key={i} style={styles.statItem}>
                  <MaterialCommunityIcons name={stat.icon as any} size={20} color={colors.primary} />
                  <Text variant="h3" color={colors.primary} style={{ marginTop: 4 }}>
                    {stat.value}
                  </Text>
                  <Text variant="caption" color={colors.primary} style={{ opacity: 0.7 }}>
                    {stat.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            I. CTAs
        ═══════════════════════════════════ */}
        <AnimatedSection delay={520}>
          <View style={styles.ctaSection}>
            <Button
              title="Get Started"
              onPress={() => navigation.navigate('JoinClinic')}
              size="lg"
              fullWidth
            />
            <Button
              title="Sign In"
              onPress={() => navigation.navigate('UnifiedLogin')}
              variant="outline"
              size="lg"
              fullWidth
              style={{ marginTop: s.sm }}
            />
          </View>
        </AnimatedSection>

        {/* ═══════════════════════════════════
            J. TRUST BAR + FOOTER
        ═══════════════════════════════════ */}
        <AnimatedSection delay={570}>
          <View style={styles.trustRow}>
            <View style={styles.trustChip}>
              <MaterialCommunityIcons name="shield-lock-outline" size={14} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>HIPAA Compliant</Text>
            </View>
            <Text variant="caption" color={colors.textDisabled}>·</Text>
            <View style={styles.trustChip}>
              <MaterialCommunityIcons name="lock-check-outline" size={14} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>E2E Encrypted</Text>
            </View>
            <Text variant="caption" color={colors.textDisabled}>·</Text>
            <View style={styles.trustChip}>
              <MaterialCommunityIcons name="clock-check-outline" size={14} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>24/7</Text>
            </View>
          </View>

          <Text variant="caption" color={colors.textDisabled} align="center" style={{ marginTop: s.lg }}>
            © 2026 BestoClinic. All rights reserved.
          </Text>
        </AnimatedSection>
      </View>
    </SafeScreen>
    {/* Floating QR FAB — stays visible while scrolling */}
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => navigation.navigate('ClinicCode')}
      style={[styles.qrFab, { backgroundColor: colors.primary }]}
    >
      <MaterialCommunityIcons name="qrcode-scan" size={24} color="#fff" />
    </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },

  /* ── Branding ── */
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  logo: {
    width: 40,
    height: 40,
  },

  /* ── QR Card ── */
  qrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  qrIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrFab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },

  /* ── Hero ── */
  heroSection: {
    marginTop: 24,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 36,
  },

  /* ── Search ── */
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchArrow: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Specialty chips ── */
  specChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },

  /* ── Section headers ── */
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 32,
    marginBottom: 16,
  },

  /* ── How It Works ── */
  stepsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  stepConnector: {
    position: 'absolute',
    top: 14,
    left: '65%',
    right: '-35%',
    height: 2,
    borderRadius: 1,
    zIndex: -1,
  },
  stepIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Feature grid ── */
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  featureCard: {
    width: '47%',
    flexGrow: 1,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── AI Scan CTA ── */
  scanCard: {
    marginTop: 24,
    overflow: 'hidden',
    padding: 0,
  },
  scanContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  scanIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  freeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },

  /* ── Social Proof ── */
  statsCard: {
    marginTop: 24,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },

  /* ── CTAs ── */
  ctaSection: {
    marginTop: 28,
  },

  /* ── Trust ── */
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 24,
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
