/**
 * Enhanced Scanner State Machine (TypeScript) — Manages immersive multi-frame scanning flow.
 *
 * States: 15 total
 * - IDLE → WELCOME → CAMERA_SETUP → INTRO → POSITIONING
 * → DETECTING → COUNTDOWN → MULTI_CAPTURE → VALIDATING
 * → VALIDATION_SUCCESS / VALIDATION_RETRY → TRANSITION → COMPLETE / ERROR
 *
 * Features:
 * - Multi-frame capture per position
 * - Real-time quality validation
 * - Adaptive retry logic
 * - Position progression tracking
 * - Face detection integration
 *
 * @version 2.0
 * @date April 2026
 */

import {
  SCAN_POSITIONS_ENHANCED,
  MAX_RETRIES_PER_POSITION,
  getAdaptiveQuality,
  getNextPosition,
  type EnhancedScanPosition,
} from '../constants/enhancedScanPositions';

// ── States ──────────────────────────────────────────────────────

export enum SCANNER_STATES {
  // Initialization
  IDLE = 'idle',
  WELCOME = 'welcome',
  CAMERA_SETUP = 'camera_setup',
  INTRO = 'intro',

  // Capture flow
  POSITIONING = 'positioning',
  DETECTING = 'detecting',
  COUNTDOWN = 'countdown',
  MULTI_CAPTURE = 'multi_capture',

  // Validation
  VALIDATING = 'validating',
  VALIDATION_SUCCESS = 'validation_success',
  VALIDATION_RETRY = 'validation_retry',

  // Progression
  TRANSITION = 'transition',
  COMPLETE = 'complete',

  // Error states
  ERROR = 'error',
  TIMEOUT = 'timeout',
}

// ── Events ──────────────────────────────────────────────────────

export enum SCANNER_EVENTS {
  // Initialization
  START_SCAN = 'START_SCAN',
  CAMERA_READY = 'CAMERA_READY',
  CAMERA_ERROR = 'CAMERA_ERROR',
  SKIP_WELCOME = 'SKIP_WELCOME',
  SKIP_INTRO = 'SKIP_INTRO',
  WELCOME_DONE = 'WELCOME_DONE',
  INTRO_DONE = 'INTRO_DONE',

  // Face detection
  FACE_DETECTED = 'FACE_DETECTED',
  FACE_LOST = 'FACE_LOST',
  ANGLE_MATCHED = 'ANGLE_MATCHED',
  ANGLE_LOST = 'ANGLE_LOST',

  // Capture
  COUNTDOWN_DONE = 'COUNTDOWN_DONE',
  FRAME_CAPTURED = 'FRAME_CAPTURED',
  MULTI_CAPTURE_COMPLETE = 'MULTI_CAPTURE_COMPLETE',

  // Validation
  VALIDATION_START = 'VALIDATION_START',
  VALIDATION_PASS = 'VALIDATION_PASS',
  VALIDATION_FAIL = 'VALIDATION_FAIL',
  RETRY_CAPTURE = 'RETRY_CAPTURE',
  FORCE_ACCEPT = 'FORCE_ACCEPT',

  // Progression
  NEXT_POSITION = 'NEXT_POSITION',
  TRANSITION_DONE = 'TRANSITION_DONE',
  ALL_POSITIONS_COMPLETE = 'ALL_POSITIONS_COMPLETE',

  // Control
  TIMEOUT_REACHED = 'TIMEOUT_REACHED',
  RESET = 'RESET',
  CANCEL = 'CANCEL',
}

// ── Types ───────────────────────────────────────────────────────

export interface FaceDetection {
  facePresent: boolean;
  yaw: number;
  pitch: number;
  mouthOpen: number;
  angleMatched: boolean;
  stable: boolean;
  stabilityTime: number;
}

export interface CompletedPosition {
  positionId: string;
  positionIndex: number;
  frames: any[];
  selectedFrame: any;
  quality: any;
  forced?: boolean;
  timestamp: number;
}

export interface ScannerContext {
  state: SCANNER_STATES;

  // Position tracking
  currentPositionIndex: number;
  completedPositions: CompletedPosition[];

  // Current position state
  retryCount: number;
  capturedFrames: any[];
  captureProgress: number;

  // Face detection
  faceDetection: FaceDetection;

  // Quality validation
  currentQuality: any | null;
  validationFeedback: string | null;
  adaptiveThreshold: number | null;

  // Flags
  manualFallback: boolean;
  skipWelcome: boolean;
  skipIntro: boolean;

