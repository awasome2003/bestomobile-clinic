import React, { useCallback, useRef, useState, useEffect } from 'react';
import { View, StyleSheet, Alert, TouchableOpacity, Platform, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Camera, useCameraDevice, useCameraPermission,
} from 'react-native-vision-camera';
import RNFS from 'react-native-fs';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, Spinner, Card, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { useVoiceGuidance } from '../../hooks/useVoiceGuidance';
import { dentalScanApi } from '../../api/dentalScan.api';
import { usePatientStore } from '../../store/patient.store';
import { SCAN_POSITIONS, MAX_SCAN_PHOTOS, SCAN_MODE } from '../../constants/dentalScanGuide';
import type { ModalParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<ModalParamList, 'DentalScanCamera'>;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function DentalScanCameraScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, spacing: s, radius: r } = useTheme();
  const camera = useRef<Camera>(null);
  const device = useCameraDevice('back');
  const { hasPermission, requestPermission } = useCameraPermission();

  const { voiceEnabled, ttsAvailable, toggleVoice, speak, stop: stopVoice } = useVoiceGuidance();

  const [consentGiven, setConsentGiven] = useState(false);
  const [scanId, setScanId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [capturedAngles, setCapturedAngles] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [initiating, setInitiating] = useState(false);
  const activePatientId = usePatientStore((st) => st.activePatientId);
  const [analyzing, setAnalyzing] = useState(false);

  const currentPosition = SCAN_POSITIONS[currentStep];

  // Voice instruction on step change
  useEffect(() => {
    if (consentGiven && currentPosition && !capturedAngles.has(currentPosition.id)) {
      const timer = setTimeout(() => { speak(currentPosition.voiceInstruction); }, 500);
      return () => { clearTimeout(timer); stopVoice(); };
    }
  }, [currentStep, consentGiven, currentPosition, capturedAngles, speak, stopVoice]);

  const handleConsent = useCallback(async () => {
    setInitiating(true);
    try {
      // File the scan against whichever profile is active, so a guardian
      // scanning a child does not attach it to their own medical record.
      const res = await dentalScanApi.initiate({
        consentGiven: true,
        scanMode: SCAN_MODE,
        ...(activePatientId ? { patientId: activePatientId } : {}),
      });
      setScanId(res.data._id);
      setConsentGiven(true);
      await new Promise<void>(resolve => setTimeout(() => resolve(), 300));
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to initiate scan.');
    } finally {
      setInitiating(false);
    }
  }, []);

  const handleCapture = useCallback(async () => {
    if (!camera.current || submitting || !scanId) return;
    try {
      setSubmitting(true);
      stopVoice();
      const photo = await camera.current.takePhoto({
        flash: flashOn ? 'on' : 'off',
      });
      const base64 = await RNFS.readFile(photo.path, 'base64');
      await dentalScanApi.uploadImage(scanId, {
        imageData: base64,
        mimeType: 'image/jpeg',
        angle: currentPosition.id,
      });
      setCapturedAngles(prev => new Set(prev).add(currentPosition.id));
      if (currentStep < SCAN_POSITIONS.length - 1) {
        setTimeout(() => { setCurrentStep(currentStep + 1); }, 800);
      }
    } catch (err: any) {
      Alert.alert('Upload Failed', err.message || 'Could not upload image. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [flashOn, currentStep, submitting, scanId, currentPosition, stopVoice]);

  const handleAnalyze = useCallback(async () => {
    if (!scanId) return;
    setAnalyzing(true);
    try {
      await dentalScanApi.triggerAnalysis(scanId);
      navigation.replace('DentalScanResult', { scanId });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to start analysis.');
    } finally {
      setAnalyzing(false);
    }
  }, [scanId, navigation]);

  const allCaptured = capturedAngles.size === SCAN_POSITIONS.length;

  // ── Permission screen ──
  if (!hasPermission) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h1">Dental Scan</Text>
        </View>
        <View style={styles.centeredContainer}>
          <AnimatedSection delay={0}>
            <View style={{ alignItems: 'center' }}>
              <IconContainer icon="camera-off" color={colors.textTertiary} bgColor={colors.backgroundTertiary} size="lg" />
              <Text variant="h3" style={{ marginTop: 16, textAlign: 'center' }}>Camera Permission Required</Text>
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center', paddingHorizontal: 40 }}>
                We need camera access to capture dental images for AI analysis.
              </Text>
              <Button title="Grant Permission" onPress={requestPermission} style={{ marginTop: 24, borderRadius: r.full }} />
            </View>
          </AnimatedSection>
        </View>
      </SafeScreen>
    );
  }

  // ── No device screen ──
  if (!device) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h1">Dental Scan</Text>
        </View>
        <View style={styles.centeredContainer}>
          <IconContainer icon="camera-off" color={colors.error} bgColor={colors.errorLight} size="lg" />
          <Text variant="h3" style={{ marginTop: 16 }}>No Camera Found</Text>
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8 }}>
            This device does not have a camera available.
          </Text>
        </View>
      </SafeScreen>
    );
  }

  // ── Consent screen ──
  if (!consentGiven) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="h1">Dental Scan</Text>
            <Text variant="bodySmall" color={colors.textSecondary}>AI-powered dental analysis</Text>
          </View>
        </View>

        <View style={{ flex: 1, paddingHorizontal: 20, justifyContent: 'center' }}>
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={{ borderRadius: r.xl }}>
              <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <IconContainer icon="shield-check" color={colors.primary} bgColor={colors.primaryLight} size="lg" />
                <Text variant="h3" style={{ marginTop: 16, textAlign: 'center' }}>Consent Required</Text>
              </View>

              <View style={styles.bulletRow}>
                <MaterialCommunityIcons name="camera-outline" size={18} color={colors.primary} />
                <Text variant="bodySmall" color={colors.textSecondary} style={{ flex: 1, marginLeft: 10 }}>
                  Captures {MAX_SCAN_PHOTOS} dental images from guided positions
                </Text>
              </View>
              <View style={styles.bulletRow}>
                <MaterialCommunityIcons name="brain" size={18} color={colors.primary} />
                <Text variant="bodySmall" color={colors.textSecondary} style={{ flex: 1, marginLeft: 10 }}>
                  AI-assisted analysis for preliminary screening
                </Text>
              </View>
              <View style={styles.bulletRow}>
                <MaterialCommunityIcons name="lock-outline" size={18} color={colors.primary} />
                <Text variant="bodySmall" color={colors.textSecondary} style={{ flex: 1, marginLeft: 10 }}>
                  Images processed securely for dental screening only
                </Text>
              </View>

              <View style={[styles.disclaimerBox, { backgroundColor: colors.warningLight, borderRadius: r.md }]}>
                <MaterialCommunityIcons name="information-outline" size={16} color={colors.warning} />
                <Text variant="caption" color={colors.warning} style={{ marginLeft: 8, flex: 1 }}>
                  This is not a clinical diagnosis — consult a dental professional for treatment decisions.
                </Text>
              </View>

              {!ttsAvailable && (
                <View style={[styles.disclaimerBox, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                  <MaterialCommunityIcons name="volume-off" size={16} color={colors.textTertiary} />
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8, flex: 1 }}>
                    Voice guidance unavailable on this device. Visual instructions will be shown.
                  </Text>
                </View>
              )}

              <Button
                title="I Consent — Start Scan"
                onPress={handleConsent}
                loading={initiating}
                fullWidth
                style={{ borderRadius: r.full, marginTop: 16 }}
                leftIcon={!initiating ? <MaterialCommunityIcons name="check-circle" size={18} color="#fff" /> : undefined}
              />
            </Card>
          </AnimatedSection>
        </View>
      </SafeScreen>
    );
  }

  // ── All captured — analyze ──
  if (allCaptured) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="h1">Dental Scan</Text>
            <Text variant="bodySmall" color={colors.textSecondary}>All images captured</Text>
          </View>
        </View>

        <View style={{ flex: 1, paddingHorizontal: 20, justifyContent: 'center' }}>
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={{ borderRadius: r.xl, alignItems: 'center' }}>
              <IconContainer icon="check-circle" color={colors.success} bgColor={colors.successLight} size="lg" />
              <Text variant="h3" style={{ marginTop: 16 }}>All Images Captured!</Text>
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center' }}>
                All {MAX_SCAN_PHOTOS} positions have been captured successfully. Tap below to start AI analysis.
              </Text>
              <View style={[styles.angleGrid, { marginTop: 20 }]}>
                {SCAN_POSITIONS.map(p => (
                  <View key={p.id} style={[styles.angleDot, { backgroundColor: colors.successLight, borderRadius: r.md }]}>
                    <MaterialCommunityIcons name="check" size={16} color={colors.success} />
                    <Text variant="caption" color={colors.success} style={{ marginLeft: 4 }}>{p.label}</Text>
                  </View>
                ))}
              </View>
              <Button
                title="Analyze Scan"
                onPress={handleAnalyze}
                loading={analyzing}
                fullWidth
                style={{ marginTop: 24, borderRadius: r.full }}
                leftIcon={!analyzing ? <MaterialCommunityIcons name="brain" size={18} color="#fff" /> : undefined}
              />
            </Card>
          </AnimatedSection>
        </View>
      </SafeScreen>
    );
  }

  // ── Camera capture view ──
  return (
    <SafeScreen noPadding>
      {/* Top bar */}
      <View style={[styles.cameraTopBar, { backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="label">
            Position {currentStep + 1}/{MAX_SCAN_PHOTOS}
          </Text>
          <Text variant="caption" color={colors.textSecondary}>{currentPosition.label}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Step progress */}
      <View style={[styles.progressRow, { paddingHorizontal: 20, paddingVertical: 8 }]}>
        {SCAN_POSITIONS.map((p, i) => (
          <View
            key={p.id}
            style={[styles.progressDot, {
              backgroundColor: capturedAngles.has(p.id)
                ? colors.success
                : i === currentStep ? colors.primary : colors.backgroundTertiary,
              borderRadius: r.full,
            }]}
          />
        ))}
      </View>

      {/* Instruction */}
      <View style={[styles.instructionBar, { backgroundColor: colors.primaryLight, marginHorizontal: 20, borderRadius: r.md }]}>
        <MaterialCommunityIcons name={currentPosition.icon} size={20} color={colors.primary} />
        <Text variant="bodySmall" color={colors.primary} style={{ marginLeft: 8, flex: 1 }}>
          {currentPosition.voiceInstruction}
        </Text>
      </View>

      {/* Camera preview */}
      <View style={styles.cameraContainer}>
        <Camera ref={camera} style={StyleSheet.absoluteFill} device={device} isActive={!submitting} photo />

        <View style={styles.overlay}>
          <View style={[styles.guideFrame, { borderColor: colors.primary, borderRadius: r.xl }]} />
          <Text variant="bodySmall" color="#fff" style={styles.guideText}>{currentPosition.label} view</Text>
        </View>

        {/* Flash */}
        <TouchableOpacity
          style={[styles.overlayBtn, { top: 16, right: 16, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: r.full }]}
          onPress={() => setFlashOn(!flashOn)}
        >
          <MaterialCommunityIcons name={flashOn ? 'flash' : 'flash-off'} size={24} color="#fff" />
        </TouchableOpacity>

        {/* Voice */}
        <TouchableOpacity
          style={[styles.overlayBtn, { top: 16, right: 68, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: r.full }]}
          onPress={toggleVoice}
          disabled={!ttsAvailable}
        >
          <MaterialCommunityIcons
            name={!ttsAvailable ? 'volume-variant-off' : voiceEnabled ? 'volume-high' : 'volume-off'}
            size={24}
            color={!ttsAvailable ? '#888' : '#fff'}
          />
        </TouchableOpacity>

        {/* Previous step */}
        {currentStep > 0 && (
          <TouchableOpacity
            style={[styles.overlayBtn, { top: 16, left: 16, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: r.full }]}
            onPress={() => setCurrentStep(currentStep - 1)}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Bottom bar */}
      <View style={[styles.bottomBar, { backgroundColor: colors.background, paddingBottom: Platform.OS === 'ios' ? 34 : 24 }]}>
        {submitting ? (
          <View style={styles.captureArea}>
            <Spinner />
            <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 8 }}>
              Uploading {currentPosition.label}...
            </Text>
          </View>
        ) : capturedAngles.has(currentPosition.id) ? (
          <View style={styles.captureArea}>
            <View style={[styles.capturedCheck, { backgroundColor: colors.successLight, borderRadius: 36 }]}>
              <MaterialCommunityIcons name="check" size={36} color={colors.success} />
            </View>
            <Text variant="bodySmall" color={colors.success} style={{ marginTop: 8 }}>
              {currentPosition.label} captured
            </Text>
            {currentStep < SCAN_POSITIONS.length - 1 && (
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>
                Moving to next position...
              </Text>
            )}
          </View>
        ) : (
          <TouchableOpacity onPress={handleCapture} style={styles.captureArea}>
            <View style={[styles.captureOuter, { borderColor: colors.primary }]}>
              <View style={[styles.captureInner, { backgroundColor: colors.primary }]} />
            </View>
            <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 8 }}>
              Tap to capture {currentPosition.label}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 8,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    marginTop: 12,
  },
  angleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  angleDot: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cameraTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 8,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  progressDot: {
    width: 40,
    height: 6,
  },
  instructionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 4,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  guideFrame: {
    width: '75%',
    aspectRatio: 1.4,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  guideText: {
    marginTop: 16,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  overlayBtn: {
    position: 'absolute',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    paddingTop: 16,
    alignItems: 'center',
  },
  captureArea: {
    alignItems: 'center',
  },
  captureOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  capturedCheck: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
