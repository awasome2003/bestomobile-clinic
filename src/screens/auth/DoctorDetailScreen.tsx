import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, EmptyState } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { tenantApi } from '../../api/tenant.api';
import { discoveryApi, type FeaturedDoctor } from '../../api/discovery.api';
import { AvailabilityCalendar } from '../../components/booking/AvailabilityCalendar';
import { TimeSlotPicker } from '../../components/booking/TimeSlotPicker';
import type { TimeSlot } from '../../types/models';
import { resolveMediaUrl } from '../../utils/media';
import { palette } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'DoctorDetail'>;

export function DoctorDetailScreen({ navigation, route }: Props) {
  const { doctorId, clinicSlug, doctor: passedDoctor } = route.params;
  const { colors } = useTheme();
  const setClinicContext = useAuthStore((st) => st.setClinicContext);

  const [doctor, setDoctor] = useState<FeaturedDoctor | null>(
    passedDoctor ? (passedDoctor as FeaturedDoctor) : null,
  );
  const [loading, setLoading] = useState(!passedDoctor);
  const [error, setError] = useState<string | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Availability
  const [previewDate, setPreviewDate] = useState('');
  const [previewSlots, setPreviewSlots] = useState<TimeSlot[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewOnLeave, setPreviewOnLeave] = useState(false);
  const [previewOffDay, setPreviewOffDay] = useState(false);
  const [previewLeaveReason, setPreviewLeaveReason] = useState('');
  const [avatarErr, setAvatarErr] = useState(false);

  const clinicName = (passedDoctor as any)?.clinicName || '';
  const clinicCity = (passedDoctor as any)?.clinicCity || '';

  const fetchDoctor = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await discoveryApi.getDoctor(doctorId);
      setDoctor(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load doctor');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    if (!passedDoctor) fetchDoctor();
  }, [fetchDoctor, passedDoctor]);

  const branchId = doctor?.branchId;

  const fetchSummary = useCallback(
    (month: number, year: number) =>
      discoveryApi.getDoctorAvailabilitySummary(clinicSlug, doctorId, month, year, branchId),
    [clinicSlug, doctorId, branchId],
  );

  useEffect(() => {
    if (!previewDate) return;
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewOnLeave(false);
    setPreviewOffDay(false);
    setPreviewLeaveReason('');
    discoveryApi
      .getDoctorAvailability(clinicSlug, doctorId, previewDate, branchId)
      .then((res) => {
        if (cancelled) return;
        const d = res.data || res;
        setPreviewSlots((d as any).slots || []);
        setPreviewOnLeave(!!(d as any).isOnLeave);
        setPreviewOffDay(
          !!(d as any).isOffDay ||
            !!(d as any).isOverrideDayOff ||
            !!(d as any).isBranchClosed ||
            !!(d as any).isBeyondMaxAdvance,
        );
        setPreviewLeaveReason((d as any).leaveReason || (d as any).reason || '');
      })
      .catch(() => {
        if (!cancelled) setPreviewSlots([]);
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clinicSlug, doctorId, previewDate]);

  const handleBookAppointment = useCallback(async () => {
    if (!doctor) return;
    setBookingLoading(true);
    try {
      const clinicRes = await tenantApi.getTenantBySlug(clinicSlug);
      const clinic = clinicRes.data;
      setClinicContext({
        slug: clinic.slug,
        clinicName: clinic.name,
        clinicLogo: clinic.logo || undefined,
        clinicCode: clinic.clinicCode || '',
        clinicId: clinic._id,
      });
      navigation.navigate('Register', {
        clinicId: clinic._id,
        clinicName: clinic.name,
        clinicCode: clinic.clinicCode || '',
        clinicLogo: clinic.logo || undefined,
      });
    } catch {
      navigation.navigate('Register', { clinicName });
    } finally {
      setBookingLoading(false);
    }
  }, [doctor, clinicSlug, clinicName, navigation, setClinicContext]);

  const handleSignIn = useCallback(async () => {
    try {
      const clinicRes = await tenantApi.getTenantBySlug(clinicSlug);
      const clinic = clinicRes.data;
      navigation.navigate('UnifiedLogin', {
        clinicId: clinic._id,
        clinicName: clinic.name,
        clinicCode: clinic.clinicCode || '',
        clinicLogo: clinic.logo || undefined,
      });
    } catch {
      navigation.navigate('UnifiedLogin');
    }
  }, [clinicSlug, navigation]);

  // ── Loading ──
  if (loading) {
    return (
      <SafeScreen noPadding>
        <View style={styles.loadingScreen}>
          <View style={[styles.loadingCircle, { backgroundColor: colors.primaryLight }]}>
            <MaterialCommunityIcons name="stethoscope" size={40} color={colors.primary} />
          </View>
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: 16 }}>
            Loading doctor profile...
          </Text>
        </View>
      </SafeScreen>
    );
  }

  // ── Error ──
  if (error || !doctor) {
    return (
      <SafeScreen>
        <View style={{ paddingHorizontal: 20, paddingTop: 60 }}>
          <EmptyState
            icon="alert-circle-outline"
            title="Doctor not found"
            description={error || 'This doctor could not be loaded.'}
            actionLabel="Go Back"
            onAction={() => navigation.goBack()}
          />
        </View>
      </SafeScreen>
    );
  }

  const initials = doctor.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const hasStats =
    (doctor.averageRating != null && doctor.averageRating > 0) ||
    doctor.experienceYears != null ||
    doctor.consultationFee != null;

  return (
    <SafeScreen noPadding scroll>
      {/* ═══════════════════════════════════
          HERO HEADER with gradient
      ═══════════════════════════════════ */}
      <LinearGradient
        colors={[palette.primary600, palette.primary800]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroGradient}
      >
        {/* Back button */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.heroBackBtn}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>

        {/* Avatar */}
        <View style={styles.avatarContainer}>
          {doctor.photo && !avatarErr ? (
            <Image source={{ uri: resolveMediaUrl(doctor.photo) }} style={styles.avatar} onError={() => setAvatarErr(true)} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <Text variant="h1" color="#fff" style={{ fontSize: 36 }}>
                {initials}
              </Text>
            </View>
          )}
          {doctor.acceptingNewPatients && (
            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
            </View>
          )}
        </View>

        {/* Name + primary specialty */}
        <Text variant="h2" color="#fff" align="center" style={{ marginTop: 14, fontSize: 22 }}>
          {doctor.name}
        </Text>
        {doctor.specializations?.length > 0 && (
          <Text
            variant="body"
            color="rgba(255,255,255,0.75)"
            align="center"
            style={{ marginTop: 4 }}
          >
            {doctor.specializations[0]}
          </Text>
        )}
      </LinearGradient>

      {/* ═══════════════════════════════════
          STATS CHIPS — Horizontal scroll
      ═══════════════════════════════════ */}
      {hasStats && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsScroll}
          style={styles.statsScrollWrap}
        >
          {doctor.averageRating != null && doctor.averageRating > 0 && (
            <View style={[styles.statChip, { backgroundColor: colors.warningLight }]}>
              <MaterialCommunityIcons name="star" size={16} color={colors.warning} />
              <Text variant="label" style={{ color: colors.warning, marginLeft: 6 }}>
                {doctor.averageRating.toFixed(1)}
              </Text>
              {doctor.totalReviews != null && doctor.totalReviews > 0 && (
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                  ({doctor.totalReviews})
                </Text>
              )}
            </View>
          )}
          {doctor.experienceYears != null && (
            <View style={[styles.statChip, { backgroundColor: colors.primaryLight }]}>
              <MaterialCommunityIcons name="briefcase-outline" size={16} color={colors.primary} />
              <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>
                {doctor.experienceYears} yrs
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                experience
              </Text>
            </View>
          )}
          {doctor.consultationFee != null && (
            <View style={[styles.statChip, { backgroundColor: colors.secondaryLight }]}>
              <MaterialCommunityIcons name="currency-inr" size={16} color={colors.secondary} />
              <Text variant="label" style={{ color: colors.secondary, marginLeft: 4 }}>
                {doctor.consultationFee}
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                consult
              </Text>
            </View>
          )}
          {doctor.acceptingNewPatients && (
            <View style={[styles.statChip, { backgroundColor: colors.secondaryLight }]}>
              <View style={[styles.acceptDot, { backgroundColor: colors.secondary }]} />
              <Text variant="label" color={colors.secondary} style={{ marginLeft: 6 }}>
                Accepting patients
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* ═══════════════════════════════════
          CONTENT SECTIONS
      ═══════════════════════════════════ */}
      <View style={styles.content}>
        {/* ── About ── */}
        {doctor.bio && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="account-outline" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>
                About
              </Text>
            </View>
            <Text variant="body" color={colors.textSecondary} style={{ lineHeight: 22, marginTop: 8 }}>
              {doctor.bio}
            </Text>
          </View>
        )}

        {/* ── Specializations ── */}
        {doctor.specializations?.length > 1 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="tag-multiple-outline" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>
                Specializations
              </Text>
            </View>
            <View style={styles.chipRow}>
              {doctor.specializations.map((spec) => (
                <View
                  key={spec}
                  style={[styles.specChip, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}
                >
                  <Text variant="labelSmall">{spec}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── Education ── */}
        {doctor.education && doctor.education.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="school-outline" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>
                Education
              </Text>
            </View>
            {doctor.education.map((edu, idx) => (
              <View key={idx} style={[styles.eduRow, idx > 0 && { marginTop: 10 }]}>
                <View style={[styles.eduDot, { backgroundColor: colors.primary }]} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text variant="label" style={{ fontSize: 13 }}>
                    {edu.degree}
                  </Text>
                  {edu.institution && (
                    <Text variant="bodySmall" color={colors.textSecondary}>
                      {edu.institution}
                      {edu.year ? ` · ${edu.year}` : ''}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── Clinic ── */}
        {(clinicName || clinicSlug) && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="hospital-building" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>
                Clinic
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('ClinicDetail', { slug: clinicSlug })}
              activeOpacity={0.7}
              style={[styles.clinicCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
            >
              <View style={[styles.clinicIcon, { backgroundColor: colors.primaryLight }]}>
                <MaterialCommunityIcons name="hospital-building" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="h4">{clinicName || clinicSlug}</Text>
                {doctor?.branchName ? (
                  <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                    {doctor.branchName}
                  </Text>
                ) : clinicCity ? (
                  <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                    {clinicCity}
                  </Text>
                ) : null}
              </View>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        )}

        {/* ── Availability ── */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons name="calendar-outline" size={18} color={colors.primary} />
            <Text variant="label" style={{ marginLeft: 8 }}>
              Availability
            </Text>
          </View>
          <View style={{ marginTop: 8 }}>
            <AvailabilityCalendar
              fetchSummary={fetchSummary}
              selectedDate={previewDate}
              onDateSelect={setPreviewDate}
              compact
            />
            {previewDate ? (
              <View style={{ marginTop: 12 }}>
                <TimeSlotPicker
                  slots={previewSlots}
                  selectedSlot={null}
                  onSlotSelect={() => {}}
                  loading={previewLoading}
                  isOnLeave={previewOnLeave}
                  isOffDay={previewOffDay}
                  leaveReason={previewLeaveReason}
                  compact
                />
              </View>
            ) : null}
          </View>
        </View>

        {/* ── CTAs ── */}
        <View style={styles.ctaSection}>
          <Button
            title="Book Appointment"
            onPress={handleBookAppointment}
            loading={bookingLoading}
            size="lg"
            fullWidth
          />
          <TouchableOpacity onPress={handleSignIn} style={styles.signInLink} activeOpacity={0.7}>
            <Text variant="body" color={colors.textTertiary}>
              Already have an account?{' '}
            </Text>
            <Text variant="label" color={colors.primary}>
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  /* ── Loading ── */
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Hero ── */
  heroGradient: {
    paddingTop: Platform.OS === 'ios' ? 56 : 20,
    paddingBottom: 28,
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroBackBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  avatarContainer: {
    position: 'relative',
    marginTop: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
  },

  /* ── Stats chips ── */
  statsScrollWrap: {
    marginTop: -14,
  },
  statsScroll: {
    paddingHorizontal: 20,
    gap: 8,
    paddingBottom: 4,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  acceptDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  /* ── Content ── */
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  /* ── Sections ── */
  section: {
    marginTop: 24,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  /* ── Chips ── */
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  specChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },

  /* ── Education ── */
  eduRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 10,
  },
  eduDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },

  /* ── Clinic card ── */
  clinicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  clinicIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── CTAs ── */
  ctaSection: {
    marginTop: 32,
  },
  signInLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 4,
  },
});
