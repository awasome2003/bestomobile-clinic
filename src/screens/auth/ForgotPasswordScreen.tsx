import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';

import { Text, Button, TextInput } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { palette } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation }: Props) {
  const { colors, spacing: s } = useTheme();
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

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
          Reset Password
        </Text>
      </LinearGradient>

        <View style={styles.content}>
          {sent ? (
            /* ══════ SUCCESS STATE ══════ */
            <View style={styles.centerContainer}>
              <View style={[styles.successCircle, { backgroundColor: colors.secondaryLight }]}>
                <MaterialCommunityIcons name="check-circle-outline" size={48} color={colors.success} />
              </View>
              <Text variant="h2" align="center" style={{ marginTop: 28 }}>
                Check your email
              </Text>
              <Text
                variant="body"
                align="center"
                color={colors.textSecondary}
                style={{ marginTop: 10, maxWidth: 300, lineHeight: 22 }}
              >
                If an account exists for{' '}
                <Text variant="label" color={colors.textPrimary}>
                  {email}
                </Text>
                , you'll receive a password reset link shortly.
              </Text>

              <View style={styles.tipCard}>
                <MaterialCommunityIcons name="information-outline" size={16} color={colors.info} />
                <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 8, flex: 1, lineHeight: 18 }}>
                  Check your spam folder if you don't see the email within a few minutes
                </Text>
              </View>

              <Button
                title="Back to Sign In"
                onPress={() => navigation.goBack()}
                variant="outline"
                fullWidth
                style={{ marginTop: 28 }}
              />
            </View>
          ) : (
            /* ══════ FORM STATE ══════ */
            <View style={styles.centerContainer}>
              <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
                <MaterialCommunityIcons name="email-lock-outline" size={40} color={colors.primary} />
              </View>

              <Text variant="h2" style={{ marginTop: 28 }}>
                Forgot password?
              </Text>
              <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 8, maxWidth: 300, lineHeight: 22 }}>
                No worries. Enter your email and we'll send you a link to reset your password.
              </Text>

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
                  autoFocus
                />
                <Button
                  title="Send Reset Link"
                  onPress={handleSubmit}
                  loading={loading}
                  fullWidth
                  style={{ marginTop: s.md }}
                />
              </View>

              {/* Back to login */}
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backToLogin}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="arrow-left" size={16} color={colors.primary} />
                <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>
                  Back to Sign In
                </Text>
              </TouchableOpacity>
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

  /* ── Content ── */
  content: {
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },
  centerContainer: {
    alignItems: 'center',
  },

  /* ── Icons ── */
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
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

  /* ── Form ── */
  formArea: {
    marginTop: 28,
    width: '100%',
  },

  /* ── Tip card ── */
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    padding: 12,
    width: '100%',
  },

  /* ── Back link ── */
  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 28,
    paddingVertical: 8,
  },
});