  // Timestamps
  scanStartTime: number | null;
  positionStartTime: number | null;
  lastEventTime: number;

  // Error state
  error: string | null;
}

export interface ScannerEvent {
  type: SCANNER_EVENTS;
  payload?: any;
}

// ── Initial Context ─────────────────────────────────────────────

export function createInitialContext(): ScannerContext {
  return {
    state: SCANNER_STATES.IDLE,

    currentPositionIndex: 0,
    completedPositions: [],

    retryCount: 0,
    capturedFrames: [],
    captureProgress: 0,

    faceDetection: {
      facePresent: false,
      yaw: 0,
      pitch: 0,
      mouthOpen: 0,
      angleMatched: false,
      stable: false,
      stabilityTime: 0,
    },

    currentQuality: null,
    validationFeedback: null,
    adaptiveThreshold: null,

    manualFallback: false,
    skipWelcome: false,
    skipIntro: false,

    scanStartTime: null,
    positionStartTime: null,
    lastEventTime: Date.now(),

    error: null,
  };
}

// ── Reducer ─────────────────────────────────────────────────────

export function enhancedScannerReducer(ctx: ScannerContext, event: ScannerEvent): ScannerContext {
  const { type, payload } = event;
  const newCtx = { ...ctx, lastEventTime: Date.now() };

  switch (type) {
    // ── Initialization ──────────────────────────────────────────

    case SCANNER_EVENTS.START_SCAN:
      return {
        ...newCtx,
        state: ctx.skipWelcome ? SCANNER_STATES.CAMERA_SETUP : SCANNER_STATES.WELCOME,
        scanStartTime: Date.now(),
      };

    case SCANNER_EVENTS.SKIP_WELCOME:
      return {
        ...newCtx,
        skipWelcome: true,
        state: SCANNER_STATES.CAMERA_SETUP,
      };

    case SCANNER_EVENTS.WELCOME_DONE:
      return {
        ...newCtx,
        state: SCANNER_STATES.CAMERA_SETUP,
      };

    case SCANNER_EVENTS.CAMERA_READY:
      if (ctx.state !== SCANNER_STATES.CAMERA_SETUP) return newCtx;
      return {
        ...newCtx,
        state: ctx.skipIntro ? SCANNER_STATES.POSITIONING : SCANNER_STATES.INTRO,
      };

    case SCANNER_EVENTS.CAMERA_ERROR:
      return {
        ...newCtx,
        state: SCANNER_STATES.ERROR,
        error: payload?.error || 'Camera initialization failed',
      };

    case SCANNER_EVENTS.SKIP_INTRO:
      return {
        ...newCtx,
        skipIntro: true,
        state: SCANNER_STATES.POSITIONING,
        positionStartTime: Date.now(),
      };

    case SCANNER_EVENTS.INTRO_DONE:
      return {
        ...newCtx,
        state: SCANNER_STATES.POSITIONING,
        positionStartTime: Date.now(),
      };

    // ── Face Detection ──────────────────────────────────────────

    case SCANNER_EVENTS.FACE_DETECTED:
      if (ctx.state !== SCANNER_STATES.POSITIONING) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.DETECTING,
        faceDetection: {
          ...ctx.faceDetection,
          facePresent: true,
          ...payload,
        },
      };

    case SCANNER_EVENTS.FACE_LOST:
      if (ctx.state === SCANNER_STATES.COUNTDOWN || ctx.state === SCANNER_STATES.MULTI_CAPTURE) {
        return {
          ...newCtx,
          state: SCANNER_STATES.POSITIONING,
          faceDetection: {
            ...ctx.faceDetection,
            facePresent: false,
            angleMatched: false,
            stable: false,
          },
        };
      }
      return {
        ...newCtx,
        faceDetection: {
          ...ctx.faceDetection,
          facePresent: false,
        },
      };

    case SCANNER_EVENTS.ANGLE_MATCHED:
      if (ctx.state !== SCANNER_STATES.DETECTING) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.COUNTDOWN,
        faceDetection: {
          ...ctx.faceDetection,
          angleMatched: true,
          stable: true,
          stabilityTime: payload?.stabilityTime || 0,
        },
      };

    case SCANNER_EVENTS.ANGLE_LOST:
      if (ctx.state !== SCANNER_STATES.COUNTDOWN) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.DETECTING,
        faceDetection: {
          ...ctx.faceDetection,
          angleMatched: false,
          stable: false,
        },
      };

    // ── Capture ─────────────────────────────────────────────────

    case SCANNER_EVENTS.COUNTDOWN_DONE:
      if (ctx.state !== SCANNER_STATES.COUNTDOWN) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.MULTI_CAPTURE,
        capturedFrames: [],
        captureProgress: 0,
      };

    case SCANNER_EVENTS.FRAME_CAPTURED: {
      if (ctx.state !== SCANNER_STATES.MULTI_CAPTURE) return newCtx;

      const frames = [...ctx.capturedFrames, payload.frame];
      const position = SCAN_POSITIONS_ENHANCED[ctx.currentPositionIndex];
      const progress = (frames.length / position.frameCount) * 100;

      return {
        ...newCtx,
        capturedFrames: frames,
        captureProgress: progress,
      };
    }

    case SCANNER_EVENTS.MULTI_CAPTURE_COMPLETE:
      if (ctx.state !== SCANNER_STATES.MULTI_CAPTURE) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.VALIDATING,
        captureProgress: 100,
      };

    // ── Validation ──────────────────────────────────────────────

    case SCANNER_EVENTS.VALIDATION_START:
      if (ctx.state !== SCANNER_STATES.VALIDATING) return newCtx;
      return newCtx;

    case SCANNER_EVENTS.VALIDATION_PASS: {
      if (ctx.state !== SCANNER_STATES.VALIDATING) return newCtx;

      const position = SCAN_POSITIONS_ENHANCED[ctx.currentPositionIndex];
      const completedPosition: CompletedPosition = {
        positionId: position.id,
        positionIndex: ctx.currentPositionIndex,
        frames: ctx.capturedFrames,
        selectedFrame: payload?.selectedFrame,
        quality: payload?.quality,
        timestamp: Date.now(),
      };

      const completedPositions = [...ctx.completedPositions, completedPosition];
      const isLastPosition = ctx.currentPositionIndex >= SCAN_POSITIONS_ENHANCED.length - 1;

      if (isLastPosition) {
        return {
          ...newCtx,
          state: SCANNER_STATES.COMPLETE,
          completedPositions,
          capturedFrames: [],
        };
      }

      return {
        ...newCtx,
        state: SCANNER_STATES.VALIDATION_SUCCESS,
        completedPositions,
        retryCount: 0,
        currentQuality: payload?.quality,
        validationFeedback: null,
      };
    }

    case SCANNER_EVENTS.VALIDATION_FAIL: {
      if (ctx.state !== SCANNER_STATES.VALIDATING) return newCtx;

      const newRetryCount = ctx.retryCount + 1;
      const position = SCAN_POSITIONS_ENHANCED[ctx.currentPositionIndex];

      const adaptiveThreshold = getAdaptiveQuality(position.quality.minScore, newRetryCount);

      if (newRetryCount >= MAX_RETRIES_PER_POSITION) {
        return {
          ...newCtx,
          state: SCANNER_STATES.POSITIONING,
          retryCount: newRetryCount,
          capturedFrames: [],
          manualFallback: true,
          adaptiveThreshold,
          validationFeedback:
            payload?.feedback || 'Maximum retries reached. Please try manual capture.',
        };
      }

      return {
        ...newCtx,
        state: SCANNER_STATES.VALIDATION_RETRY,
        retryCount: newRetryCount,
        capturedFrames: [],
        adaptiveThreshold,
        validationFeedback: payload?.feedback || 'Quality not sufficient. Please try again.',
      };
    }

    case SCANNER_EVENTS.RETRY_CAPTURE:
      if (ctx.state !== SCANNER_STATES.VALIDATION_RETRY) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.POSITIONING,
        capturedFrames: [],
        validationFeedback: null,
      };

    case SCANNER_EVENTS.FORCE_ACCEPT: {
      const position = SCAN_POSITIONS_ENHANCED[ctx.currentPositionIndex];
      const completedPosition: CompletedPosition = {
        positionId: position.id,
        positionIndex: ctx.currentPositionIndex,
        frames: ctx.capturedFrames,
        selectedFrame: payload?.selectedFrame || ctx.capturedFrames[0],
        quality: payload?.quality || { overall: 0.5 },
        forced: true,
        timestamp: Date.now(),
      };

      const completedPositions = [...ctx.completedPositions, completedPosition];
      const isLastPosition = ctx.currentPositionIndex >= SCAN_POSITIONS_ENHANCED.length - 1;

      if (isLastPosition) {
        return {
          ...newCtx,
          state: SCANNER_STATES.COMPLETE,
          completedPositions,
          capturedFrames: [],
        };
      }

      return {
        ...newCtx,
        state: SCANNER_STATES.VALIDATION_SUCCESS,
        completedPositions,
        retryCount: 0,
        capturedFrames: [],
        manualFallback: false,
      };
    }

    // ── Progression ─────────────────────────────────────────────

    case SCANNER_EVENTS.NEXT_POSITION:
      if (ctx.state !== SCANNER_STATES.VALIDATION_SUCCESS) return newCtx;
      return {
        ...newCtx,
        state: SCANNER_STATES.TRANSITION,
      };

    case SCANNER_EVENTS.TRANSITION_DONE:
      if (ctx.state !== SCANNER_STATES.TRANSITION) return newCtx;

      const nextIndex = ctx.currentPositionIndex + 1;
      if (nextIndex >= SCAN_POSITIONS_ENHANCED.length) {
        return {
          ...newCtx,
          state: SCANNER_STATES.COMPLETE,
        };
      }

      return {
        ...newCtx,
        state: SCANNER_STATES.POSITIONING,
        currentPositionIndex: nextIndex,
        retryCount: 0,
        capturedFrames: [],
        captureProgress: 0,
        manualFallback: false,
        adaptiveThreshold: null,
        validationFeedback: null,
        positionStartTime: Date.now(),
      };

    case SCANNER_EVENTS.ALL_POSITIONS_COMPLETE:
      return {
        ...newCtx,
        state: SCANNER_STATES.COMPLETE,
      };

    // ── Control ─────────────────────────────────────────────────

    case SCANNER_EVENTS.TIMEOUT_REACHED:
      return {
        ...newCtx,
        state: SCANNER_STATES.TIMEOUT,
        error: 'Positioning timeout reached',
      };

    case SCANNER_EVENTS.RESET:
      return createInitialContext();

    case SCANNER_EVENTS.CANCEL:
      return {
        ...createInitialContext(),
        state: SCANNER_STATES.IDLE,
      };

    default:
      return newCtx;
  }
}

