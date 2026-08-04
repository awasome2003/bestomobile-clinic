/**
 * ImmersiveScannerView — Full immersive scanner replacing the manual ScannerView (Mobile).
 * Combines camera, countdown auto-capture, server validation, and all visual overlays.
 *
 * Flow: Intro → Position guide + countdown → Auto-capture → Validate → Transition → Complete
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Spinner } from '../../ui';
import { SCAN_POSITIONS } from '../../../constants/dentalScanGuide';
import useAutoCapture from './useAutoCapture';
import { useVoiceGuidance } from '../../../hooks/useVoiceGuidance';
import { SCANNER_STATES } from './scannerStateMachine';
import ScanIntroOverlay from './ScanIntroOverlay';
import PositionSilhouette from './PositionSilhouette';
import CountdownRing from './CountdownRing';
import ProgressRail from './ProgressRail';
import CaptureTransition from './CaptureTransition';
import ScanCelebration from './ScanCelebration';
import type { CapturedFrame } from './scannerStateMachine';

interface ImmersiveScannerViewProps {
  sessionToken: string | null;
  onPhotoCapture: (base64: string, path: string, angle: string) => Promise<void>;
  onAllCaptured: (captures: CapturedFrame[]) => void;
  flashOn?: boolean;
  onToggleFlash?: () => void;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
  colors: any;
}

export default function ImmersiveScannerView({
  sessionToken,
  onPhotoCapture,
  onAllCaptured,
  flashOn = false,
  onToggleFlash,
  voiceEnabled,
  onToggleVoice,
  colors,
}: ImmersiveScannerViewProps) {
  const cameraRef = useRef<Camera>(null);
  const device = useCameraDevice('front');

  // Natural voice guidance hook
  const { speakNatural, speak, stop } = useVoiceGuidance(true);

  // Stable refs for voice functions (prevent effect re-triggers when TTS initializes)
  const speakNaturalRef = useRef(speakNatural);
  const speakRef = useRef(speak);
  const stopRef = useRef(stop);
  const lastVoiceKeyRef = useRef<string | null>(null);
  speakNaturalRef.current = speakNatural;
  speakRef.current = speak;
  stopRef.current = stop;

  // Auto-capture hook
  const {
    scanner,
    currentPosition,
    countdownSeconds,
    countdownProgress,
    startScan,
    skipIntro,
    introDone,
  } = useAutoCapture({
    cameraRef,
    sessionToken,
    flashOn,
    onPhotoCapture,
    onAllCaptured,
  });

  // Auto-start scan
  useEffect(() => {
    if (scanner.state === SCANNER_STATES.IDLE) {
      startScan();
    }
  }, [scanner.state, startScan]);

  // ── Voice coaching with natural TTS (deduped by voiceKey) ──
  // Key principle: always stop previous voice before starting new one.
  // If user moves faster than the voice dialogue, cancel immediately and
  // play the next instruction — no overlapping audio.
  useEffect(() => {
    if (!voiceEnabled || !currentPosition) {
      stopRef.current();
      return;
    }

    let voiceKey: string | null = null;
    let voiceAction: (() => void) | null = null;

    if (scanner.state === SCANNER_STATES.POSITIONING) {
      voiceKey = `positioning-${scanner.currentPosition}`;
      voiceAction = () => speakNaturalRef.current(currentPosition.voiceInstruction, false);
    } else if (scanner.state === SCANNER_STATES.COUNTDOWN) {
      // Skip countdown voice — let the visual ring do the work.
      // This prevents "Three Two One" from overlapping with positioning voice
      // when user positions quickly.
      voiceKey = null;
    } else if (scanner.state === SCANNER_STATES.CAPTURED_OK) {
      voiceKey = `ok-${scanner.currentPosition}`;
      if (currentPosition.voiceSuccess) {
        voiceAction = () => speakRef.current(currentPosition.voiceSuccess);
      }
    } else if (scanner.state === SCANNER_STATES.TRANSITIONING) {
      voiceKey = `transition-${scanner.currentPosition}`;
      if (currentPosition.voiceTransition) {
        voiceAction = () => speakRef.current(currentPosition.voiceTransition);
      }
    } else if (scanner.state === SCANNER_STATES.CAPTURED_FAIL && scanner.validationFeedback) {
      voiceKey = `fail-${scanner.currentPosition}-${scanner.retryCount}`;
      voiceAction = () => speakRef.current(scanner.validationFeedback!);
    } else if (scanner.state === SCANNER_STATES.COMPLETE) {
      voiceKey = 'complete';
      const lastPosition = SCAN_POSITIONS[SCAN_POSITIONS.length - 1];
      if (lastPosition?.voiceSuccess) {
        voiceAction = () => speakRef.current(lastPosition.voiceSuccess);
      }
    }

    if (!voiceKey || !voiceAction || voiceKey === lastVoiceKeyRef.current) return;

    // Always stop any in-progress speech before starting new
    stopRef.current();
    lastVoiceKeyRef.current = voiceKey;

    // Small delay to let the stop() complete before new speech starts
    const timer = setTimeout(() => {
      voiceAction?.();
    }, 120);

    return () => {
      clearTimeout(timer);
      stopRef.current();
    };
  }, [scanner.state, scanner.currentPosition, scanner.retryCount, scanner.validationFeedback, voiceEnabled, currentPosition]);


  const isActive = scanner.state !== SCANNER_STATES.IDLE && scanner.state !== SCANNER_STATES.COMPLETE;
  const showCamera = isActive && scanner.state !== SCANNER_STATES.INTRO;

  return (
    <View style={sc.wrapper} accessible accessibilityLabel="Dental scanner" accessibilityRole="none">
      {/* Progress Rail */}
      <ProgressRail
        currentPosition={scanner.currentPosition}
        captures={scanner.captures}
      />

      {/* Scanner viewport */}
      <View style={sc.container}>
        {/* Camera layer */}
        {showCamera && device ? (
          <Camera
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive
            photo
          />
        ) : !showCamera ? null : (
          <View style={[StyleSheet.absoluteFill, sc.noCamera]}>
            <MaterialCommunityIcons name="camera-off" size={32} color="#555" />
            <Text style={{ color: '#555', marginTop: 8 }}>Camera not available</Text>
          </View>
        )}

        {/* Intro overlay */}
        <ScanIntroOverlay
          visible={scanner.state === SCANNER_STATES.INTRO}
          onDone={introDone}
          onSkip={skipIntro}
        />

        {/* Position silhouette overlay */}
        {(scanner.state === SCANNER_STATES.POSITIONING ||
          scanner.state === SCANNER_STATES.PRE_VALIDATING ||
          scanner.state === SCANNER_STATES.COUNTDOWN) && currentPosition && (
          <View style={[StyleSheet.absoluteFill, sc.silhouetteWrap]} pointerEvents="none">
            <PositionSilhouette position={currentPosition.id} size={170} />
          </View>
        )}

        {/* Countdown ring */}
        <CountdownRing
          seconds={countdownSeconds}
          progress={countdownProgress}
          visible={scanner.state === SCANNER_STATES.COUNTDOWN}
        />

        {/* Captured OK flash with tooth count */}
        {scanner.state === SCANNER_STATES.CAPTURED_OK && (() => {
          const latestCapture = scanner.captures[scanner.captures.length - 1];
          const teethCount = latestCapture?.detectedTeeth?.length || 0;
          return (
            <View style={sc.capturedOk}>
              <View style={sc.capturedOkCircle}>
                <MaterialCommunityIcons name="check" size={28} color="#fff" />
              </View>
              {teethCount > 0 && (
                <View style={sc.toothCountBadge}>
                  <Text style={sc.toothCountText}>{teethCount} teeth detected</Text>
                </View>
              )}
            </View>
          );
        })()}

        {/* Capture transition */}
        <CaptureTransition
          visible={scanner.state === SCANNER_STATES.TRANSITIONING}
          nextPosition={scanner.currentPosition + 1}
        />

        {/* Validation feedback */}
        {scanner.state === SCANNER_STATES.CAPTURED_FAIL && (
          <View style={sc.feedbackWrap} accessibilityLiveRegion="assertive">
            <View style={sc.feedbackPill}>
              <Text style={sc.feedbackText}>
                {scanner.validationFeedback || 'Please adjust your position'}
              </Text>
            </View>
          </View>
        )}

        {/* Pre-validating indicator (real-time positioning check) */}
        {scanner.state === SCANNER_STATES.PRE_VALIDATING && (
          <View style={sc.validatingWrap}>
            <View style={sc.validatingPill}>
              <Spinner size="small" />
              <Text style={sc.validatingText}>Checking position...</Text>
            </View>
          </View>
        )}

        {/* Validating indicator (post-capture) */}
        {scanner.state === SCANNER_STATES.VALIDATING && (
          <View style={sc.validatingWrap}>
            <View style={sc.validatingPill}>
              <Spinner size="small" />
              <Text style={sc.validatingText}>Validating capture...</Text>
            </View>
          </View>
        )}

        {/* Teeth detecting indicator */}
        {scanner.state === SCANNER_STATES.TEETH_DETECTING && (
          <View style={sc.validatingWrap}>
            <View style={sc.validatingPill}>
              <Spinner size="small" />
              <Text style={sc.validatingText}>Analyzing teeth...</Text>
            </View>
          </View>
        )}


        {/* Scan celebration */}
        <ScanCelebration visible={scanner.state === SCANNER_STATES.COMPLETE} />

        {/* Voice toggle (top-left) */}
        {onToggleVoice && (
          <TouchableOpacity onPress={onToggleVoice} style={sc.voiceBtn} activeOpacity={0.7} accessibilityLabel={voiceEnabled ? 'Disable voice guidance' : 'Enable voice guidance'} accessibilityRole="button">
            <MaterialCommunityIcons
              name={voiceEnabled ? 'volume-high' : 'volume-off'}
              size={20} color="#fff"
            />
          </TouchableOpacity>
        )}

        {/* Flash toggle (top-right) */}
        {onToggleFlash && showCamera && (
          <TouchableOpacity onPress={onToggleFlash} style={sc.flashBtn} activeOpacity={0.7}>
            <MaterialCommunityIcons
              name={flashOn ? 'flash' : 'flash-off'}
              size={20} color="#fff"
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Status bar below scanner */}
      {(scanner.state === SCANNER_STATES.POSITIONING ||
        scanner.state === SCANNER_STATES.PRE_VALIDATING) && currentPosition && (
        <View style={sc.statusBar} accessibilityLiveRegion="polite">
          <Text style={sc.statusTitle}>{currentPosition.label}</Text>
          <Text style={sc.statusSub}>
            {scanner.state === SCANNER_STATES.PRE_VALIDATING
              ? 'Checking your position...'
              : currentPosition.voiceInstruction.split('.')[0]}
          </Text>
        </View>
      )}
    </View>
  );
}

const sc = StyleSheet.create({
  wrapper: {},
  container: {
    aspectRatio: 4 / 3,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  noCamera: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
  },
  silhouetteWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  capturedOk: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16,185,129,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  capturedOkCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  toothCountBadge: {
    marginTop: 16,
    backgroundColor: 'rgba(16,185,129,0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  toothCountText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  feedbackWrap: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 20,
  },
  feedbackPill: {
    backgroundColor: 'rgba(146,64,14,0.85)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  feedbackText: {
    color: '#fde68a',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  validatingWrap: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  validatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  validatingText: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '600',
  },
  voiceBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  flashBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  statusBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#111',
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00e5ff',
  },
  statusSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
    textAlign: 'center',
  },
});
