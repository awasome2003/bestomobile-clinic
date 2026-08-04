import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Image,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, EmptyState } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { tenantApi, type Tenant } from '../../api/tenant.api';
import { resolveMediaUrl } from '../../utils/media';
import { discoveryApi, type FeaturedDoctor, type ClinicBranch } from '../../api/discovery.api';
import { palette } from '../../theme/colors';

/** Compute open/closed status from operatingHours for today */
function getBranchStatus(hours: ClinicBranch['operatingHours']): { isOpen: boolean; label: string } {
  if (!hours?.length) return { isOpen: false, label: 'Hours unavailable' };
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const now = new Date();
  const today = days[now.getDay()];
  const entry = hours.find((h) => h.day === today);
  if (!entry || entry.isClosed) return { isOpen: false, label: 'Closed today' };
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = entry.openTime.split(':').map(Number);
  const [ch, cm] = entry.closeTime.split(':').map(Number);
  const openMin = oh * 60 + om;
  const closeMin = ch * 60 + cm;
  if (currentMin >= openMin && currentMin < closeMin) {
    const closeH = ch > 12 ? ch - 12 : ch;
    const ampm = ch >= 12 ? 'PM' : 'AM';
    return { isOpen: true, label: `Open · Closes ${closeH}:${String(cm).padStart(2, '0')} ${ampm}` };
  }
  if (currentMin < openMin) {
    const openH = oh > 12 ? oh - 12 : oh;
    const ampm = oh >= 12 ? 'PM' : 'AM';
    return { isOpen: false, label: `Closed · Opens ${openH}:${String(om).padStart(2, '0')} ${ampm}` };
  }
  return { isOpen: false, label: 'Closed for today' };
}

