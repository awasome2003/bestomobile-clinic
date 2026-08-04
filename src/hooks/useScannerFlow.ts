/**
 * useScannerFlow Hook - Main scanner flow orchestration
 * Manages phases, states, captured frames, and auto-advance logic
 */

import { useState, useCallback, useRef, useEffect } from 'react';

// Scanner phases
export enum ScannerPhase {
  SPLASH = 'splash',
  CONSENT = 'consent',
  SCANNING = 'scanning',
  ANALYZING = 'analyzing',
  RESULTS = 'results',
}

// Scan states (during SCANNING phase)
export enum ScanState {
  INTRO = 'intro',
  POSITIONING = 'positioning',
  PRE_VALIDATING = 'pre_validating',
  COUNTDOWN = 'countdown',
  CAPTURING = 'capturing',
  VALIDATING = 'validating',
  TEETH_DETECTING = 'teeth_detecting',
  CAPTURED_OK = 'captured_ok',
  CAPTURED_FAIL = 'captured_fail',
  TRANSITIONING = 'transitioning',
}

export interface ScanPosition {
  id: string;
  label: string;
  voiceInstruction: string;
  voiceSuccess: string;
  voiceTransition: string | null;
  quadrants: string[];
  expectedTeethMin?: number;
}

export interface CapturedFrame {
  angle: string;
  imageData: string;
  detectedTeeth?: number[];
  detectedQuadrants?: string[];
  confidence?: number;
  validationAttempts: number;
}

export interface ValidationState {
  state: 'validating' | 'success' | 'failure' | 'warning';
  message: string;
  confidence?: number;
}

/**
 * useScannerFlow Hook
 */
export function useScannerFlow(positions: ScanPosition[]) {
  // Phase and state
  const [phase, setPhase] = useState<ScannerPhase>(ScannerPhase.SPLASH);
  const [scanState, setScanState] = useState<ScanState>(ScanState.INTRO);

  // Scanning progress
  const [currentPositionIndex, setCurrentPositionIndex] = useState(0);
  const [capturedFrames, setCapturedFrames] = useState<CapturedFrame[]>([]);

  // Session
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  // Visual feedback
  const [validationState, setValidationState] = useState<ValidationState | null>(null);
  const [showFlash, setShowFlash] = useState(false);
  const [showTransition, setShowTransition] = useState(false);

  // Refs for timers
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Calculate overall progress (0-100%)
   */
  const progress = (capturedFrames.length / positions.length) * 100;

  /**
   * Handle consent acceptance
   */
  const handleConsentAccept = useCallback(() => {
    setPhase(ScannerPhase.SCANNING);
    setScanState(ScanState.INTRO);
  }, []);

  /**
   * Start countdown before capture
   */
  const startCountdown = useCallback(() => {
    setScanState(ScanState.COUNTDOWN);
  }, []);

  /**
   * Capture photo (triggered after countdown or manual)
   */
  const capturePhoto = useCallback(() => {
    setScanState(ScanState.CAPTURING);
  }, []);

  /**
   * Handle validation success
   */
  const handleValidationSuccess = useCallback(
    (data: {
      imageData: string;
      detectedTeeth?: number[];
      detectedQuadrants?: string[];
      confidence?: number;
    }) => {
      const currentPosition = positions[currentPositionIndex];

      // Add captured frame
      const frame: CapturedFrame = {
        angle: currentPosition.id,
        imageData: data.imageData,
        detectedTeeth: data.detectedTeeth,
        detectedQuadrants: data.detectedQuadrants,
        confidence: data.confidence,
        validationAttempts: 1,
      };

      setCapturedFrames((prev) => [...prev, frame]);
      setScanState(ScanState.CAPTURED_OK);
      setValidationState({
        state: 'success',
        message: 'Great capture!',
        confidence: data.confidence,
      });

      // Show success flash
      setShowFlash(true);
      setTimeout(() => setShowFlash(false), 300);

      // Auto-advance after 800ms
      autoAdvanceTimerRef.current = setTimeout(() => {
        if (currentPositionIndex < positions.length - 1) {
          // More positions to capture
          nextPosition();
        } else {
          // All positions captured - analyze
          setPhase(ScannerPhase.ANALYZING);
        }
      }, 800);
    },
    [currentPositionIndex, positions]
  );

  /**
   * Handle validation failure
   */
  const handleValidationFailure = useCallback(
    (data: { feedback: string; confidence?: number }) => {
      setScanState(ScanState.CAPTURED_FAIL);
      setValidationState({
        state: 'failure',
        message: data.feedback,
        confidence: data.confidence,
      });

      // Return to positioning after 2s
      setTimeout(() => {
        setScanState(ScanState.POSITIONING);
        setValidationState(null);
      }, 2000);
    },
    []
  );

  /**
   * Manual capture (triggered by user tap)
   */
  const manualCapture = useCallback(() => {
    setScanState(ScanState.CAPTURING);
  }, []);

  /**
   * Retry capture after failure
   */
  const retryCapture = useCallback(() => {
    setScanState(ScanState.POSITIONING);
    setValidationState(null);
  }, []);

  /**
   * Advance to next position
   */
  const nextPosition = useCallback(() => {
    setScanState(ScanState.TRANSITIONING);
    setShowTransition(true);

    setTimeout(() => {
      setShowTransition(false);
      setCurrentPositionIndex((prev) => prev + 1);
      setScanState(ScanState.INTRO);
      setValidationState(null);
    }, 1200);
  }, []);

  /**
   * Trigger analysis
   */
  const analyzeScans = useCallback(() => {
    setPhase(ScannerPhase.ANALYZING);
  }, []);

  /**
   * Show results
   */
  const showResults = useCallback(() => {
    setPhase(ScannerPhase.RESULTS);
  }, []);

  /**
   * Reset scanner
   */
  const reset = useCallback(() => {
    setPhase(ScannerPhase.SPLASH);
    setScanState(ScanState.INTRO);
    setCurrentPositionIndex(0);
    setCapturedFrames([]);
    setValidationState(null);
    setShowFlash(false);
    setShowTransition(false);

    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  /**
   * Cleanup timers on unmount
   */
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  return {
    // State
    phase,
    scanState,
    currentPositionIndex,
    capturedFrames,
    progress,
    sessionToken,
    validationState,
    showFlash,
    showTransition,

    // Actions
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
    reset,
    setSessionToken,
  };
}

export default useScannerFlow;
