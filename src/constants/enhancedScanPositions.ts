/**
 * Enhanced Dental Scan Positions — 3 Core positions for essential coverage.
 *
 * Features:
 * - Multi-frame capture (3-5 frames per position)
 * - Target pose specifications (yaw, pitch, mouth opening)
 * - Quality validation thresholds
 * - Voice coaching scripts
 * - Video guide references
 * - FDI tooth coverage mapping
 *
 * @version 2.0
 * @date April 2026
 */

export interface TargetPose {
  yaw: {
    min: number;
    max: number;
  };
  pitch: {
    min: number;
    max: number;
  };
  mouthOpen: {
    min: number;
    max: number;
  };
}

export interface Animation {
  modelFile: string;
  animationClip: string;
  duration: number;
  cameraAngle: {
    rotation: number;
    tilt: number;
    zoom: number;
  };
}

export interface Coaching {
  intro: string;
  positioning: string;
  holding: string;
  success: string;
  retry: string;
}

export interface QualityRequirements {
  minScore: number;
  minTeethVisible: number;
  minBrightness: number;
  maxBlur: number;
  minContrast: number;
}

export interface Coverage {
  quadrants: string[];
  teeth: number[];
  regions: string[];
}

export interface CameraSettings {
  stabilityMs: number;
  countdownMs: number;
  captureInterval: number;
  minFrameQuality: number;
}

export interface EnhancedScanPosition {
  id: string;
  tier: 1 | 2;
  label: string;
  description: string;
  duration: number;
  frameCount: number;
  targetPose: TargetPose;
  animation: Animation;
  coaching: Coaching;
  quality: QualityRequirements;
  coverage: Coverage;
  camera: CameraSettings;
  icon: string;
}

/**
 * Enhanced scan positions - 3 core positions with multi-frame capture
 * Left side, Right side, and Front teeth
 */
export const SCAN_POSITIONS_ENHANCED: EnhancedScanPosition[] = [
  // ── Position 1: Front Smile ──────────────────────────────────
  {
    id: 'front_smile',
    tier: 1,
    label: 'Front Smile',
    description: 'Wide smile showing all front teeth - incisors and canines',
    duration: 5000,
    frameCount: 5,

    targetPose: {
      yaw: { min: -10, max: 10 },
      pitch: { min: -5, max: 5 },
      mouthOpen: { min: 0.12, max: 0.25 },
    },

    animation: {
      modelFile: '/models/jaw-guide.glb',
      animationClip: 'to_front_smile',
      duration: 800,
      cameraAngle: {
        rotation: 0,
        tilt: 0,
        zoom: 1.2,
      },
    },

    coaching: {
      intro: "Let's start with a big smile! Show me your front teeth.",
      positioning: 'Face the camera directly and smile wide, showing your teeth.',
      holding: 'Perfect! Hold that smile steady. Capturing now.',
      success: 'Excellent! Your front teeth look great.',
      retry: 'Almost there! Try smiling a bit wider and face the camera directly.',
    },

    quality: {
      minScore: 0.7,
      minTeethVisible: 8,
      minBrightness: 0.4,
      maxBlur: 0.15,
      minContrast: 0.6,
    },

    coverage: {
      quadrants: ['Q1', 'Q2', 'Q3', 'Q4'],
      teeth: [11, 12, 13, 21, 22, 23, 31, 32, 33, 41, 42, 43],
      regions: ['incisors', 'canines'],
    },

    camera: {
      stabilityMs: 1500,
      countdownMs: 3000,
      captureInterval: 1000,
      minFrameQuality: 0.6,
    },

    icon: 'tooth-outline',
  },

  // ── Position 2: Left Lateral ─────────────────────────────────
  {
    id: 'left_lateral',
    tier: 1,
    label: 'Left Side',
    description: 'Turn right to show left side teeth - molars and premolars',
    duration: 5000,
    frameCount: 5,

    targetPose: {
      yaw: { min: 30, max: 55 },
      pitch: { min: -5, max: 5 },
      mouthOpen: { min: 0.15, max: 0.3 },
    },

    animation: {
      modelFile: '/models/jaw-guide.glb',
      animationClip: 'to_left_lateral',
      duration: 900,
      cameraAngle: {
        rotation: 45,
        tilt: 0,
        zoom: 1.3,
      },
    },

    coaching: {
      intro: "Now let's see your left side teeth.",
      positioning: 'Turn your head to the right and open wide. Show your left side teeth.',
      holding: 'Great positioning! Hold steady while we capture.',
      success: 'Perfect! Your left side teeth are clearly visible.',
      retry: "Turn a bit more to the right and open wider. You're almost there!",
    },

    quality: {
      minScore: 0.7,
      minTeethVisible: 6,
      minBrightness: 0.4,
      maxBlur: 0.15,
      minContrast: 0.6,
    },

    coverage: {
      quadrants: ['Q2', 'Q3'],
      teeth: [24, 25, 26, 27, 28, 34, 35, 36, 37, 38],
      regions: ['premolars', 'molars'],
    },

    camera: {
      stabilityMs: 1500,
      countdownMs: 3000,
      captureInterval: 1000,
      minFrameQuality: 0.6,
    },

    icon: 'arrow-left-circle',
  },

  // ── Position 3: Right Lateral ────────────────────────────────
  {
    id: 'right_lateral',
    tier: 1,
    label: 'Right Side',
    description: 'Turn left to show right side teeth - molars and premolars',
    duration: 5000,
    frameCount: 5,

    targetPose: {
      yaw: { min: -55, max: -30 },
      pitch: { min: -5, max: 5 },
      mouthOpen: { min: 0.15, max: 0.3 },
    },

    animation: {
      modelFile: '/models/jaw-guide.glb',
      animationClip: 'to_right_lateral',
      duration: 900,
      cameraAngle: {
        rotation: -45,
        tilt: 0,
        zoom: 1.3,
      },
    },

    coaching: {
      intro: "Excellent! Now let's capture your right side.",
      positioning: 'Turn your head to the left and open wide. Show your right side teeth.',
      holding: 'Perfect angle! Stay still for the capture.',
      success: 'Wonderful! Your right side teeth look clear.',
      retry: 'Turn a bit more to the left and keep your mouth open wide.',
    },

    quality: {
      minScore: 0.7,
      minTeethVisible: 6,
      minBrightness: 0.4,
      maxBlur: 0.15,
      minContrast: 0.6,
    },

    coverage: {
      quadrants: ['Q1', 'Q4'],
      teeth: [14, 15, 16, 17, 18, 44, 45, 46, 47, 48],
      regions: ['premolars', 'molars'],
    },

    camera: {
      stabilityMs: 1500,
      countdownMs: 3000,
      captureInterval: 1000,
      minFrameQuality: 0.6,
    },

    icon: 'arrow-right-circle',
  },
];

