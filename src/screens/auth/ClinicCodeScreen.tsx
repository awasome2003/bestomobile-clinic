import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  Linking,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCodeScanner,
} from 'react-native-vision-camera';
import type { AuthStackParamList } from '../../types/navigation';
import { Text, Button, TextInput } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { authApi } from '../../api/auth.api';

type Props = NativeStackScreenProps<AuthStackParamList, 'ClinicCode'>;

const { width: SCREEN_W } = Dimensions.get('window');
const SCAN_WINDOW = SCREEN_W * 0.62;

export function ClinicCodeScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const setClinicContext = useAuthStore((st) => st.setClinicContext);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');

  const returnTo = route.params?.returnTo || 'UnifiedLogin';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [scanActive, setScanActive] = useState(true);
  const [mode, setMode] = useState<'scanner' | 'manual'>('scanner');
  const [manualCode, setManualCode] = useState('');
  const processing = useRef(false);

  // Scan line animation
  const scanLineY = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineY, {
          toValue: SCAN_WINDOW - 4,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineY, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [scanLineY]);

  // Request camera permission
  useEffect(() => {
    if (!hasPermission) requestPermission();
  }, [hasPermission, requestPermission]);

  // Auto-resolve deep link code
  useEffect(() => {
    if (route.params?.code) {
      resolveAndNavigate(route.params.code.toUpperCase());
    }
  }, [route.params?.code]);

  // ── Resolve clinic code ──
  const resolveAndNavigate = useCallback(
    async (clinicCode: string) => {
      setError('');
      setLoading(true);
      setScanActive(false);
      try {
        const res = await authApi.resolveClinicCode(clinicCode);
        if (!res.data.found || !res.data.clinicId) {
          setError('Invalid clinic code. Please try again.');
          processing.current = false;
          setScanActive(true);
          return;
        }

        const { clinicId, clinicName, clinicLogo, clinicCode: resolvedCode } = res.data;

        setClinicContext({
          slug: '',
          clinicName: clinicName!,
          clinicLogo: clinicLogo,
          clinicCode: resolvedCode!,
          clinicId: clinicId,
        });

        if (returnTo === 'Register') {
          navigation.navigate('Register', {
            clinicId,
            clinicName: clinicName!,
            clinicCode: resolvedCode!,
            clinicLogo: clinicLogo || undefined,
          });
          return;
        }

        // Smart routing: check if we have a stored email for this clinic
        const storedEmail = useAuthStore.getState().getLastEmailForClinic(clinicId);

        if (storedEmail) {
          // Returning user — skip email step, go straight to password
          navigation.navigate('UnifiedLogin', {
            clinicId,
            clinicName: clinicName!,
            clinicCode: resolvedCode!,
            clinicLogo: clinicLogo || undefined,
            email: storedEmail,
          });
        } else {
          // New user for this clinic — show clinic detail with Sign In / Create Account
          navigation.navigate('ClinicDetail', {
            clinicId,
            clinicName: clinicName!,
            clinicCode: resolvedCode!,
            clinicLogo: clinicLogo || undefined,
            source: 'qr',
          });
        }
      } catch (err: any) {
        setError(err.message || 'Something went wrong');
        processing.current = false;
        setScanActive(true);
      } finally {
        setLoading(false);
      }
    },
    [navigation, setClinicContext, returnTo],
  );

  const handleManualSubmit = useCallback(() => {
    const trimmed = manualCode.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter a clinic code');
      return;
    }
    resolveAndNavigate(trimmed);
  }, [manualCode, resolveAndNavigate]);

  const switchToManual = useCallback(() => {
    setScanActive(false);
    setMode('manual');
    setError('');
  }, []);

  const switchToScanner = useCallback(() => {
    setMode('scanner');
    setScanActive(true);
    setError('');
    processing.current = false;
  }, []);

  // QR scanner
  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: (codes) => {
      if (processing.current || !scanActive) return;
      const value = codes[0]?.value;
      if (!value) return;
      processing.current = true;

      let parsedCode = value;
      const match = value.match(/bestoclinic:\/\/clinic\/([A-Za-z0-9]+)/i);
      if (match) parsedCode = match[1];
      resolveAndNavigate(parsedCode.toUpperCase());
    },
  });

  // ── No camera permission / Manual mode ──
  if (!hasPermission || !device || mode === 'manual') {
    const isManualChoice = mode === 'manual' && hasPermission && !!device;

    return (
      <View style={[styles.fallback, { backgroundColor: colors.background }]}>
        {/* Back */}
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.fallbackBackBtn, { top: Platform.OS === 'ios' ? 56 : 16 }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.fallbackContent}>
          {/* Icon */}
          <View style={[styles.manualIcon, { backgroundColor: colors.primaryLight }]}>
            <MaterialCommunityIcons
              name={isManualChoice ? 'pound-box-outline' : 'camera-off'}
              size={40}
              color={colors.primary}
            />
          </View>

          <Text variant="h2" style={{ marginTop: 24 }} align="center">
            {isManualChoice ? 'Enter Clinic Code' : 'Camera Access Required'}
          </Text>
          <Text
            variant="body"
            color={colors.textSecondary}
            align="center"
            style={{ marginTop: 8, maxWidth: 300, lineHeight: 22 }}
          >
            {isManualChoice
              ? 'Type the code shared by your clinic (e.g. SMILE2847)'
              : 'Allow camera access to scan your clinic\'s QR code'}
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

          {isManualChoice ? (
            /* ── Manual code entry ── */
            <View style={{ marginTop: 24, width: '100%', maxWidth: 320 }}>
              <TextInput
                label="Clinic Code"
                placeholder="e.g. SMILE2847"
                value={manualCode}
                onChangeText={(t) => {
                  setManualCode(t.toUpperCase());
                  setError('');
                }}
                autoCapitalize="characters"
                autoCorrect={false}
                autoFocus
              />
              <Button
                title="Continue"
                onPress={handleManualSubmit}
                loading={loading}
                fullWidth
                style={{ marginTop: s.sm }}
              />
              <TouchableOpacity onPress={switchToScanner} style={styles.switchLink}>
                <MaterialCommunityIcons name="qrcode-scan" size={16} color={colors.primary} />
                <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>
                  Scan QR code instead
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* ── Camera permission needed ── */
            <View style={{ marginTop: 24, width: '100%', maxWidth: 320 }}>
              <Button
                title="Open Settings"
                onPress={() => Linking.openSettings()}
                fullWidth
              />
              <TouchableOpacity onPress={switchToManual} style={styles.switchLink}>
                <MaterialCommunityIcons name="keyboard-outline" size={16} color={colors.primary} />
                <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>
                  Enter code manually
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }

  // ── Scanner mode ──
  return (
    <View style={styles.scannerContainer}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={scanActive}
        codeScanner={codeScanner}
      />

      {/* Dark overlay with cutout */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View
          style={[styles.overlaySection, { height: (Dimensions.get('window').height - SCAN_WINDOW) / 2 - 40 }]}
        />
        <View style={styles.middleRow}>
          <View style={styles.overlaySection} />
          <View style={styles.scanWindow}>
            {/* Corners */}
            <View style={[styles.corner, styles.cornerTL, { borderColor: '#fff' }]} />
            <View style={[styles.corner, styles.cornerTR, { borderColor: '#fff' }]} />
            <View style={[styles.corner, styles.cornerBL, { borderColor: '#fff' }]} />
            <View style={[styles.corner, styles.cornerBR, { borderColor: '#fff' }]} />
            {/* Scan line */}
            <Animated.View
              style={[
                styles.scanLine,
                { backgroundColor: colors.primary, transform: [{ translateY: scanLineY }] },
              ]}
            />
          </View>
          <View style={styles.overlaySection} />
        </View>
        <View style={[styles.overlaySection, { flex: 1 }]} />
      </View>

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.topBackBtn} activeOpacity={0.7}>
          <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <Text variant="h3" color="#fff" style={{ flex: 1, textAlign: 'center', marginRight: 44 }}>
          Scan QR Code
        </Text>
      </View>

      {/* Error banner */}
      {error ? (
        <View style={styles.errorBanner}>
          <MaterialCommunityIcons name="alert-circle" size={18} color="#fff" />
          <Text variant="bodySmall" color="#fff" style={{ marginLeft: 8, flex: 1 }}>
            {error}
          </Text>
        </View>
      ) : null}

      {/* Loading overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <Text variant="label" color="#fff">
            Resolving clinic...
          </Text>
        </View>
      )}

      {/* Bottom section */}
      <View style={styles.bottomSection}>
        <Text variant="body" color="rgba(255,255,255,0.8)" align="center">
          Point your camera at the QR code
        </Text>

        <TouchableOpacity onPress={switchToManual} style={styles.manualLinkBtn} activeOpacity={0.7}>
          <MaterialCommunityIcons name="keyboard-outline" size={18} color="#fff" />
          <Text variant="label" color="#fff" style={{ marginLeft: 8 }}>
            Enter code manually
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('UnifiedLogin')}
          style={{ marginTop: 12 }}
        >
          <Text variant="caption" color="rgba(255,255,255,0.5)">
            Sign in with email instead
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /* ── Scanner ── */
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlaySection: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  middleRow: {
    flexDirection: 'row',
    height: SCAN_WINDOW,
  },
  scanWindow: {
    width: SCAN_WINDOW,
    height: SCAN_WINDOW,
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderWidth: 3,
  },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 10 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 10 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 10 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 10 },
  scanLine: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 2,
    borderRadius: 1,
    opacity: 0.8,
  },

  /* ── Top bar ── */
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  topBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Error banner ── */
  errorBanner: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 108 : 72,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(220,53,69,0.9)',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  /* ── Loading ── */
  loadingOverlay: {
    position: 'absolute',
    top: '50%',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },

  /* ── Bottom ── */
  bottomSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    paddingTop: 20,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  manualLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },

  /* ── Fallback (no camera / manual mode) ── */
  fallback: {
    flex: 1,
  },
  fallbackBackBtn: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  fallbackContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  manualIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
    width: '100%',
    maxWidth: 320,
  },
  switchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 8,
  },
});
