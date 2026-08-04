import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { KeyboardAwareView } from '../../components/layout/KeyboardAwareView';
import { Text, Button, TextInput } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/auth.store';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const { login } = useAuth();
  const tenantSlug = useAuthStore((st) => st.tenantSlug);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Apply tenantSlug from route params if provided
  useEffect(() => {
    if (route.params?.tenantSlug) {
      useAuthStore.getState().setTenantSlug(route.params.tenantSlug);
    }
  }, [route.params?.tenantSlug]);

  const handleLogin = async () => {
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
    <SafeScreen>
      <KeyboardAwareView>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text variant="h1">Welcome back</Text>
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: s.xs }}>
              Sign in to continue
            </Text>
          </View>

          {/* Clinic indicator */}
          {tenantSlug && (
            <TouchableOpacity
              onPress={() => navigation.navigate('ClinicSelection')}
              style={[styles.clinicBanner, { backgroundColor: colors.primaryLight, borderRadius: 12 }]}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="hospital-building" size={18} color={colors.primary} />
              <Text variant="label" color={colors.primary} style={{ flex: 1, marginLeft: 8 }}>
                {tenantSlug}
              </Text>
              <Text variant="caption" color={colors.primary}>Change</Text>
            </TouchableOpacity>
          )}

          {error ? <Text variant="bodySmall" color={colors.error} style={{ marginBottom: s.md }}>{error}</Text> : null}

          <TextInput
            label="Email"
            placeholder="you@example.com"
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
            rightIcon={<Text variant="caption" color={colors.primary}>{showPassword ? 'Hide' : 'Show'}</Text>}
            onRightIconPress={() => setShowPassword(!showPassword)}
          />

          <Button title="Sign In" onPress={handleLogin} loading={loading} fullWidth style={{ marginTop: s.sm }} />

          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotPassword')}
            style={{ marginTop: s.md, alignSelf: 'center' }}
          >
            <Text variant="label" color={colors.primary}>Forgot password?</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text variant="body" color={colors.textTertiary}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text variant="label" color={colors.primary}>Sign Up</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('DoctorLogin', {})}
            style={{ marginTop: s.md, alignSelf: 'center' }}
          >
            <Text variant="caption" color={colors.textTertiary}>
              Staff member? <Text variant="caption" color={colors.primary}>Staff Login</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', paddingVertical: 48 },
  header: { marginBottom: 32 },
  clinicBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 16,
  },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32 },
});
