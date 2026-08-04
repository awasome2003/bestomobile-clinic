/**
 * Scanner State Machine — manages the immersive scanning flow (Mobile).
 * Pure reducer pattern (no external dependencies).
 *
 * States: idle → intro → positioning → countdown → capturing → validating → captured_ok/captured_fail → transitioning → complete
 */

import { SCAN_POSITIONS, MAX_RETRIES_PER_POSITION } from '../../../constants/dentalScanGuide';

// ── States ──────────────────────────────────────────
export const SCANNER_STATES = {
  IDLE: 'idle',
  INTRO: 'intro',
  POSITIONING: 'positioning',
  PRE_VALIDATING: 'pre_validating', // NEW: Real-time positioning check
  COUNTDOWN: 'countdown',
  CAPTURING: 'capturing',
  VALIDATING: 'validating',
  TEETH_DETECTING: 'teeth_detecting', // NEW: Detect visible teeth post-capture
  CAPTURED_OK: 'captured_ok',
  CAPTURED_FAIL: 'captured_fail',
  TRANSITIONING: 'transitioning',
  COMPLETE: 'complete',
} as const;

export type ScannerState = (typeof SCANNER_STATES)[keyof typeof SCANNER_STATES];

// ── Events ──────────────────────────────────────────
export const SCANNER_EVENTS = {
  START_SCAN: 'START_SCAN',
  SKIP_INTRO: 'SKIP_INTRO',
  INTRO_DONE: 'INTRO_DONE',
  ANGLE_DETECTED: 'ANGLE_DETECTED',
  ANGLE_LOST: 'ANGLE_LOST',
  PRE_VALIDATION_START: 'PRE_VALIDATION_START', // NEW
  PRE_VALIDATION_OK: 'PRE_VALIDATION_OK', // NEW
  PRE_VALIDATION_FAIL: 'PRE_VALIDATION_FAIL', // NEW
  COUNTDOWN_DONE: 'COUNTDOWN_DONE',
  CAPTURE_SUCCESS: 'CAPTURE_SUCCESS',
  VALIDATION_OK: 'VALIDATION_OK',
  VALIDATION_FAIL: 'VALIDATION_FAIL',
  TEETH_DETECTION_DONE: 'TEETH_DETECTION_DONE', // NEW
  RETRY: 'RETRY',
  NEXT_POSITION: 'NEXT_POSITION',
  TRANSITION_DONE: 'TRANSITION_DONE',
  ALL_CAPTURED: 'ALL_CAPTURED',
  MANUAL_CAPTURE: 'MANUAL_CAPTURE',
  RESET: 'RESET',
} as const;

export type ScannerEventType = (typeof SCANNER_EVENTS)[keyof typeof SCANNER_EVENTS];

// ── Types ───────────────────────────────────────────
export interface CapturedFrame {
  angle: string;
  base64: string | null;
  thumbnailUri: string | null;
  validated: boolean;
  // NEW: Per-angle detection results
  detectedTeeth: number[];
  detectedQuadrants: string[];
  positionConfidence: number;
  validationAttempts: number;
}

export interface ScannerContext {
  state: ScannerState;
  currentPosition: number;
  captures: CapturedFrame[];
  retryCount: number;
  validationFeedback: string | null;
  manualFallback: boolean;
  // NEW: Voice and continuous flow settings
  voiceEnabled: boolean;
  naturalVoiceMode: boolean;
  continuousFlow: boolean;
  realtimeValidation: boolean;
  lastVoiceInstruction: string | null;
}

export interface ScannerEvent {
  type: ScannerEventType;
  payload?: {
    base64?: string | null;
    thumbnailUri?: string | null;
    validated?: boolean;
    feedback?: string;
    // NEW: Teeth detection results
    detectedTeeth?: number[];
    detectedQuadrants?: string[];
    positionConfidence?: number;
  };
}

// ── Initial state ───────────────────────────────────
export function createInitialState(): ScannerContext {
  return {
    state: SCANNER_STATES.IDLE,
    currentPosition: 0,
    captures: [],
    retryCount: 0,
    validationFeedback: null,
    manualFallback: false,
    // NEW: Voice and continuous flow defaults
    voiceEnabled: true,
    naturalVoiceMode: true,
    continuousFlow: true,
    realtimeValidation: true,
    lastVoiceInstruction: null,
  };
}

