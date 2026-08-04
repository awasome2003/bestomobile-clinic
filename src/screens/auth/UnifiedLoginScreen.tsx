import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Image,
  FlatList,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';

import { Text, Button, TextInput } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { authApi } from '../../api/auth.api';
import { resolveMediaUrl } from '../../utils/media';
import { palette } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'UnifiedLogin'>;

type Step = 'email' | 'clinic_picker' | 'password';

interface ClinicOption {
  clinicId: string;
  clinicName: string;
  clinicLogo: string | null;
  clinicCode: string;
  role: string;
}

export function UnifiedLoginScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const { setAuth, setClinicContext, deviceId } = useAuthStore();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(route.params?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [selectedClinic, setSelectedClinic] = useState<ClinicOption | null>(null);
  const [selectedLogoErr, setSelectedLogoErr] = useState(false);
  const [failedLogos, setFailedLogos] = useState<Set<string>>(new Set());

  const slideAnim = useRef(new Animated.Value(0)).current;

  // Pre-select clinic from route params + auto-advance for QR smart routing
  useEffect(() => {
    if (route.params?.clinicId && route.params?.clinicName && route.params?.clinicCode) {
      const clinic = {
        clinicId: route.params.clinicId,
        clinicName: route.params.clinicName,
        clinicLogo: route.params.clinicLogo || null,
        clinicCode: route.params.clinicCode,
        role: '',
      };
      setSelectedClinic(clinic);

      // If email is also provided (from QR smart routing), skip to password step
      if (route.params.email) {
        setEmail(route.params.email);
        setTimeout(() => animateToStep('password'), 300);
      }
    }
  }, [route.params]);

  const animateToStep = useCallback(
    (target: Step) => {
      const toValue = target === 'email' ? 0 : target === 'clinic_picker' ? 1 : 2;
      Animated.timing(slideAnim, {
        toValue,
        duration: 250,
        useNativeDriver: true,
      }).start();
      setStep(target);
      setError('');
    },
    [slideAnim],
  );

  // ── Step 1: Email lookup ──
  const handleEmailSubmit = useCallback(async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');

    if (selectedClinic) {
      animateToStep('password');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.lookupEmail(trimmed);
      if (!res.data.found || !res.data.clinics?.length) {
        if (res.data.hasPlatformIdentity) {
          setError("Your account isn't connected to a clinic yet. Join a clinic to continue.");
        } else {
          setError('No account found with this email');
        }
        return;
      }
      setClinics(res.data.clinics);
      if (res.data.clinics.length === 1) {
        setSelectedClinic(res.data.clinics[0]);
        animateToStep('password');
      } else {
        animateToStep('clinic_picker');
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, [email, selectedClinic, animateToStep]);

  // ── Step 2: Select clinic ──
  const handleClinicSelect = useCallback(
    (clinic: ClinicOption) => {
      setSelectedClinic(clinic);
      setSelectedLogoErr(false);
      animateToStep('password');
    },
    [animateToStep],
  );

  // ── Step 3: Login ──
  const handleLogin = useCallback(async () => {
    if (!password) {
      setError('Please enter your password');
      return;
    }
    if (!selectedClinic) return;

    setError('');
    setLoading(true);
    try {
      const res = await authApi.loginByClinicId({
        clinicId: selectedClinic.clinicId,
        email: email.trim().toLowerCase(),
        password,
        deviceId,
      });

      const clinicData = res.data.clinic;
      const slug = clinicData?.slug || '';

      if (clinicData) {
        setClinicContext({
          slug,
          clinicName: clinicData.clinicName,
          clinicLogo: clinicData.clinicLogo || undefined,
          clinicCode: clinicData.clinicCode,
          clinicId: clinicData.clinicId,
        });
      }

      await setAuth({
        user: res.data.user,
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
        tenantSlug: slug,
      });

      // Store email for this clinic so QR smart routing can skip email step next time
      if (selectedClinic.clinicId) {
        useAuthStore.getState().setLastEmailForClinic(
          selectedClinic.clinicId,
          email.trim().toLowerCase(),
        );
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  }, [password, selectedClinic, email, deviceId, setAuth, setClinicContext]);

  const handleBack = useCallback(() => {
    if (step === 'password') {
      setPassword('');
      if (clinics.length > 1) {
        animateToStep('clinic_picker');
      } else {
        animateToStep('email');
      }
    } else if (step === 'clinic_picker') {
      animateToStep('email');
    } else {
      if (selectedClinic) {
        setSelectedClinic(null);
      }
      navigation.goBack();
    }
  }, [step, clinics.length, selectedClinic, animateToStep, navigation]);

  const stepIndex = step === 'email' ? 0 : step === 'clinic_picker' ? 1 : 2;

  return (
    <SafeScreen noPadding scroll>
      {/* ══════ HEADER with gradient accent ══════ */}
      <LinearGradient
        colors={[palette.primary600, palette.primary700]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.headerGradient}
      >
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} activeOpacity={0.7}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <Text variant="h3" color="#fff" style={{ flex: 1, marginLeft: 12 }}>
          Sign In
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('ClinicCode', { returnTo: 'UnifiedLogin' })}
          style={styles.headerQrBtn}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="qrcode-scan" size={20} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      {/* ══════ PROGRESS LINE ══════ */}
      <View style={[styles.progressTrack, { backgroundColor: colors.borderLight }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: colors.primary,
              width: `${((stepIndex + 1) / 3) * 100}%`,
            },
          ]}
        />
      </View>

        <View style={styles.content}>
          {/* ══════════════════════════════
              STEP 1: EMAIL
          ══════════════════════════════ */}
          {step === 'email' && (
            <View style={styles.stepContainer}>
              {/* Icon */}
              <View style={[styles.stepIcon, { backgroundColor: colors.primaryLight }]}>
                <MaterialCommunityIcons name="email-outline" size={32} color={colors.primary} />
              </View>

              <Text variant="h2" style={{ marginTop: 24 }}>
                Welcome back
              </Text>
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: 6 }}>
                Enter your email to get started
              </Text>

              {/* Pre-selected clinic banner */}
              {selectedClinic && (
                <View style={[styles.clinicBanner, { backgroundColor: colors.primaryLight, borderColor: colors.primaryLight }]}>
                  <View style={[styles.clinicBannerLogo, { backgroundColor: colors.surface }]}>
                    {selectedClinic.clinicLogo && !selectedLogoErr ? (
                      <Image
                        source={{ uri: resolveMediaUrl(selectedClinic.clinicLogo) }}
                        style={styles.clinicBannerLogoImg}
                        resizeMode="contain"
                        onError={() => setSelectedLogoErr(true)}
                      />
                    ) : (
                      <MaterialCommunityIcons name="hospital-building" size={16} color={colors.primary} />
                    )}
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text variant="labelSmall">{selectedClinic.clinicName}</Text>
                    <Text variant="caption" color={colors.textTertiary}>
                      {selectedClinic.clinicCode}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="check-circle" size={16} color={colors.primary} />
                </View>
              )}

              {/* Error */}
              {error ? (
                <View style={[styles.errorCard, { backgroundColor: colors.errorLight, borderColor: colors.error }]}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.error} />
                  <Text variant="bodySmall" color={colors.error} style={{ marginLeft: 8, flex: 1 }}>
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* Form */}
              <View style={styles.formArea}>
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
                  autoFocus
                />
                <Button
                  title="Continue"
                  onPress={handleEmailSubmit}
                  loading={loading}
                  fullWidth
                  style={{ marginTop: s.md }}
                />
              </View>

              {/* Footer */}
              <View style={styles.footer}>
                <Text variant="body" color={colors.textTertiary}>
                  New here?{' '}
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('JoinClinic')}>
                  <Text variant="label" color={colors.primary}>
                    Join a Clinic
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ══════════════════════════════
              STEP 2: CLINIC PICKER
          ══════════════════════════════ */}
          {step === 'clinic_picker' && (
            <View style={styles.stepContainer}>
              <View style={[styles.stepIcon, { backgroundColor: colors.primaryLight }]}>
                <MaterialCommunityIcons name="hospital-building" size={32} color={colors.primary} />
              </View>

              <Text variant="h2" style={{ marginTop: 24 }}>
                Choose Your Clinic
              </Text>
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: 6 }}>
                Your email is linked to multiple clinics
              </Text>

              <FlatList
                data={clinics}
                keyExtractor={(item) => item.clinicId}
                scrollEnabled={false}
                style={{ marginTop: 20, width: '100%' }}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => handleClinicSelect(item)}
                    activeOpacity={0.7}
                    style={[styles.clinicPickerCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
                  >
                    <View style={[styles.clinicPickerLogo, { backgroundColor: colors.primaryLight }]}>
                      {item.clinicLogo && !failedLogos.has(item.clinicId) ? (
                        <Image
                          source={{ uri: resolveMediaUrl(item.clinicLogo) }}
                          style={styles.clinicPickerLogoImg}
                          resizeMode="contain"
                          onError={() => setFailedLogos(prev => new Set(prev).add(item.clinicId))}
                        />
                      ) : (
                        <MaterialCommunityIcons name="hospital-building" size={22} color={colors.primary} />
                      )}
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text variant="h4">{item.clinicName}</Text>
                      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                        {item.clinicCode}
                      </Text>
                    </View>
                    <View style={[styles.selectBtn, { backgroundColor: colors.primaryLight }]}>
                      <MaterialCommunityIcons name="chevron-right" size={18} color={colors.primary} />
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {/* ══════════════════════════════
              STEP 3: PASSWORD
          ══════════════════════════════ */}
          {step === 'password' && (
            <View style={styles.stepContainer}>
              <View style={[styles.stepIcon, { backgroundColor: colors.primaryLight }]}>
                <MaterialCommunityIcons name="lock-outline" size={32} color={colors.primary} />
              </View>

              <Text variant="h2" style={{ marginTop: 24 }}>
                Enter Password
              </Text>

              {/* Selected clinic banner */}
              {selectedClinic && (
                <TouchableOpacity
                  onPress={handleBack}
                  activeOpacity={0.7}
                  style={[styles.clinicBanner, { backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight }]}
                >
                  <View style={[styles.clinicBannerLogo, { backgroundColor: colors.primaryLight }]}>
                    {selectedClinic.clinicLogo && !selectedLogoErr ? (
                      <Image
                        source={{ uri: resolveMediaUrl(selectedClinic.clinicLogo) }}
                        style={styles.clinicBannerLogoImg}
                        resizeMode="contain"
                        onError={() => setSelectedLogoErr(true)}
                      />
                    ) : (
                      <MaterialCommunityIcons name="hospital-building" size={16} color={colors.primary} />
                    )}
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text variant="labelSmall">{selectedClinic.clinicName}</Text>
                    <Text variant="caption" color={colors.textTertiary}>
                      {selectedClinic.clinicCode}
                    </Text>
                  </View>
                  <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
                    Change
                  </Text>
                </TouchableOpacity>
              )}

              {/* Error */}
              {error ? (
                <View style={[styles.errorCard, { backgroundColor: colors.errorLight, borderColor: colors.error }]}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.error} />
                  <Text variant="bodySmall" color={colors.error} style={{ marginLeft: 8, flex: 1 }}>
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* Form */}
              <View style={styles.formArea}>
                <TextInput
                  label="Password"
                  placeholder="Enter your password"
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
                  autoFocus
                />
                <TouchableOpacity
                  onPress={() => navigation.navigate('ForgotPassword')}
                  style={{ alignSelf: 'flex-end', marginTop: s.xs, paddingVertical: 4 }}
                >
                  <Text variant="labelSmall" color={colors.primary}>
                    Forgot password?
                  </Text>
                </TouchableOpacity>
                <Button
                  title="Sign In"
                  onPress={handleLogin}
                  loading={loading}
                  fullWidth
                  style={{ marginTop: s.md }}
                />
              </View>
            </View>
          )}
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
  headerQrBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Progress ── */
  progressTrack: {
    height: 3,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },

  /* ── Content ── */
  content: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 40,
  },
  stepContainer: {
    alignItems: 'center',
    paddingTop: 32,
  },
  stepIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Form ── */
  formArea: {
    marginTop: 24,
    width: '100%',
  },

  /* ── Clinic banner ── */
  clinicBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 16,
    width: '100%',
  },
  clinicBannerLogo: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  clinicBannerLogoImg: {
    width: 26,
    height: 26,
  },

  /* ── Error ── */
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
    width: '100%',
  },

  /* ── Clinic picker ── */
  clinicPickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  clinicPickerLogo: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  clinicPickerLogoImg: {
    width: 36,
    height: 36,
  },
  selectBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Links ── */
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
});