// ── Selectors ───────────────────────────────────────────────────

export function getCurrentPosition(ctx: ScannerContext): EnhancedScanPosition | null {
  if (ctx.currentPositionIndex >= SCAN_POSITIONS_ENHANCED.length) {
    return null;
  }
  return SCAN_POSITIONS_ENHANCED[ctx.currentPositionIndex];
}

export function getScanProgress(ctx: ScannerContext): number {
  const totalPositions = SCAN_POSITIONS_ENHANCED.length;
  const completedPositions = ctx.completedPositions.length;
  const currentPositionProgress = ctx.captureProgress / 100;

  return ((completedPositions + currentPositionProgress) / totalPositions) * 100;
}

export function canProceedNext(ctx: ScannerContext): boolean {
  return (
    ctx.state === SCANNER_STATES.VALIDATION_SUCCESS &&
    ctx.currentPositionIndex < SCAN_POSITIONS_ENHANCED.length - 1
  );
}

export function isScanComplete(ctx: ScannerContext): boolean {
  return (
    ctx.state === SCANNER_STATES.COMPLETE &&
    ctx.completedPositions.length === SCAN_POSITIONS_ENHANCED.length
  );
}

export function getEstimatedTimeRemaining(ctx: ScannerContext): number {
  const remainingPositions = SCAN_POSITIONS_ENHANCED.length - ctx.completedPositions.length;
  const avgPositionTime = 8000; // 8s per position
  return remainingPositions * avgPositionTime;
}

export function shouldShowManualCapture(ctx: ScannerContext): boolean {
  return ctx.manualFallback && ctx.state === SCANNER_STATES.POSITIONING;
}

export function getCurrentQualityThreshold(ctx: ScannerContext): number {
  const position = getCurrentPosition(ctx);
  if (!position) return 0.5;

  if (ctx.adaptiveThreshold !== null) {
    return ctx.adaptiveThreshold;
  }

  return position.quality.minScore;
}

// ── Guards ──────────────────────────────────────────────────────

export function isAngleMatched(
  faceDetection: FaceDetection,
  targetPose: EnhancedScanPosition['targetPose']
): boolean {
  const { yaw, pitch, mouthOpen } = faceDetection;

  const yawMatch = yaw >= targetPose.yaw.min && yaw <= targetPose.yaw.max;
  const pitchMatch = pitch >= targetPose.pitch.min && pitch <= targetPose.pitch.max;
  const mouthMatch = mouthOpen >= targetPose.mouthOpen.min && mouthOpen <= targetPose.mouthOpen.max;

  return yawMatch && pitchMatch && mouthMatch;
}

export function meetsQualityThreshold(quality: any, threshold: number): boolean {
  return quality.overall >= threshold;
}
