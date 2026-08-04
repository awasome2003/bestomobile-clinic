/**
 * Dental Scan Guide — Voice-guided 4-position scanning constants.
 *
 * Shared by: DentalScanCameraScreen, DentalScanWidget, ImmersiveScannerView.
 * Mirrors backend SCAN_MODE_ANGLES.guided_3pos = ['left', 'front', 'right', 'tongue'].
 *
 * Updated with conversational voice scripts for natural, immersive experience.
 */

export interface ScanPosition {
  id: 'left' | 'front' | 'right' | 'tongue';
  label: string;
  voiceInstruction: string; // Positioning instruction (conversational)
  voiceSuccess: string; // Success feedback after capture
  voiceTransition: string | null; // Transition to next position (null for last)
  icon: string;
  /** FDI quadrants primarily visible in this position */
  quadrants: string[];
  /** Minimum expected teeth count for validation */
  expectedTeethMin: number;
  /** Auto-capture countdown duration in milliseconds */
  countdownDurationMs: number;
  /** Maximum retries before auto-accept fallback */
  maxRetries: number;
  /** Whether server-side validation is enabled for this position */
  validationEnabled: boolean;
  /** Whether to skip teeth detection for this position (soft tissue) */
  skipTeethDetection?: boolean;
  /** Whether this position uses timer-only auto-capture (no face/angle detection) */
  timerOnlyCapture?: boolean;
}

export const SCAN_POSITIONS: ScanPosition[] = [
  {
    id: 'left',
    label: 'Left Side',
    voiceInstruction:
      "Let's start with your left side. Turn to face your right shoulder, and give me a big smile. Perfect, hold that!",
    voiceSuccess: 'Awesome! Your left side looks great.',
    voiceTransition: "Now let's get your front teeth.",
    icon: 'arrow-left-circle',
    quadrants: ['Q2', 'Q3'],
    expectedTeethMin: 10,
    countdownDurationMs: 3000,
    maxRetries: 3,
    validationEnabled: true,
  },
  {
    id: 'front',
    label: 'Front Teeth',
    voiceInstruction:
      'Face the camera directly and smile wide. Show me those pearly whites!',
    voiceSuccess: 'Beautiful! Your smile is looking good.',
    voiceTransition: 'Almost done! One more position - your right side.',
    icon: 'tooth-outline',
    quadrants: ['Q1', 'Q2', 'Q3', 'Q4'],
    expectedTeethMin: 8,
    countdownDurationMs: 3000,
    maxRetries: 3,
    validationEnabled: true,
  },
  {
    id: 'right',
    label: 'Right Side',
    voiceInstruction:
      'Turn to face your left shoulder, and show me a big smile. Hold steady!',
    voiceSuccess: 'Right side captured nicely!',
    voiceTransition: "Great! One more \u2014 let's check your tongue.",
    icon: 'arrow-right-circle',
    quadrants: ['Q1', 'Q4'],
    expectedTeethMin: 10,
    countdownDurationMs: 3000,
    maxRetries: 3,
    validationEnabled: true,
  },
  {
    id: 'tongue',
    label: 'Tongue',
    voiceInstruction:
      'Stick your tongue out as far as you can toward the camera. Hold it steady!',
    voiceSuccess: "Perfect! All done. Now let's analyze your dental health.",
    voiceTransition: null, // Last position
    icon: 'tongue-outline',
    quadrants: [],
    expectedTeethMin: 0,
    countdownDurationMs: 3000,
    maxRetries: 3,
    validationEnabled: false,
    skipTeethDetection: true,
    timerOnlyCapture: true,
  },
];

export const MAX_SCAN_PHOTOS = SCAN_POSITIONS.length; // 4

export const SCAN_MODE = 'guided_3pos' as const;

/** Maximum retries per position before auto-accept */
export const MAX_RETRIES_PER_POSITION = 3;

/** Timeout before auto-accept fallback (ms) */
export const POSITIONING_TIMEOUT_MS = 15000;