// ── Reducer ─────────────────────────────────────────
export function scannerReducer(ctx: ScannerContext, event: ScannerEvent): ScannerContext {
  const { type, payload } = event;

  switch (type) {
    case SCANNER_EVENTS.START_SCAN:
      return { ...ctx, state: SCANNER_STATES.INTRO };

    case SCANNER_EVENTS.SKIP_INTRO:
    case SCANNER_EVENTS.INTRO_DONE:
      return {
        ...ctx,
        state: SCANNER_STATES.POSITIONING,
        currentPosition: 0,
        retryCount: 0,
        validationFeedback: null,
        manualFallback: false,
      };

    case SCANNER_EVENTS.ANGLE_DETECTED:
      if (ctx.state !== SCANNER_STATES.POSITIONING) return ctx;
      // If realtime validation enabled, go to PRE_VALIDATING, else go to COUNTDOWN
      return { ...ctx, state: ctx.realtimeValidation ? SCANNER_STATES.PRE_VALIDATING : SCANNER_STATES.COUNTDOWN };

    case SCANNER_EVENTS.ANGLE_LOST:
      if (ctx.state !== SCANNER_STATES.COUNTDOWN && ctx.state !== SCANNER_STATES.PRE_VALIDATING) return ctx;
      return { ...ctx, state: SCANNER_STATES.POSITIONING };

    // NEW: Pre-validation states (real-time positioning check)
    case SCANNER_EVENTS.PRE_VALIDATION_START:
      if (ctx.state !== SCANNER_STATES.POSITIONING) return ctx;
      return { ...ctx, state: SCANNER_STATES.PRE_VALIDATING };

    case SCANNER_EVENTS.PRE_VALIDATION_OK:
      // Accept from both POSITIONING (pre-validation loop) and PRE_VALIDATING
      if (ctx.state !== SCANNER_STATES.PRE_VALIDATING && ctx.state !== SCANNER_STATES.POSITIONING) return ctx;
      return { ...ctx, state: SCANNER_STATES.COUNTDOWN, validationFeedback: null };

    case SCANNER_EVENTS.PRE_VALIDATION_FAIL:
      // Accept from both POSITIONING (pre-validation loop) and PRE_VALIDATING
      if (ctx.state !== SCANNER_STATES.PRE_VALIDATING && ctx.state !== SCANNER_STATES.POSITIONING) return ctx;
      return {
        ...ctx,
        state: SCANNER_STATES.POSITIONING,
        validationFeedback: payload?.feedback || 'Adjust your position',
      };

    case SCANNER_EVENTS.COUNTDOWN_DONE:
      if (ctx.state !== SCANNER_STATES.COUNTDOWN) return ctx;
      return { ...ctx, state: SCANNER_STATES.CAPTURING };

    case SCANNER_EVENTS.MANUAL_CAPTURE:
      // Auto-capture only — manual capture disabled
      return ctx;

    case SCANNER_EVENTS.CAPTURE_SUCCESS:
      if (ctx.state !== SCANNER_STATES.CAPTURING) return ctx;
      return { ...ctx, state: SCANNER_STATES.VALIDATING };

    case SCANNER_EVENTS.VALIDATION_OK:
      if (ctx.state !== SCANNER_STATES.VALIDATING) return ctx;
      // After validation, go to teeth detection
      return { ...ctx, state: SCANNER_STATES.TEETH_DETECTING };

    // NEW: Teeth detection done (final step before captured_ok)
    case SCANNER_EVENTS.TEETH_DETECTION_DONE: {
      if (ctx.state !== SCANNER_STATES.TEETH_DETECTING) return ctx;

      const position = SCAN_POSITIONS[ctx.currentPosition];
      const newCapture: CapturedFrame = {
        angle: position.id,
        base64: payload?.base64 || null,
        thumbnailUri: payload?.thumbnailUri || null,
        validated: true,
        // NEW: Per-angle detection results
        detectedTeeth: payload?.detectedTeeth || [],
        detectedQuadrants: payload?.detectedQuadrants || [],
        positionConfidence: payload?.positionConfidence || 0,
        validationAttempts: ctx.retryCount + 1,
      };
      const captures = [...ctx.captures, newCapture];
      const isLast = ctx.currentPosition >= SCAN_POSITIONS.length - 1;

      if (isLast) {
        return { ...ctx, state: SCANNER_STATES.COMPLETE, captures };
      }
      return { ...ctx, state: SCANNER_STATES.CAPTURED_OK, captures };
    }

    case SCANNER_EVENTS.VALIDATION_FAIL: {
      // Guard: only process from CAPTURING or VALIDATING states
      if (ctx.state !== SCANNER_STATES.CAPTURING && ctx.state !== SCANNER_STATES.VALIDATING) return ctx;
      const newRetry = ctx.retryCount + 1;
      // Never auto-accept a bad shot — keep retrying with clearer feedback.
      // After max retries, reset counter and give the user explicit guidance.
      const atLimit = newRetry >= MAX_RETRIES_PER_POSITION;
      return {
        ...ctx,
        state: SCANNER_STATES.CAPTURED_FAIL,
        retryCount: atLimit ? 0 : newRetry,
        validationFeedback: atLimit
          ? 'Let\u2019s try once more. Adjust your lighting and angle, then hold steady.'
          : (payload?.feedback || 'Adjusting\u2026 trying again automatically.'),
      };
    }

    case SCANNER_EVENTS.RETRY:
      if (ctx.state !== SCANNER_STATES.CAPTURED_FAIL) return ctx;
      return {
        ...ctx,
        state: SCANNER_STATES.POSITIONING,
        validationFeedback: null,
      };

    case SCANNER_EVENTS.NEXT_POSITION:
      if (ctx.state !== SCANNER_STATES.CAPTURED_OK) return ctx;
      return { ...ctx, state: SCANNER_STATES.TRANSITIONING };

    case SCANNER_EVENTS.TRANSITION_DONE:
      if (ctx.state !== SCANNER_STATES.TRANSITIONING) return ctx;
      return {
        ...ctx,
        state: SCANNER_STATES.POSITIONING,
        currentPosition: ctx.currentPosition + 1,
        retryCount: 0,
        validationFeedback: null,
        manualFallback: false,
      };

    case SCANNER_EVENTS.RESET:
      return createInitialState();

    default:
      return ctx;
  }
}
