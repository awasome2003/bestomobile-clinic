/**
 * DentalScanExperience - Main immersive scanner for mobile
 * Orchestrates complete dental scan flow from splash to results
 * Replaces DentalScanWidget.tsx with voice-first immersive experience
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { useVoiceCoach } from '../../hooks/useVoiceCoach';
import { useScannerFlow, ScannerPhase, ScanState, ScanPosition } from '../../hooks/useScannerFlow';
import { soundManager, ScannerSound } from '../../lib/soundManager';
import { scannerHaptics } from '../../lib/haptics';

// Flow screens
import SplashScreen from './SplashScreen';
import ConsentScreen from './ConsentScreen';
import VoiceCoachOverlay from './overlays/VoiceCoachOverlay';

// API
import { guestScanApi } from '../../api/guestScan.api';

/**
 * Scan position definitions
 */
const SCAN_POSITIONS: ScanPosition[] = [
  {
    id: 'left',
    label: 'Left Side',
    voiceInstruction: "Let's start with your left side. Turn to face your right shoulder, and give me a big smile. Perfect, hold that!",
    voiceSuccess: "Awesome! Your left side looks great.",
    voiceTransition: "Now let's get your front teeth.",
    quadrants: ['Q2', 'Q3'],
    expectedTeethMin: 10,
  },
  {
    id: 'front',
    label: 'Front View',
    voiceInstruction: "Face the camera directly and smile wide. Show me those pearly whites!",
    voiceSuccess: "Beautiful! Your smile is looking good.",
    voiceTransition: "Almost done! One more position - your right side.",
    quadrants: ['Q1', 'Q2', 'Q3', 'Q4'],
    expectedTeethMin: 8,
  },
  {
    id: 'right',
    label: 'Right Side',
    voiceInstruction: "Turn to face your left shoulder, and show me a big smile. Hold steady!",
    voiceSuccess: "Excellent! All done. Now let's analyze your dental health.",
    voiceTransition: null,
    quadrants: ['Q1', 'Q4'],
    expectedTeethMin: 10,
  },
];

interface DentalScanExperienceProps {
  clinicSlug?: string;
  clinicName?: string;
  onComplete?: (results: any) => void;
  onClose?: () => void;
}

/**
 * DentalScanExperience Component
 */
