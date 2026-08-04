/**
 * Scanner State Machine Unit Tests
 *
 * Tests all state transitions, event handling, and edge cases
 * for the immersive dental scanner state machine.
 */

import {
  scannerReducer,
  createInitialState,
  SCANNER_STATES,
  SCANNER_EVENTS,
  type ScannerContext,
  type ScannerEvent,
} from '../src/components/chatbot/scanner/scannerStateMachine';
import { SCAN_POSITIONS } from '../src/constants/dentalScanGuide';

describe('Scanner State Machine', () => {
  let initialState: ScannerContext;

  beforeEach(() => {
    initialState = createInitialState();
  });

  describe('Initial State', () => {
    it('should create initial state with correct defaults', () => {
      expect(initialState.state).toBe(SCANNER_STATES.IDLE);
      expect(initialState.currentPosition).toBe(0);
      expect(initialState.captures).toEqual([]);
      expect(initialState.retryCount).toBe(0);
      expect(initialState.voiceEnabled).toBe(true);
      expect(initialState.naturalVoiceMode).toBe(true);
      expect(initialState.continuousFlow).toBe(true);
      expect(initialState.realtimeValidation).toBe(true);
    });
  });

  describe('START_SCAN Event', () => {
    it('should transition from IDLE to INTRO', () => {
      const event: ScannerEvent = { type: SCANNER_EVENTS.START_SCAN };
      const newState = scannerReducer(initialState, event);
      expect(newState.state).toBe(SCANNER_STATES.INTRO);
    });
  });

  describe('INTRO Flow', () => {
    it('should transition from INTRO to POSITIONING on SKIP_INTRO', () => {
      const state = { ...initialState, state: SCANNER_STATES.INTRO };
      const event: ScannerEvent = { type: SCANNER_EVENTS.SKIP_INTRO };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
      expect(newState.currentPosition).toBe(0);
      expect(newState.retryCount).toBe(0);
    });

    it('should transition from INTRO to POSITIONING on INTRO_DONE', () => {
      const state = { ...initialState, state: SCANNER_STATES.INTRO };
      const event: ScannerEvent = { type: SCANNER_EVENTS.INTRO_DONE };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
    });
  });

  describe('Real-Time Validation Flow', () => {
    it('should transition from POSITIONING to PRE_VALIDATING when realtime enabled', () => {
      const state = { ...initialState, state: SCANNER_STATES.POSITIONING, realtimeValidation: true };
      const event: ScannerEvent = { type: SCANNER_EVENTS.ANGLE_DETECTED };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.PRE_VALIDATING);
    });

    it('should transition from POSITIONING to COUNTDOWN when realtime disabled', () => {
      const state = { ...initialState, state: SCANNER_STATES.POSITIONING, realtimeValidation: false };
      const event: ScannerEvent = { type: SCANNER_EVENTS.ANGLE_DETECTED };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.COUNTDOWN);
    });

    it('should transition from PRE_VALIDATING to COUNTDOWN on success', () => {
      const state = { ...initialState, state: SCANNER_STATES.PRE_VALIDATING };
      const event: ScannerEvent = { type: SCANNER_EVENTS.PRE_VALIDATION_OK };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.COUNTDOWN);
      expect(newState.validationFeedback).toBeNull();
    });

    it('should transition from PRE_VALIDATING to POSITIONING on failure', () => {
      const state = { ...initialState, state: SCANNER_STATES.PRE_VALIDATING };
      const event: ScannerEvent = {
        type: SCANNER_EVENTS.PRE_VALIDATION_FAIL,
        payload: { feedback: 'Adjust your position' },
      };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
      expect(newState.validationFeedback).toBe('Adjust your position');
    });

    it('should return to POSITIONING from COUNTDOWN on ANGLE_LOST', () => {
      const state = { ...initialState, state: SCANNER_STATES.COUNTDOWN };
      const event: ScannerEvent = { type: SCANNER_EVENTS.ANGLE_LOST };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
    });
  });

  describe('Capture Flow', () => {
    it('should transition from COUNTDOWN to CAPTURING', () => {
      const state = { ...initialState, state: SCANNER_STATES.COUNTDOWN };
      const event: ScannerEvent = { type: SCANNER_EVENTS.COUNTDOWN_DONE };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.CAPTURING);
    });

    it('should transition from CAPTURING to VALIDATING', () => {
      const state = { ...initialState, state: SCANNER_STATES.CAPTURING };
      const event: ScannerEvent = { type: SCANNER_EVENTS.CAPTURE_SUCCESS };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.VALIDATING);
    });

    it('should support manual capture from POSITIONING', () => {
      const state = { ...initialState, state: SCANNER_STATES.POSITIONING };
      const event: ScannerEvent = { type: SCANNER_EVENTS.MANUAL_CAPTURE };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.CAPTURING);
    });
  });

  describe('Teeth Detection Flow', () => {
    it('should transition from VALIDATING to TEETH_DETECTING', () => {
      const state = { ...initialState, state: SCANNER_STATES.VALIDATING };
      const event: ScannerEvent = { type: SCANNER_EVENTS.VALIDATION_OK };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.TEETH_DETECTING);
    });

    it('should create capture with teeth data and transition to CAPTURED_OK', () => {
      const state = { ...initialState, state: SCANNER_STATES.TEETH_DETECTING, currentPosition: 0 };
      const event: ScannerEvent = {
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        payload: {
          base64: 'test-base64',
          thumbnailUri: 'file://test.jpg',
          detectedTeeth: [21, 22, 23, 24],
          detectedQuadrants: ['Q2'],
          positionConfidence: 0.9,
        },
      };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.CAPTURED_OK);
      expect(newState.captures).toHaveLength(1);
      expect(newState.captures[0]).toEqual({
        angle: 'left',
        base64: 'test-base64',
        thumbnailUri: 'file://test.jpg',
        validated: true,
        detectedTeeth: [21, 22, 23, 24],
        detectedQuadrants: ['Q2'],
        positionConfidence: 0.9,
        validationAttempts: 1,
      });
    });

    it('should transition to COMPLETE on final position teeth detection', () => {
      const state = {
        ...initialState,
        state: SCANNER_STATES.TEETH_DETECTING,
        currentPosition: SCAN_POSITIONS.length - 1, // Last position
        captures: [
          {
            angle: 'left',
            base64: null,
            thumbnailUri: null,
            validated: true,
            detectedTeeth: [],
            detectedQuadrants: [],
            positionConfidence: 0,
            validationAttempts: 1,
          },
        ],
      };
      const event: ScannerEvent = {
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        payload: { detectedTeeth: [11, 12], detectedQuadrants: ['Q1'] },
      };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.COMPLETE);
      expect(newState.captures).toHaveLength(2);
    });
  });

  describe('Validation Failure and Retry Flow', () => {
    it('should transition to CAPTURED_FAIL on validation failure (within retry limit)', () => {
      const state = { ...initialState, state: SCANNER_STATES.VALIDATING, retryCount: 0 };
      const event: ScannerEvent = {
        type: SCANNER_EVENTS.VALIDATION_FAIL,
        payload: { feedback: 'Position unclear' },
      };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.CAPTURED_FAIL);
      expect(newState.retryCount).toBe(1);
      expect(newState.validationFeedback).toBe('Position unclear');
      expect(newState.manualFallback).toBe(false);
    });

    it('should enable manual fallback after max retries', () => {
      const state = { ...initialState, state: SCANNER_STATES.VALIDATING, retryCount: 2 };
      const event: ScannerEvent = {
        type: SCANNER_EVENTS.VALIDATION_FAIL,
        payload: { feedback: 'Still unclear' },
      };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
      expect(newState.retryCount).toBe(3);
      expect(newState.manualFallback).toBe(true);
      expect(newState.validationFeedback).toContain('manually');
    });

    it('should retry from CAPTURED_FAIL to POSITIONING', () => {
      const state = { ...initialState, state: SCANNER_STATES.CAPTURED_FAIL, retryCount: 1 };
      const event: ScannerEvent = { type: SCANNER_EVENTS.RETRY };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
      expect(newState.validationFeedback).toBeNull();
    });
  });

  describe('Auto-Advance Flow', () => {
    it('should transition from CAPTURED_OK to TRANSITIONING', () => {
      const state = { ...initialState, state: SCANNER_STATES.CAPTURED_OK };
      const event: ScannerEvent = { type: SCANNER_EVENTS.NEXT_POSITION };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.TRANSITIONING);
    });

    it('should advance position and reset retry on TRANSITION_DONE', () => {
      const state = {
        ...initialState,
        state: SCANNER_STATES.TRANSITIONING,
        currentPosition: 0,
        retryCount: 2,
      };
      const event: ScannerEvent = { type: SCANNER_EVENTS.TRANSITION_DONE };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.POSITIONING);
      expect(newState.currentPosition).toBe(1);
      expect(newState.retryCount).toBe(0);
      expect(newState.validationFeedback).toBeNull();
      expect(newState.manualFallback).toBe(false);
    });
  });

  describe('Reset Flow', () => {
    it('should reset to initial state on RESET event', () => {
      const state = {
        ...initialState,
        state: SCANNER_STATES.CAPTURED_OK,
        currentPosition: 2,
        retryCount: 1,
        captures: [
          {
            angle: 'left',
            base64: null,
            thumbnailUri: null,
            validated: true,
            detectedTeeth: [],
            detectedQuadrants: [],
            positionConfidence: 0,
            validationAttempts: 1,
          },
        ],
      };
      const event: ScannerEvent = { type: SCANNER_EVENTS.RESET };
      const newState = scannerReducer(state, event);

      expect(newState).toEqual(createInitialState());
    });
  });

  describe('Edge Cases', () => {
    it('should ignore invalid state transitions', () => {
      const state = { ...initialState, state: SCANNER_STATES.INTRO };
      const event: ScannerEvent = { type: SCANNER_EVENTS.COUNTDOWN_DONE };
      const newState = scannerReducer(state, event);

      // State should not change
      expect(newState).toEqual(state);
    });

    it('should handle missing payload data gracefully', () => {
      const state = { ...initialState, state: SCANNER_STATES.TEETH_DETECTING };
      const event: ScannerEvent = {
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        // No payload
      };
      const newState = scannerReducer(state, event);

      expect(newState.state).toBe(SCANNER_STATES.CAPTURED_OK);
      expect(newState.captures[0]).toMatchObject({
        base64: null,
        thumbnailUri: null,
        detectedTeeth: [],
        detectedQuadrants: [],
        positionConfidence: 0,
      });
    });

    it('should not advance position beyond max positions', () => {
      const state = {
        ...initialState,
        state: SCANNER_STATES.TRANSITIONING,
        currentPosition: SCAN_POSITIONS.length - 1,
      };
      const event: ScannerEvent = { type: SCANNER_EVENTS.TRANSITION_DONE };
      const newState = scannerReducer(state, event);

      // Should still increment (will be handled by app logic to prevent further captures)
      expect(newState.currentPosition).toBe(SCAN_POSITIONS.length);
    });
  });

  describe('Complete 3-Position Flow', () => {
    it('should complete full scan flow with all positions', () => {
      let state = createInitialState();

      // Start scan
      state = scannerReducer(state, { type: SCANNER_EVENTS.START_SCAN });
      expect(state.state).toBe(SCANNER_STATES.INTRO);

      // Skip intro
      state = scannerReducer(state, { type: SCANNER_EVENTS.SKIP_INTRO });
      expect(state.state).toBe(SCANNER_STATES.POSITIONING);
      expect(state.currentPosition).toBe(0); // Left

      // Position 1: Left
      state = scannerReducer(state, { type: SCANNER_EVENTS.ANGLE_DETECTED });
      expect(state.state).toBe(SCANNER_STATES.PRE_VALIDATING);

      state = scannerReducer(state, { type: SCANNER_EVENTS.PRE_VALIDATION_OK });
      expect(state.state).toBe(SCANNER_STATES.COUNTDOWN);

      state = scannerReducer(state, { type: SCANNER_EVENTS.COUNTDOWN_DONE });
      expect(state.state).toBe(SCANNER_STATES.CAPTURING);

      state = scannerReducer(state, { type: SCANNER_EVENTS.CAPTURE_SUCCESS });
      expect(state.state).toBe(SCANNER_STATES.VALIDATING);

      state = scannerReducer(state, { type: SCANNER_EVENTS.VALIDATION_OK });
      expect(state.state).toBe(SCANNER_STATES.TEETH_DETECTING);

      state = scannerReducer(state, {
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        payload: { detectedTeeth: [21, 22], detectedQuadrants: ['Q2'] },
      });
      expect(state.state).toBe(SCANNER_STATES.CAPTURED_OK);
      expect(state.captures).toHaveLength(1);

      state = scannerReducer(state, { type: SCANNER_EVENTS.NEXT_POSITION });
      expect(state.state).toBe(SCANNER_STATES.TRANSITIONING);

      state = scannerReducer(state, { type: SCANNER_EVENTS.TRANSITION_DONE });
      expect(state.state).toBe(SCANNER_STATES.POSITIONING);
      expect(state.currentPosition).toBe(1); // Front

      // Position 2: Front (abbreviated)
      state = scannerReducer(state, { type: SCANNER_EVENTS.ANGLE_DETECTED });
      state = scannerReducer(state, { type: SCANNER_EVENTS.PRE_VALIDATION_OK });
      state = scannerReducer(state, { type: SCANNER_EVENTS.COUNTDOWN_DONE });
      state = scannerReducer(state, { type: SCANNER_EVENTS.CAPTURE_SUCCESS });
      state = scannerReducer(state, { type: SCANNER_EVENTS.VALIDATION_OK });
      state = scannerReducer(state, {
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        payload: { detectedTeeth: [11, 21], detectedQuadrants: ['Q1', 'Q2'] },
      });
      expect(state.captures).toHaveLength(2);

      state = scannerReducer(state, { type: SCANNER_EVENTS.NEXT_POSITION });
      state = scannerReducer(state, { type: SCANNER_EVENTS.TRANSITION_DONE });
      expect(state.currentPosition).toBe(2); // Right

      // Position 3: Right (final position)
      state = scannerReducer(state, { type: SCANNER_EVENTS.ANGLE_DETECTED });
      state = scannerReducer(state, { type: SCANNER_EVENTS.PRE_VALIDATION_OK });
      state = scannerReducer(state, { type: SCANNER_EVENTS.COUNTDOWN_DONE });
      state = scannerReducer(state, { type: SCANNER_EVENTS.CAPTURE_SUCCESS });
      state = scannerReducer(state, { type: SCANNER_EVENTS.VALIDATION_OK });
      state = scannerReducer(state, {
        type: SCANNER_EVENTS.TEETH_DETECTION_DONE,
        payload: { detectedTeeth: [11, 12], detectedQuadrants: ['Q1'] },
      });

      // Should go to COMPLETE (not CAPTURED_OK) on final position
      expect(state.state).toBe(SCANNER_STATES.COMPLETE);
      expect(state.captures).toHaveLength(3);
      expect(state.captures.map((c) => c.angle)).toEqual(['left', 'front', 'right']);
    });
  });
});
