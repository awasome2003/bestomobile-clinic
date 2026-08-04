/**
 * useAutoCapture (Mobile) — Countdown timer + takePhoto() + server validation.
 * No MediaPipe on mobile — uses timed countdown then validates via backend.
 */

import { useReducer, useRef, useCallback, useEffect, useState } from 'react';
import { Camera } from 'react-native-vision-camera';
import RNFS from 'react-native-fs';
import {
  scannerReducer,
  createInitialState,
  SCANNER_STATES,
  SCANNER_EVENTS,
  type ScannerContext,
  type ScannerEvent,
  type CapturedFrame,
} from './scannerStateMachine';
import { SCAN_POSITIONS } from '../../../constants/dentalScanGuide';
import { guestScanApi } from '../../../api/guestScan.api';

interface UseAutoCaptureOptions {
  cameraRef: React.RefObject<Camera>;
  sessionToken: string | null;
  flashOn?: boolean;
  onPhotoCapture?: (base64: string, path: string, angle: string) => Promise<void>;
  onAllCaptured?: (captures: CapturedFrame[]) => void;
}

export default function useAutoCapture({
  cameraRef,
  sessionToken,
  flashOn = false,
  onPhotoCapture,
  onAllCaptured,
}: UseAutoCaptureOptions) {
  const [scanner, dispatch] = useReducer(scannerReducer, undefined, createInitialState);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownStartRef = useRef<number>(0);
  const capturedBase64Ref = useRef<string | null>(null);
  const capturedPathRef = useRef<string | null>(null);

  const currentPosition = SCAN_POSITIONS[scanner.currentPosition];

  // Clear timers
  const clearTimers = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  // Public actions
  const startScan = useCallback(() => {
    dispatch({ type: SCANNER_EVENTS.START_SCAN });
  }, []);

  const skipIntro = useCallback(() => {
    dispatch({ type: SCANNER_EVENTS.SKIP_INTRO });
  }, []);

  const introDone = useCallback(() => {
    dispatch({ type: SCANNER_EVENTS.INTRO_DONE });
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    dispatch({ type: SCANNER_EVENTS.RESET });
  }, [clearTimers]);

  // ── POSITIONING → start pre-validation loop (if enabled) ──
  // Quality gate: countdown ONLY starts after pre-validation confirms the angle.
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.POSITIONING) return;

    // Timer-only positions (tongue): skip pre-validation, auto-start countdown after brief pause
    if (currentPosition?.timerOnlyCapture) {
      const timer = setTimeout(() => {
        dispatch({ type: SCANNER_EVENTS.ANGLE_DETECTED });
      }, 1500); // Brief pause to show position guide
      return () => clearTimeout(timer);
    }

    // If realtime validation disabled, require a longer positioning hold
    // so user has time to read instruction and self-position
    if (!scanner.realtimeValidation) {
      const timer = setTimeout(() => {
        dispatch({ type: SCANNER_EVENTS.ANGLE_DETECTED });
      }, 5000); // 5s hold without validation
      return () => clearTimeout(timer);
    }

    // Start pre-validation loop — keep retrying until position is correct.
    // No silent fallback: we keep trying until the user is properly positioned.
    let cancelled = false;
    let consecutiveErrors = 0;
    const MAX_NETWORK_ERRORS = 5; // Only bail on repeated network failures

    async function attemptPreValidation() {
      if (cancelled) return;

      // If camera or session is missing, show feedback and keep waiting
      if (!cameraRef.current || !sessionToken || !currentPosition) {
        if (!cancelled) {
          dispatch({
            type: SCANNER_EVENTS.PRE_VALIDATION_FAIL,
            payload: { feedback: 'Getting camera ready\u2026' },
          });
          setTimeout(attemptPreValidation, 2000);
        }
        return;
      }

      try {
        // Take low-quality snapshot for validation
        const photo = await cameraRef.current.takeSnapshot({ quality: 50 });
        const base64 = await RNFS.readFile(photo.path, 'base64');

        const response = await guestScanApi.validateFrame(sessionToken, {
          imageData: base64,
          expectedAngle: currentPosition.id,
          mimeType: 'image/jpeg',
        });

        if (cancelled) return;
        consecutiveErrors = 0; // Reset on successful API call

        const result = response.data || response;
        if (result.valid && result.confidence > 0.7) {
          // Pre-validation passed → proceed to countdown
          dispatch({ type: SCANNER_EVENTS.PRE_VALIDATION_OK });
        } else {
          // Pre-validation failed → show feedback and retry
          dispatch({
            type: SCANNER_EVENTS.PRE_VALIDATION_FAIL,
            payload: { feedback: result.feedback || 'Adjust your position' },
          });
          setTimeout(attemptPreValidation, 2500);
        }
      } catch (error) {
        consecutiveErrors++;
        if (cancelled) return;

        if (consecutiveErrors >= MAX_NETWORK_ERRORS) {
          // Too many network errors — skip pre-validation and go to countdown directly.
          // Post-capture validation will still run after the photo is taken.
          dispatch({ type: SCANNER_EVENTS.PRE_VALIDATION_OK });
        } else {
          // Transient error — retry after delay
          dispatch({
            type: SCANNER_EVENTS.PRE_VALIDATION_FAIL,
            payload: { feedback: 'Checking position\u2026 hold steady' },
          });
          setTimeout(attemptPreValidation, 2000);
        }
      }
    }

    // Start pre-validation after 1.5s delay to let camera stabilize
    const timer = setTimeout(attemptPreValidation, 1500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [scanner.state, scanner.currentPosition, scanner.realtimeValidation, cameraRef, sessionToken, currentPosition]);

  // ── PRE_VALIDATING → show validating indicator (state managed by POSITIONING loop) ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.PRE_VALIDATING) return;
    // State is managed by the POSITIONING loop above
    // This effect is just for UI indication - no additional logic needed
  }, [scanner.state]);

  // ── COUNTDOWN state ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.COUNTDOWN) {
      clearTimers();
      return;
    }

    const duration = currentPosition?.countdownDurationMs || 5000;
    const totalSeconds = Math.ceil(duration / 1000);
    setCountdownSeconds(totalSeconds);
    countdownStartRef.current = Date.now();

    countdownRef.current = setInterval(() => {
      const elapsed = Date.now() - countdownStartRef.current;
      const remaining = Math.max(0, duration - elapsed);
      const secondsLeft = Math.ceil(remaining / 1000);
      setCountdownSeconds(secondsLeft);

      if (remaining <= 0) {
        clearTimers();
        dispatch({ type: SCANNER_EVENTS.COUNTDOWN_DONE });
      }
    }, 100);

    return clearTimers;
  }, [scanner.state, currentPosition, clearTimers]);

  // ── CAPTURING → take photo ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.CAPTURING) return;

    let cancelled = false;

    async function capture() {
      try {
        if (!cameraRef.current) throw new Error('Camera not ready');

        const photo = await cameraRef.current.takePhoto({
          flash: flashOn ? 'on' : 'off',
        });
        const base64 = await RNFS.readFile(photo.path, 'base64');

        if (cancelled) return;

        capturedBase64Ref.current = base64;
        capturedPathRef.current = photo.path;

        dispatch({
          type: SCANNER_EVENTS.CAPTURE_SUCCESS,
          payload: { base64, thumbnailUri: `file://${photo.path}` },
        });
      } catch (err) {
        if (!cancelled) {
          // On capture failure, retry from positioning
          dispatch({
            type: SCANNER_EVENTS.VALIDATION_FAIL,
            payload: { feedback: 'Failed to capture. Please hold steady.' },
          });
        }
      }
    }

    capture();
    return () => { cancelled = true; };
  }, [scanner.state, cameraRef, flashOn]);

  // ── VALIDATING → server-side validation ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.VALIDATING) return;

    let cancelled = false;

    async function validate() {
      const base64 = capturedBase64Ref.current;
      const path = capturedPathRef.current;

      if (!base64 || !currentPosition) {
        dispatch({
          type: SCANNER_EVENTS.VALIDATION_OK,
          payload: { base64, thumbnailUri: path ? `file://${path}` : null },
        });
        return;
      }

      // Skip server-side validation for tongue/soft-tissue positions
      if (currentPosition?.skipTeethDetection || !currentPosition?.validationEnabled) {
        // Still notify parent of photo capture
        if (onPhotoCapture) {
          await onPhotoCapture(base64, path || '', currentPosition.id);
        }
        if (!cancelled) {
          dispatch({
            type: SCANNER_EVENTS.VALIDATION_OK,
            payload: { base64, thumbnailUri: path ? `file://${path}` : null },
          });
        }
        return;
      }

      if (!sessionToken) {
        // No session token — accept photo without server validation
        if (onPhotoCapture) {
          await onPhotoCapture(base64, path || '', currentPosition.id);
        }
        if (!cancelled) {
          dispatch({
            type: SCANNER_EVENTS.VALIDATION_OK,
            payload: { base64, thumbnailUri: path ? `file://${path}` : null },
          });
        }
        return;
      }

      try {
        const response = await guestScanApi.validateFrame(sessionToken, {
          imageData: base64,
          expectedAngle: currentPosition.id,
          mimeType: 'image/jpeg',
        });

        if (cancelled) return;

        const result = response.data || response;
        if (result.valid) {
          // Upload the validated image
          if (onPhotoCapture) {
            await onPhotoCapture(base64, path || '', currentPosition.id);
          }
          dispatch({
            type: SCANNER_EVENTS.VALIDATION_OK,
            payload: { base64, thumbnailUri: path ? `file://${path}` : null },
          });
        } else {
          dispatch({
            type: SCANNER_EVENTS.VALIDATION_FAIL,
            payload: { feedback: result.feedback || 'Please adjust your position.' },
          });
        }
      } catch {
        // Server validation error — don't silently accept.
        // Go to CAPTURED_FAIL so the user gets feedback and retries.
        if (!cancelled) {
          dispatch({
            type: SCANNER_EVENTS.VALIDATION_FAIL,
            payload: { feedback: 'Validation unavailable. Please hold steady and try again.' },
          });
        }
      }
    }

    validate();
    return () => { cancelled = true; };
  }, [scanner.state, sessionToken, currentPosition, onPhotoCapture]);

  // ── TEETH_DETECTING → detect visible teeth per angle ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.TEETH_DETECTING) return;

    // Skip teeth detection for soft-tissue positions (tongue)
    if (currentPosition?.skipTeethDetection) {
      const base64 = capturedBase64Ref.current;
      const path = capturedPathRef.current;
      dispatch({
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        payload: {
          base64,
          thumbnailUri: path ? `file://${path}` : null,
          detectedTeeth: [],
          detectedQuadrants: [],
          positionConfidence: 0,
        },
      });
      return;
    }

    let cancelled = false;

    async function detectTeeth() {
      const base64 = capturedBase64Ref.current;
      const path = capturedPathRef.current;

      if (!base64 || !currentPosition || !sessionToken) {
        // Fallback: no teeth detection data
        if (!cancelled) {
          dispatch({
            type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
            payload: {
              base64,
              thumbnailUri: path ? `file://${path}` : null,
              detectedTeeth: [],
              detectedQuadrants: [],
              positionConfidence: 0,
            },
          });
        }
        return;
      }

      try {
        const response = await guestScanApi.detectTeeth(sessionToken, {
          imageData: base64,
          angle: currentPosition.id,
          mimeType: 'image/jpeg',
        });

        if (cancelled) return;

        const result = response.data || response;
        dispatch({
          type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
          payload: {
            base64,
            thumbnailUri: path ? `file://${path}` : null,
            detectedTeeth: result.teethVisible || [],
            detectedQuadrants: result.quadrants || [],
            positionConfidence: result.confidence || 0,
          },
        });
      } catch (error) {
        // On detection error, proceed without teeth data (don't block user)
        if (!cancelled) {
          dispatch({
            type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
            payload: {
              base64,
              thumbnailUri: path ? `file://${path}` : null,
              detectedTeeth: [],
              detectedQuadrants: [],
              positionConfidence: 0,
            },
          });
        }
      }
    }

    detectTeeth();
    return () => { cancelled = true; };
  }, [scanner.state, sessionToken, currentPosition]);

  // ── CAPTURED_OK → auto-advance ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.CAPTURED_OK) return;

    // Shortened delay for continuous flow experience
    const timer = setTimeout(() => {
      dispatch({ type: SCANNER_EVENTS.NEXT_POSITION });
    }, 800); // Reduced from 1200ms

    return () => clearTimeout(timer);
  }, [scanner.state]);

  // ── TRANSITIONING → complete transition ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.TRANSITIONING) return;

    const timer = setTimeout(() => {
      dispatch({ type: SCANNER_EVENTS.TRANSITION_DONE });
    }, 800);

    return () => clearTimeout(timer);
  }, [scanner.state]);

  // ── CAPTURED_FAIL → auto-retry ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.CAPTURED_FAIL) return;

    const timer = setTimeout(() => {
      dispatch({ type: SCANNER_EVENTS.RETRY });
    }, 2500); // show feedback a bit longer on mobile

    return () => clearTimeout(timer);
  }, [scanner.state]);

  // ── COMPLETE → notify parent ──
  useEffect(() => {
    if (scanner.state !== SCANNER_STATES.COMPLETE) return;
    if (onAllCaptured) {
      onAllCaptured(scanner.captures);
    }
  }, [scanner.state, scanner.captures, onAllCaptured]);

  // Countdown progress (0 to 1)
  const countdownProgress = (() => {
    if (scanner.state !== SCANNER_STATES.COUNTDOWN || !countdownStartRef.current) return 0;
    const duration = currentPosition?.countdownDurationMs || 5000;
    const elapsed = Date.now() - countdownStartRef.current;
    return Math.min(1, elapsed / duration);
  })();

  return {
    scanner,
    dispatch,
    currentPosition,
    countdownSeconds,
    countdownProgress,
    startScan,
    skipIntro,
    introDone,
    reset,
    SCANNER_STATES,
    SCANNER_EVENTS,
  };
}