// ── Tier 2 Positions (Optional - Phase 2) ────────────────────

export interface Tier2Position {
  id: string;
  tier: 2;
  label: string;
  description: string;
}

/**
 * Tier 2 positions for enhanced coverage (Phase 2 implementation)
 * These provide 95%+ → 98%+ coverage with detailed close-ups
 */
export const SCAN_POSITIONS_TIER2: Tier2Position[] = [
  {
    id: 'left_canine_closeup',
    tier: 2,
    label: 'Left Canine Detail',
    description: 'Close-up of left canine and surrounding teeth',
  },
  {
    id: 'right_canine_closeup',
    tier: 2,
    label: 'Right Canine Detail',
    description: 'Close-up of right canine and surrounding teeth',
  },
  {
    id: 'lower_incisors_detail',
    tier: 2,
    label: 'Lower Front Detail',
    description: 'Detailed view of lower incisors',
  },
  {
    id: 'gumline_scan',
    tier: 2,
    label: 'Gum Health',
    description: 'Gumline inspection for health assessment',
  },
];

// ── Constants ─────────────────────────────────────────────────

export const SCAN_MODE_ENHANCED = 'enhanced_3pos' as const;
export const MAX_SCAN_POSITIONS = SCAN_POSITIONS_ENHANCED.length; // 3
export const MAX_RETRIES_PER_POSITION = 3;
export const POSITIONING_TIMEOUT_MS = 20000; // 20s per position

/**
 * Total expected scan duration (all 3 positions)
 * 3 positions × 5s hold + 3 × 3s transitions = 24s (~30 seconds)
 */
export const ESTIMATED_SCAN_DURATION_MS = 30000;

/**
 * Adaptive quality thresholds - lower quality requirements on retry
 * After each failed capture, quality threshold drops by 10%
 */
export const ADAPTIVE_QUALITY_REDUCTION = 0.1;

/**
 * FDI tooth numbering system mapping for coverage analysis
 */
export const FDI_QUADRANTS = {
  Q1: { label: 'Upper Right', teeth: [11, 12, 13, 14, 15, 16, 17, 18] },
  Q2: { label: 'Upper Left', teeth: [21, 22, 23, 24, 25, 26, 27, 28] },
  Q3: { label: 'Lower Left', teeth: [31, 32, 33, 34, 35, 36, 37, 38] },
  Q4: { label: 'Lower Right', teeth: [41, 42, 43, 44, 45, 46, 47, 48] },
};

// ── Utility Functions ─────────────────────────────────────────

/**
 * Calculate total tooth coverage from scan positions
 * @param positions - Array of scan positions
 * @returns Percentage of teeth covered (0-100)
 */
export function calculateCoverage(positions: EnhancedScanPosition[]): number {
  const allTeeth = new Set(
    Object.values(FDI_QUADRANTS).flatMap(q => q.teeth)
  );
  const coveredTeeth = new Set(
    positions.flatMap(pos => pos.coverage.teeth)
  );
  return (coveredTeeth.size / allTeeth.size) * 100;
}

/**
 * Get next position after current index
 * @param currentIndex - Current position index
 * @returns Next position or null if at end
 */
export function getNextPosition(currentIndex: number): EnhancedScanPosition | null {
  if (currentIndex < 0 || currentIndex >= SCAN_POSITIONS_ENHANCED.length - 1) {
    return null;
  }
  return SCAN_POSITIONS_ENHANCED[currentIndex + 1];
}

/**
 * Get current position by index
 * @param currentIndex - Current position index
 * @returns Current position or null if out of bounds
 */
export function getCurrentPosition(currentIndex: number): EnhancedScanPosition | null {
  if (currentIndex < 0 || currentIndex >= SCAN_POSITIONS_ENHANCED.length) {
    return null;
  }
  return SCAN_POSITIONS_ENHANCED[currentIndex];
}

/**
 * Get position by ID
 * @param positionId - Position identifier
 * @returns Position object or undefined
 */
export function getPositionById(positionId: string): EnhancedScanPosition | undefined {
  return SCAN_POSITIONS_ENHANCED.find(pos => pos.id === positionId);
}

/**
 * Calculate adaptive quality threshold based on retry count
 * @param baseQuality - Original quality requirement (0-1)
 * @param retryCount - Number of failed attempts
 * @returns Adjusted quality threshold
 */
export function getAdaptiveQuality(baseQuality: number, retryCount: number): number {
  const reduction = Math.min(retryCount * ADAPTIVE_QUALITY_REDUCTION, 0.3); // Max 30% reduction
  return Math.max(baseQuality - reduction, 0.4); // Never go below 0.4
}
