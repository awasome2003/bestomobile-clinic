import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePicker from 'react-native-date-picker';
import type { AuthStackParamList, PolicyType } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';

import { Text, Button, TextInput, Chip } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/auth.store';
import { resolveMediaUrl } from '../../utils/media';
import { palette } from '../../theme/colors';
import { calculateAge, MINIMUM_SELF_REGISTRATION_AGE } from '../../utils/age';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const { register, connectToClinic } = useAuth();
  const clinicName = useAuthStore((st) => st.clinicName);
  const clinicCode = useAuthStore((st) => st.clinicCode);
  const clinicId = useAuthStore((st) => st.clinicId);
  const platformPatientEmail = useAuthStore((st) => st.platformPatientEmail);

  const [name, setName] = useState('');
  const [email, setEmail] = useState(platformPatientEmail || '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState<'patient' | 'guardian'>('patient');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [connectMode, setConnectMode] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in all required fields');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!dateOfBirth) {
      setError('Please select your date of birth');
      return;
    }
    // The server enforces this too — this check just explains it before submitting.
    if (calculateAge(dateOfBirth) < MINIMUM_SELF_REGISTRATION_AGE) {
      setError(
        `You must be at least ${MINIMUM_SELF_REGISTRATION_AGE} to create your own account. ` +
        'Ask a parent or guardian to create an account and add you as a dependent.',
      );
      return;
    }
    setError('');
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), phone.trim(), password, role, dateOfBirth.toISOString());
    } catch (err: any) {
      if (err.code === 'PLATFORM_EMAIL_EXISTS') {
        setConnectMode(true);
        setError('This email already has an account. Enter your password to connect to this clinic.');
      } else {
        setError(err.message || 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password');
      return;
    }
    if (!clinicId) {
      setError('Clinic not selected');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await connectToClinic(email.trim(), password, clinicId);
    } catch (err: any) {
      setError(err.message || 'Connection failed');
    } finally {
      setLoading(false);
    }
  };

  const logoUri = resolveMediaUrl(route.params?.clinicLogo);
  const [logoErr, setLogoErr] = useState(false);
  const displayClinicName = route.params?.clinicName || clinicName;
  const displayClinicCode = route.params?.clinicCode || clinicCode;

  // Password strength
  const hasLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const strengthScore = [hasLength, hasUpper, hasNumber].filter(Boolean).length;
  const strengthLabel = strengthScore <= 1 ? 'Weak' : strengthScore === 2 ? 'Medium' : 'Strong';
  const strengthColor =
    strengthScore <= 1 ? colors.error : strengthScore === 2 ? colors.warning : colors.success;

  return (
    <SafeScreen noPadding scroll>
      {/* ══════ HEADER ══════ */}
      <LinearGradient
        colors={[palette.primary600, palette.primary700]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.headerGradient}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <Text variant="h3" color="#fff" style={{ flex: 1, marginLeft: 12 }}>
          {connectMode ? 'Connect Account' : 'Create Account'}
        </Text>
      </LinearGradient>

        <View style={styles.content}>
          {/* ══════ CLINIC BANNER ══════ */}
          {displayClinicName ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('JoinClinic')}
              activeOpacity={0.7}
              style={[styles.clinicBanner, { backgroundColor: colors.primaryLight }]}
            >
              <View style={[styles.clinicLogoWrap, { backgroundColor: colors.surface }]}>
                {logoUri && !logoErr ? (
                  <Image source={{ uri: logoUri }} style={styles.clinicLogoImg} resizeMode="contain" onError={() => setLogoErr(true)} />
                ) : (
                  <MaterialCommunityIcons name="hospital-building" size={20} color={colors.primary} />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="label">{displayClinicName}</Text>
                {displayClinicCode ? (
                  <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 1 }}>
                    {displayClinicCode}
                  </Text>
                ) : null}
              </View>
              <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                Change
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* ══════ ERROR ══════ */}
          {error ? (
            <View style={[styles.errorCard, { backgroundColor: colors.errorLight, borderColor: colors.error }]}>
              <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.error} />
              <Text variant="bodySmall" color={colors.error} style={{ flex: 1, marginLeft: 8 }}>
                {error}
              </Text>
            </View>
          ) : null}

          {connectMode ? (
            /* ══════════════════════════════
               CONNECT MODE
            ══════════════════════════════ */
            <View style={styles.section}>
              <View style={[styles.sectionIcon, { backgroundColor: colors.infoLight }]}>
                <MaterialCommunityIcons name="link-variant" size={28} color={colors.info} />
              </View>
              <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 12, maxWidth: 300 }}>
                Enter your existing password to connect this clinic to your account
              </Text>

              <View style={styles.formSection}>
                <TextInput
                  label="Email"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    setError('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={false}
                />
                <TextInput
                  label="Password"
                  placeholder="Enter your account password"
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    setError('');
                  }}
                  secureTextEntry={!showPassword}
                  rightIcon={
                    <Text variant="caption" color={colors.primary}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  }
                  onRightIconPress={() => setShowPassword(!showPassword)}
                />
              </View>

              <Button
                title="Connect & Join"
                onPress={handleConnect}
                loading={loading}
                fullWidth
                style={{ marginTop: s.lg }}
              />
              <TouchableOpacity
                onPress={() => {
                  setConnectMode(false);
                  setError('');
                }}
                style={{ marginTop: s.md, alignSelf: 'center' }}
              >
                <Text variant="labelSmall" color={colors.primary}>
                  Create a new account instead
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* ══════════════════════════════
               REGISTRATION FORM
            ══════════════════════════════ */
            <>
              {/* ── Role Selector ── */}
              <View style={styles.roleSection}>
                <Text variant="label" color={colors.textSecondary}>
                  I am a
                </Text>
                <View style={styles.roleRow}>
                  <TouchableOpacity onPress={() => setRole('patient')} style={{ flex: 1 }} activeOpacity={0.7}>
                    <Chip label="Patient" selected={role === 'patient'} onPress={() => setRole('patient')} />
                    <Text variant="caption" color={colors.textTertiary} align="center" style={{ marginTop: 4 }}>
                      Booking for myself
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setRole('guardian')} style={{ flex: 1 }} activeOpacity={0.7}>
                    <Chip label="Guardian" selected={role === 'guardian'} onPress={() => setRole('guardian')} />
                    <Text variant="caption" color={colors.textTertiary} align="center" style={{ marginTop: 4 }}>
                      Booking for someone else
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* ── Form Fields ── */}
              <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                <TextInput
                  label="Full Name"
                  placeholder="John Doe"
                  value={name}
                  onChangeText={(t) => {
                    setName(t);
                    setError('');
                  }}
                  autoCapitalize="words"
                />
                <TextInput
                  label="Email"
                  placeholder="you@example.com"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    setError('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TextInput
                  label="Phone"
                  placeholder="9876543210"
                  value={phone}
                  onChangeText={(t) => {
                    setPhone(t);
                    setError('');
                  }}
                  keyboardType="phone-pad"
                  maxLength={10}
                />

                {/* ── Date of Birth ──
                    Required: under-18s cannot hold their own login, they are
                    added as a dependent by a guardian. Server enforces this too. */}
                <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 6, marginTop: 4 }}>
                  Date of Birth
                </Text>
                <TouchableOpacity
                  style={[styles.dateInput, { backgroundColor: colors.backgroundSecondary }]}
                  onPress={() => setShowDatePicker(true)}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="calendar" size={18} color={colors.textTertiary} />
                  <Text
                    variant="body"
                    color={dateOfBirth ? colors.textPrimary : colors.textTertiary}
                    style={{ marginLeft: 10, flex: 1 }}
                  >
                    {dateOfBirth
                      ? dateOfBirth.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                      : 'Select date'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
                <DatePicker
                  modal
                  open={showDatePicker}
                  date={dateOfBirth || new Date(1995, 0, 1)}
                  mode="date"
                  maximumDate={new Date()}
                  onConfirm={(d) => { setShowDatePicker(false); setDateOfBirth(d); setError(''); }}
                  onCancel={() => setShowDatePicker(false)}
                />
                <TextInput
                  label="Password"
                  placeholder="Min 8 characters"
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    setError('');
                  }}
                  secureTextEntry={!showPassword}
                  rightIcon={
                    <Text variant="caption" color={colors.primary}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  }
                  onRightIconPress={() => setShowPassword(!showPassword)}
                />
                {/* Strength meter */}
                {password.length > 0 && (
                  <View style={styles.strengthRow}>
                    <View style={[styles.strengthTrack, { backgroundColor: colors.borderLight }]}>
                      <View
                        style={[
                          styles.strengthFill,
                          { width: `${(strengthScore / 3) * 100}%`, backgroundColor: strengthColor },
                        ]}
                      />
                    </View>
                    <Text
                      variant="caption"
                      style={{ marginLeft: 10, color: strengthColor, fontWeight: '600' }}
                    >
                      {strengthLabel}
                    </Text>
                  </View>
                )}
                <TextInput
                  label="Confirm Password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChangeText={(t) => {
                    setConfirmPassword(t);
                    setError('');
                  }}
                  secureTextEntry={!showConfirmPassword}
                  rightIcon={
                    <Text variant="caption" color={colors.primary}>
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </Text>
                  }
                  onRightIconPress={() => setShowConfirmPassword(!showConfirmPassword)}
                />
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <Text variant="caption" color={colors.error} style={{ marginTop: -4 }}>
                    Passwords do not match
                  </Text>
                )}
              </View>

              {/* ── Terms ── */}
              <Text
                variant="caption"
                color={colors.textTertiary}
                align="center"
                style={{ marginTop: s.lg, lineHeight: 20, paddingHorizontal: 8 }}
              >
                By creating an account, you agree to our{' '}
                <Text
                  variant="caption"
                  color={colors.primary}
                  onPress={() => navigation.navigate('Policy', { type: 'terms' as PolicyType })}
                >
                  Terms & Conditions
                </Text>
                {' '}and{' '}
                <Text
                  variant="caption"
                  color={colors.primary}
                  onPress={() => navigation.navigate('Policy', { type: 'privacy' as PolicyType })}
                >
                  Privacy Policy
                </Text>
              </Text>

              {/* ── CTA ── */}
              <Button
                title="Create Account"
                onPress={handleRegister}
                loading={loading}
                fullWidth
                size="lg"
                style={{ marginTop: s.lg }}
              />
            </>
          )}

          {/* ── Footer ── */}
          <View style={styles.footer}>
            <Text variant="body" color={colors.textTertiary}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('UnifiedLogin')}>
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
  /* ── Header ── */
  headerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Content ── */
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },

  /* ── Clinic banner ── */
  clinicBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
  },
  clinicLogoWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  clinicLogoImg: {
    width: 34,
    height: 34,
  },

  /* ── Error ── */
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },

  /* ── Connect mode ── */
  section: {
    alignItems: 'center',
    marginTop: 16,
  },
  sectionIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formSection: {
    width: '100%',
    marginTop: 20,
  },

  /* ── Date of Birth ── */
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 4,
  },

  /* ── Role ── */
  roleSection: {
    marginTop: 4,
    marginBottom: 16,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },

  /* ── Form card ── */
  formCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },

  /* ── Strength ── */
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: 8,
  },
  strengthTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },

  /* ── Footer ── */
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
    marginBottom: 16,
  },
});
