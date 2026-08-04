import React, { useState, useEffect } from 'react';
import {
  View, StyleSheet, TouchableOpacity,
  Platform, StatusBar, Animated, Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { KeyboardAwareView } from '../../components/layout/KeyboardAwareView';
import { Text, Button, TextInput } from '../../components/ui';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/auth.store';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { authApi } from '../../api/auth.api';
import { tenantApi } from '../../api/tenant.api';
import { resolveMediaUrl } from '../../utils/media';

type Props = NativeStackScreenProps<AuthStackParamList, 'DoctorLogin'>;

/* ── Helper ── */
function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Screen ── */
export function DoctorLoginScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const { login } = useAuth();
  const tenantSlug = useAuthStore((st) => st.tenantSlug);
  const clinicId = useAuthStore((st) => st.clinicId);
  const setClinicContext = useAuthStore((st) => st.setClinicContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [clinicLogo, setClinicLogo] = useState<string | null>(null);
  const [clinicName, setClinicName] = useState<string | null>(null);

  // Clinic code inline input
  const [clinicCode, setClinicCode] = useState('');
  const [codeResolved, setCodeResolved] = useState(false);
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState('');

  const hasClinic = !!(clinicId || tenantSlug);

  // Apply tenantSlug from route params if provided
  useEffect(() => {
    if (route.params?.tenantSlug) {
      useAuthStore.getState().setTenantSlug(route.params.tenantSlug);
    }
  }, [route.params?.tenantSlug]);

  // Fetch clinic details (logo, name) when tenantSlug changes
  useEffect(() => {
    if (!tenantSlug) {
      if (!clinicId) {
        setClinicLogo(null);
        setClinicName(null);
      }
      return;
    }
    tenantApi.getTenantBySlug(tenantSlug)
      .then((res) => {
        setClinicLogo(res.data?.logo || null);
        setClinicName(res.data?.name || null);
      })
      .catch(() => {
        setClinicLogo(null);
        setClinicName(null);
      });
  }, [tenantSlug, clinicId]);

  // Resolve clinic code inline
  const handleResolveCode = async () => {
    const trimmed = clinicCode.trim().toUpperCase();
    if (!trimmed || trimmed.length < 4) {
      setCodeError('Please enter a valid clinic code');
      return;
    }
    setCodeError('');
    setCodeLoading(true);
    try {
      const res = await authApi.resolveClinicCode(trimmed);
      if (!res.data.found || !res.data.clinicId) {
        setCodeError('Invalid clinic code. Please try again.');
        return;
      }
      setClinicContext({
        slug: '',
        clinicName: res.data.clinicName!,
        clinicLogo: res.data.clinicLogo,
        clinicCode: res.data.clinicCode!,
        clinicId: res.data.clinicId,
      });
      setClinicName(res.data.clinicName || null);
      setClinicLogo(res.data.clinicLogo || null);
      setCodeResolved(true);
      setCodeError('');
    } catch (err: any) {
      setCodeError(err.message || 'Could not resolve clinic code');
    } finally {
      setCodeLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!hasClinic && !codeResolved) {
      setError('Please enter your clinic code first');
      return;
    }
    if (!email.trim() || !password) {
      setError('Please enter email and password');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen noPadding scroll>
      {/* ── Hero ── */}
      <GradientHeader height={240}>
        <View style={styles.heroContent}>
          <View style={styles.logoCircle}>
            {clinicLogo ? (
              <Image
                source={{ uri: resolveMediaUrl(clinicLogo) }}
                style={{ width: 74, height: 74 }}
                resizeMode="contain"
              />
            ) : (
              <MaterialCommunityIcons name="hospital-building" size={40} color="#009688" />
            )}
          </View>
          <Text variant="h1" color="#fff" style={{ marginTop: s.md }} align="center">
            {clinicName || 'Staff Portal'}
          </Text>
          <Text
            variant="body"
            color="rgba(255,255,255,0.8)"
            align="center"
            style={{ marginTop: s.xs }}
          >
            Sign in to your staff account
          </Text>
        </View>
      </GradientHeader>

      {/* ── Body ── */}
      <View style={styles.body}>
        <KeyboardAwareView>
          {/* Clinic indicator — show banner if clinic is set */}
          <AnimatedSection delay={100}>
            {hasClinic ? (
              <TouchableOpacity
                onPress={() => navigation.navigate('ClinicSelection')}
                style={[styles.clinicBanner, { backgroundColor: colors.primaryLight, borderRadius: 12 }]}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="hospital-building" size={18} color={colors.primary} />
                <Text variant="label" color={colors.primary} style={{ flex: 1, marginLeft: 8 }}>
                  {clinicName || clinicCode || tenantSlug}
                </Text>
                <Text variant="caption" color={colors.primary}>Change</Text>
              </TouchableOpacity>
            ) : (
              /* No clinic set — show inline clinic code input */
              <View style={[styles.clinicCodeSection, { borderColor: colors.border, borderRadius: 12 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <MaterialCommunityIcons name="hospital-building" size={18} color={colors.primary} />
                  <Text variant="label" color={colors.textPrimary} style={{ marginLeft: 8 }}>
                    Enter your clinic code
                  </Text>
                </View>
                <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 12 }}>
                  Ask your clinic administrator for the code (e.g. SMILE2847)
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <TextInput
                      placeholder="e.g. SMILE2847"
                      value={clinicCode}
                      onChangeText={(t) => { setClinicCode(t); setCodeError(''); setCodeResolved(false); }}
                      autoCapitalize="characters"
                      autoCorrect={false}
                    />
                  </View>
                  <Button
                    title={codeResolved ? 'Done' : 'Verify'}
                    onPress={handleResolveCode}
                    loading={codeLoading}
                    disabled={codeResolved}
                    size="md"
                    style={{ marginTop: 4 }}
                  />
                </View>
                {codeError ? (
                  <Text variant="bodySmall" color={colors.error} style={{ marginTop: 4 }}>
                    {codeError}
                  </Text>
                ) : null}
                {codeResolved && clinicName ? (
                  <View style={[styles.codeSuccessBadge, { backgroundColor: colors.primaryLight }]}>
                    <MaterialCommunityIcons name="check-circle" size={16} color={colors.primary} />
                    <Text variant="labelSmall" color={colors.primary} style={{ marginLeft: 6 }}>
                      {clinicName}
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  onPress={() => navigation.navigate('ClinicSelection')}
                  style={{ marginTop: 12, alignSelf: 'center' }}
                  activeOpacity={0.7}
                >
                  <Text variant="caption" color={colors.primary}>
                    Or select a clinic from the list
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </AnimatedSection>

          {/* Error */}
          {error ? (
            <AnimatedSection delay={150}>
              <Text variant="bodySmall" color={colors.error} style={{ marginBottom: s.md }}>
                {error}
              </Text>
            </AnimatedSection>
          ) : null}

          {/* Form */}
          <AnimatedSection delay={200}>
            <TextInput
              label="Email"
              placeholder="doctor@clinic.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <TextInput
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              rightIcon={
                <Text variant="caption" color={colors.primary}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              }
              onRightIconPress={() => setShowPassword(!showPassword)}
            />

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              fullWidth
              style={{ marginTop: s.sm }}
            />
          </AnimatedSection>

          {/* Forgot Password */}
          <AnimatedSection delay={300}>
            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              style={{ marginTop: s.md, alignSelf: 'center' }}
            >
              <Text variant="label" color={colors.primary}>Forgot password?</Text>
            </TouchableOpacity>
          </AnimatedSection>

          {/* Footer — Patient Login (no register link) */}
          <AnimatedSection delay={400}>
            <View style={styles.footer}>
              <Text variant="body" color={colors.textTertiary}>Not a staff member? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login', {})}>
                <Text variant="label" color={colors.primary}>Patient Login</Text>
              </TouchableOpacity>
            </View>
          </AnimatedSection>
        </KeyboardAwareView>
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  heroContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) + 12 : 12,
    paddingHorizontal: 20,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  clinicBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 16,
  },
  clinicCodeSection: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  codeSuccessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
  },
});