export default function DentalScanExperience({
  clinicSlug,
  clinicName = 'BestoClinic',
  onComplete,
  onClose,
}: DentalScanExperienceProps) {
  // Initialize sound manager on mount
  useEffect(() => {
    soundManager.init();
  }, []);

  // Voice coach hook
  const {
    isPlaying: voiceActive,
    currentMessage: voiceMessage,
    isSupported: voiceSupported,
    speak,
    speakNatural,
    stop: stopVoice,
  } = useVoiceCoach(true);

  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Scanner flow hook
  const {
    phase,
    scanState,
    currentPositionIndex,
    capturedFrames,
    progress,
    sessionToken,
    validationState,
    showFlash,
    showTransition,
    handleConsentAccept,
    startCountdown,
    capturePhoto,
    handleValidationSuccess,
    handleValidationFailure,
    manualCapture,
    retryCapture,
    nextPosition,
    analyzeScans,
    showResults,
    setSessionToken,
  } = useScannerFlow(SCAN_POSITIONS);

  const currentPosition = SCAN_POSITIONS[currentPositionIndex];

  /**
   * Initialize scan session
   */
  useEffect(() => {
    const initSession = async () => {
      try {
        const response = await guestScanApi.initiate();
        setSessionToken(response.data.sessionToken);
      } catch (error) {
        console.error('[DentalScanExperience] Session init failed:', error);
      }
    };

    if (phase === ScannerPhase.SCANNING && !sessionToken) {
      initSession();
    }
  }, [phase, sessionToken]);

  /**
   * Voice guidance based on scan state
   */
  useEffect(() => {
    if (!voiceEnabled || !voiceSupported) return;

    switch (scanState) {
      case ScanState.INTRO:
        if (currentPosition) {
          speakNatural(currentPosition.voiceInstruction);
        }
        break;

      case ScanState.CAPTURED_OK:
        if (currentPosition) {
          soundManager.play(ScannerSound.SUCCESS);
          scannerHaptics.validationSuccess();
          speakNatural(currentPosition.voiceSuccess, false);
        }
        break;

      case ScanState.TRANSITIONING:
        if (currentPosition?.voiceTransition) {
          soundManager.play(ScannerSound.TRANSITION);
          scannerHaptics.transition();
          speak(currentPosition.voiceTransition);
        }
        break;

      case ScanState.COUNTDOWN:
        soundManager.play(ScannerSound.COUNTDOWN_TICK);
        scannerHaptics.countdownTick();
        break;

      default:
        break;
    }
  }, [scanState, currentPosition, voiceEnabled]);

  /**
   * Handle consent acceptance
   */
  const onConsentAccepted = useCallback(() => {
    scannerHaptics.buttonPress();
    handleConsentAccept();
    if (voiceEnabled) {
      speak("Great! Let's begin. Position yourself in front of the camera.");
    }
  }, [handleConsentAccept, speak, voiceEnabled]);

  /**
   * Handle consent decline
   */
  const onConsentDeclined = useCallback(() => {
    scannerHaptics.buttonPress();
    if (voiceEnabled) {
      speak("No problem. You can try again anytime.");
    }
    setTimeout(() => onClose?.(), 1500);
  }, [speak, voiceEnabled, onClose]);

  /**
   * Toggle voice guidance
   */
  const handleToggleVoice = useCallback(() => {
    scannerHaptics.toggle();
    setVoiceEnabled((prev) => !prev);
    if (voiceEnabled) {
      stopVoice();
    }
  }, [voiceEnabled, stopVoice]);

  /**
   * Handle scan completion
   */
  const onScanComplete = useCallback(
    async (results: any) => {
      if (voiceEnabled) {
        speak('Analysis complete! Here are your results.');
      }
      soundManager.play(ScannerSound.COMPLETE);
      await scannerHaptics.complete();
      onComplete?.(results);
    },
    [speak, voiceEnabled, onComplete]
  );

  /**
   * Render current phase
   */
  return (
    <View style={styles.container}>
      {phase === ScannerPhase.SPLASH && (
        <SplashScreen clinicName={clinicName} onComplete={handleConsentAccept} />
      )}

      {phase === ScannerPhase.CONSENT && (
        <ConsentScreen
          clinicName={clinicName}
          onConsent={onConsentAccepted}
          onDecline={onConsentDeclined}
        />
      )}

      {phase === ScannerPhase.SCANNING && (
        <View style={styles.scannerContainer}>
          {/* Camera View - Placeholder for actual camera implementation */}
          <View style={styles.cameraPlaceholder}>
            <Text style={styles.placeholderText}>
              Camera View
              {'\n'}
              (react-native-vision-camera integration needed)
            </Text>
            <Text style={styles.placeholderSubtext}>
              Position: {currentPosition?.label}
              {'\n'}
              State: {scanState}
            </Text>

            {/* Voice Coach Overlay */}
            <VoiceCoachOverlay
              isActive={voiceActive}
              currentMessage={voiceMessage}
              voiceEnabled={voiceEnabled}
              onToggleVoice={handleToggleVoice}
            />

            {/* Temporary capture button for testing */}
            <TouchableOpacity
              style={styles.captureButton}
              onPress={() => {
                // Mock capture for testing
                handleValidationSuccess({
                  imageData: 'mock_base64_data',
                  detectedTeeth: [21, 22, 23],
                  detectedQuadrants: ['Q2'],
                  confidence: 0.9,
                });
              }}
            >
              <Text style={styles.captureButtonText}>Capture (Mock)</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {phase === ScannerPhase.ANALYZING && (
        <View style={styles.analyzingContainer}>
          <ActivityIndicator size="large" color="#22d3ee" />
          <Text style={styles.analyzingTitle}>Analyzing Your Dental Health</Text>
          <Text style={styles.analyzingSubtitle}>Our AI is reviewing your scans...</Text>
        </View>
      )}

      {phase === ScannerPhase.RESULTS && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsTitle}>Results Ready!</Text>
          <Text style={styles.resultsSubtitle}>Your dental scan analysis is complete.</Text>
          <TouchableOpacity
            style={styles.resultsButton}
            onPress={() => onScanComplete(capturedFrames)}
          >
            <Text style={styles.resultsButtonText}>View Results</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scannerContainer: {
    flex: 1,
  },
  cameraPlaceholder: {
    flex: 1,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 16,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  captureButton: {
    position: 'absolute',
    bottom: 40,
    paddingHorizontal: 32,
    paddingVertical: 16,
    backgroundColor: '#22d3ee',
    borderRadius: 16,
  },
  captureButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  analyzingContainer: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  analyzingTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 24,
    marginBottom: 8,
    textAlign: 'center',
  },
  analyzingSubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  resultsTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  resultsSubtitle: {
    fontSize: 16,
    color: '#d1d5db',
    marginBottom: 32,
    textAlign: 'center',
  },
  resultsButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    backgroundColor: '#22d3ee',
    borderRadius: 16,
  },
  resultsButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