/** Small component so each doctor card can track its own image-error state */
function DoctorListItem({ doctor, onPress, colors }: { doctor: FeaturedDoctor; onPress: () => void; colors: any }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = doctor.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={[styles.doctorCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
      {doctor.photo && !imgErr ? (
        <Image source={{ uri: resolveMediaUrl(doctor.photo) }} style={styles.doctorAvatar} onError={() => setImgErr(true)} />
      ) : (
        <View style={[styles.doctorAvatar, { backgroundColor: colors.primaryLight }]}>
          <Text variant="labelSmall" color={colors.primary}>{initials}</Text>
        </View>
      )}
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text variant="h4" numberOfLines={1}>{doctor.name}</Text>
        {doctor.specializations?.length > 0 && (
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
            {doctor.specializations[0]}
          </Text>
        )}
        <View style={styles.doctorMiniStats}>
          {doctor.averageRating != null && doctor.averageRating > 0 && (
            <View style={[styles.miniStat, { backgroundColor: colors.warningLight }]}>
              <MaterialCommunityIcons name="star" size={10} color={colors.warning} />
              <Text style={{ fontSize: 10, fontWeight: '600', color: colors.warning, marginLeft: 3 }}>
                {doctor.averageRating.toFixed(1)}
              </Text>
            </View>
          )}
          {doctor.experienceYears != null && (
            <View style={[styles.miniStat, { backgroundColor: colors.backgroundSecondary }]}>
              <Text style={{ fontSize: 10, fontWeight: '500', color: colors.textSecondary }}>
                {doctor.experienceYears} yrs
              </Text>
            </View>
          )}
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
    </TouchableOpacity>
  );
}

type Props = NativeStackScreenProps<AuthStackParamList, 'ClinicDetail'>;

export function ClinicDetailScreen({ navigation, route }: Props) {
  const { slug, source, clinicId: qrClinicId, clinicName: qrClinicName, clinicCode: qrClinicCode, clinicLogo: qrClinicLogo } = route.params;
  const isQrSource = source === 'qr' && !!qrClinicId;
  const { colors, spacing: sp } = useTheme();
  const setClinicContext = useAuthStore((st) => st.setClinicContext);

  const [clinic, setClinic] = useState<Tenant | null>(null);
  const [doctors, setDoctors] = useState<FeaturedDoctor[]>([]);
  const [branches, setBranches] = useState<ClinicBranch[]>([]);
  const [loading, setLoading] = useState(!isQrSource);
  const [error, setError] = useState<string | null>(null);
  const [logoErr, setLogoErr] = useState(false);

  const fetchData = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const [clinicRes, doctorsRes, branchesRes] = await Promise.all([
        tenantApi.getTenantBySlug(slug),
        discoveryApi.getClinicDoctors(slug),
        discoveryApi.getClinicBranches(slug).catch(() => ({ data: [] as ClinicBranch[] })),
      ]);
      setClinic(clinicRes.data);
      setDoctors(doctorsRes.data || []);
      setBranches(branchesRes.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load clinic');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (!isQrSource) fetchData();
  }, [fetchData, isQrSource]);

  // ── QR source: navigate using params directly ──
  const handleQrSignIn = useCallback(() => {
    navigation.navigate('UnifiedLogin', {
      clinicId: qrClinicId!,
      clinicName: qrClinicName!,
      clinicCode: qrClinicCode!,
      clinicLogo: qrClinicLogo || undefined,
    });
  }, [navigation, qrClinicId, qrClinicName, qrClinicCode, qrClinicLogo]);

  const handleQrRegister = useCallback(() => {
    navigation.navigate('Register', {
      clinicId: qrClinicId!,
      clinicName: qrClinicName!,
      clinicCode: qrClinicCode!,
      clinicLogo: qrClinicLogo || undefined,
    });
  }, [navigation, qrClinicId, qrClinicName, qrClinicCode, qrClinicLogo]);

  // ── Browse source: navigate using fetched clinic data ──
  const handleJoinClinic = useCallback(() => {
    if (!clinic) return;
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
  }, [clinic, navigation, setClinicContext]);

  const handleSignIn = useCallback(() => {
    if (!clinic) {
      navigation.navigate('UnifiedLogin');
      return;
    }
    navigation.navigate('UnifiedLogin', {
      clinicId: clinic._id,
      clinicName: clinic.name,
      clinicCode: clinic.clinicCode || '',
      clinicLogo: clinic.logo || undefined,
    });
  }, [clinic, navigation]);

  // ── QR Source: simplified welcome landing ──
  if (isQrSource) {
    return (
      <SafeScreen noPadding scroll>
        <LinearGradient
          colors={[palette.primary500, palette.primary700]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroGradient}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.heroBackBtn}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>

          <View style={styles.logoContainer}>
            {qrClinicLogo ? (
              <Image source={{ uri: resolveMediaUrl(qrClinicLogo) }} style={styles.clinicLogo} />
            ) : (
              <View style={[styles.clinicLogo, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <MaterialCommunityIcons name="hospital-building" size={36} color="#fff" />
              </View>
            )}
          </View>

          <View style={styles.qrWelcomeBadge}>
            <MaterialCommunityIcons name="qrcode-scan" size={14} color="rgba(255,255,255,0.9)" />
            <Text variant="caption" color="rgba(255,255,255,0.9)" style={{ marginLeft: 6, fontWeight: '600' }}>
              QR Code Verified
            </Text>
          </View>

          <Text variant="h2" color="#fff" align="center" style={{ marginTop: 12 }}>
            Welcome to
          </Text>
          <Text variant="h2" color="#fff" align="center">
            {qrClinicName}
          </Text>

          {qrClinicCode && (
            <View style={styles.codeBadge}>
              <Text variant="caption" color="rgba(255,255,255,0.8)" style={{ fontWeight: '600' }}>
                Code: {qrClinicCode}
              </Text>
            </View>
          )}
        </LinearGradient>

        <View style={styles.qrCtaContainer}>
          <View style={[styles.qrCtaCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
            <Text variant="h3" align="center">Get Started</Text>
            <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 8, lineHeight: 22 }}>
              Sign in to your account or create a new one to book appointments and manage your health.
            </Text>

            <Button
              title="Sign In"
              onPress={handleQrSignIn}
              size="lg"
              fullWidth
              style={{ marginTop: sp.lg }}
            />
            <Button
              title="Create Account"
              onPress={handleQrRegister}
              variant="outline"
              size="lg"
              fullWidth
              style={{ marginTop: sp.sm }}
            />
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('Browse')}
            style={styles.qrBrowseLink}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="magnify" size={16} color={colors.textTertiary} />
            <Text variant="bodySmall" color={colors.textTertiary} style={{ marginLeft: 6 }}>
              Browse other clinics
            </Text>
          </TouchableOpacity>
        </View>
      </SafeScreen>
    );
  }

  // ── Loading ──
  if (loading) {
    return (
      <SafeScreen noPadding>
        <View style={styles.loadingScreen}>
          <View style={[styles.loadingCircle, { backgroundColor: colors.primaryLight }]}>
            <MaterialCommunityIcons name="hospital-building" size={40} color={colors.primary} />
          </View>
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: 16 }}>
            Loading clinic...
          </Text>
        </View>
      </SafeScreen>
    );
  }

  // ── Error ──
  if (error || !clinic) {
    return (
      <SafeScreen>
        <View style={{ paddingHorizontal: 20, paddingTop: 60 }}>
          <EmptyState
            icon="alert-circle-outline"
            title="Clinic not found"
            description={error || 'This clinic could not be loaded.'}
            actionLabel="Go Back"
            onAction={() => navigation.goBack()}
          />
        </View>
      </SafeScreen>
    );
  }

  const address = clinic.address;
  const addressParts = [address?.street, address?.locality, address?.city, address?.state].filter(Boolean);

  return (
    <SafeScreen noPadding scroll>
      {/* ═══════════════════════════════════
          HERO with gradient
      ═══════════════════════════════════ */}
      <LinearGradient
        colors={[palette.primary500, palette.primary700]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroGradient}
      >
        {/* Back */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.heroBackBtn}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>

        {/* Logo */}
        <View style={styles.logoContainer}>
          {clinic.logo && !logoErr ? (
            <Image source={{ uri: resolveMediaUrl(clinic.logo) }} style={styles.clinicLogo} onError={() => setLogoErr(true)} />
          ) : (
            <View style={[styles.clinicLogo, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <MaterialCommunityIcons name="hospital-building" size={36} color="#fff" />
            </View>
          )}
        </View>

        <Text variant="h2" color="#fff" align="center" style={{ marginTop: 14 }}>
          {clinic.name}
        </Text>
        {clinic.clinicCode && (
          <View style={styles.codeBadge}>
            <Text variant="caption" color="rgba(255,255,255,0.8)" style={{ fontWeight: '600' }}>
              Code: {clinic.clinicCode}
            </Text>
          </View>
        )}
      </LinearGradient>

      {/* ═══════════════════════════════════
          QUICK INFO CARDS
      ═══════════════════════════════════ */}
      <View style={styles.quickInfoRow}>
        <View style={[styles.quickInfoCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
          <MaterialCommunityIcons name="doctor" size={22} color={colors.primary} />
          <Text variant="h4" style={{ marginTop: 6 }}>{doctors.length}</Text>
          <Text variant="caption" color={colors.textTertiary}>Doctors</Text>
        </View>
        {address?.city && (
          <View style={[styles.quickInfoCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
            <MaterialCommunityIcons name="map-marker" size={22} color={colors.primary} />
            <Text variant="h4" style={{ marginTop: 6 }} numberOfLines={1}>{address.city}</Text>
            <Text variant="caption" color={colors.textTertiary}>City</Text>
          </View>
        )}
      </View>

      {/* ═══════════════════════════════════
          CONTENT
      ═══════════════════════════════════ */}
      <View style={styles.content}>
        {/* ── Address ── */}
        {addressParts.length > 0 && (
          <View style={styles.infoSection}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>Address</Text>
            </View>
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8, lineHeight: 22 }}>
              {addressParts.join(', ')}
            </Text>
          </View>
        )}

        {/* ── Contact ── */}
        {(clinic.phone || clinic.email) && (
          <View style={styles.infoSection}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="phone-outline" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>Contact</Text>
            </View>
            <View style={styles.contactActions}>
              {clinic.phone && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${clinic.phone}`)}
                  activeOpacity={0.7}
                  style={[styles.contactBtn, { backgroundColor: colors.primaryLight }]}
                >
                  <MaterialCommunityIcons name="phone" size={18} color={colors.primary} />
                  <Text variant="labelSmall" color={colors.primary} style={{ marginLeft: 8 }}>
                    {clinic.phone}
                  </Text>
                </TouchableOpacity>
              )}
              {clinic.email && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`mailto:${clinic.email}`)}
                  activeOpacity={0.7}
                  style={[styles.contactBtn, { backgroundColor: colors.infoLight }]}
                >
                  <MaterialCommunityIcons name="email-outline" size={18} color={colors.info} />
                  <Text variant="labelSmall" color={colors.info} numberOfLines={1} style={{ marginLeft: 8, flex: 1 }}>
                    {clinic.email}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* ── Branches / Locations ── */}
        {branches.length > 0 && (
          <View style={styles.infoSection}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="office-building-marker-outline" size={18} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>
                {branches.length === 1 ? 'Our Location' : `Our Locations (${branches.length})`}
              </Text>
            </View>
            <View style={{ gap: 10, marginTop: 12 }}>
              {branches.map((branch) => {
                const status = getBranchStatus(branch.operatingHours);
                const branchAddr = [branch.address?.street, branch.address?.city, branch.address?.state]
                  .filter(Boolean)
                  .join(', ');
                return (
                  <View
                    key={branch._id}
                    style={[styles.branchCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text variant="label" numberOfLines={2}>{branch.name}</Text>
                      </View>
                      <View style={[styles.branchCodeBadge, { backgroundColor: colors.primaryLight }]}>
                        <Text style={{ fontSize: 10, fontWeight: '600', color: colors.primary }}>{branch.code}</Text>
                      </View>
                    </View>

                    {branchAddr ? (
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 }}>
                        <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textTertiary} style={{ marginTop: 1 }} />
                        <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6, flex: 1, lineHeight: 18 }}>
                          {branchAddr}
                          {branch.address?.zipCode ? ` - ${branch.address.zipCode}` : ''}
                        </Text>
                      </View>
                    ) : null}

                    {branch.phone && (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${branch.phone}`)}
                        activeOpacity={0.7}
                        style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}
                      >
                        <MaterialCommunityIcons name="phone-outline" size={14} color={colors.primary} />
                        <Text variant="caption" color={colors.primary} style={{ marginLeft: 6 }}>
                          {branch.phone}
                        </Text>
                      </TouchableOpacity>
                    )}

                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: status.isOpen ? colors.success : colors.textDisabled },
                          ]}
                        />
                        <Text variant="caption" color={status.isOpen ? colors.success : colors.textTertiary} style={{ marginLeft: 5 }}>
                          {status.label}
                        </Text>
                      </View>
                      <View style={[styles.doctorCountPill, { backgroundColor: colors.backgroundSecondary }]}>
                        <MaterialCommunityIcons name="doctor" size={11} color={colors.textSecondary} />
                        <Text style={{ fontSize: 10, fontWeight: '500', color: colors.textSecondary, marginLeft: 3 }}>
                          {branch.doctorCount} doctor{branch.doctorCount !== 1 ? 's' : ''}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ── Join CTA ── */}
        <View style={styles.ctaSection}>
          <Button
            title="Join This Clinic"
            onPress={handleJoinClinic}
            size="lg"
            fullWidth
          />
          <TouchableOpacity onPress={handleSignIn} style={styles.signInLink} activeOpacity={0.7}>
            <Text variant="body" color={colors.textTertiary}>
              Already a member?{' '}
            </Text>
            <Text variant="label" color={colors.primary}>
              Sign In
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Doctors ── */}
        <View style={styles.doctorsSection}>
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons name="stethoscope" size={18} color={colors.primary} />
            <Text variant="label" style={{ marginLeft: 8 }}>
              Our Doctors ({doctors.length})
            </Text>
          </View>

          {doctors.length === 0 ? (
            <View style={styles.emptyDoctors}>
              <MaterialCommunityIcons name="account-search-outline" size={40} color={colors.textDisabled} />
              <Text variant="body" color={colors.textTertiary} style={{ marginTop: 12 }}>
                No doctors listed yet
              </Text>
            </View>
          ) : (
            <View style={styles.doctorList}>
              {doctors.map((doctor) => (
                <DoctorListItem
                  key={doctor._id}
                  doctor={doctor}
                  colors={colors}
                  onPress={() =>
                    navigation.navigate('DoctorDetail', {
                      doctorId: doctor._id,
                      clinicSlug: slug,
                      doctor: { ...doctor, clinicName: clinic.name },
                    })
                  }
                />
              ))}
            </View>
          )}
        </View>
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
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
  logoContainer: {
    marginTop: 16,
  },
  clinicLogo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  codeBadge: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  qrWelcomeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  qrCtaContainer: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
    alignItems: 'center',
  },
  qrCtaCard: {
    width: '100%',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
  },
  qrBrowseLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 8,
  },
  quickInfoRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: -16,
  },
  quickInfoCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  infoSection: {
    marginTop: 24,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactActions: {
    gap: 8,
    marginTop: 10,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaSection: {
    marginTop: 28,
  },
  signInLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
  },
  doctorsSection: {
    marginTop: 32,
  },
  emptyDoctors: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  doctorList: {
    gap: 8,
    marginTop: 12,
  },
  doctorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  doctorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  doctorMiniStats: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  miniStat: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  branchCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  branchCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  doctorCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
});
