/**
 * Haptics Utility - Tactile feedback for scanner actions
 * Wraps expo-haptics with scanner-specific patterns
 */

import * as Haptics from 'expo-haptics';

export enum HapticPattern {
  LIGHT = 'light',
  MEDIUM = 'medium',
  HEAVY = 'heavy',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
  SELECTION = 'selection',
}

/**
 * Trigger haptic feedback
 */
export const triggerHaptic = async (pattern: HapticPattern): Promise<void> => {
  try {
    switch (pattern) {
      case HapticPattern.LIGHT:
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;

      case HapticPattern.MEDIUM:
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;

      case HapticPattern.HEAVY:
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;

      case HapticPattern.SUCCESS:
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;

      case HapticPattern.WARNING:
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;

      case HapticPattern.ERROR:
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;

      case HapticPattern.SELECTION:
        await Haptics.selectionAsync();
        break;

      default:
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch (error) {
    console.warn('[Haptics] Feedback failed:', error);
  }
};

/**
 * Scanner-specific haptic patterns
 */
export const scannerHaptics = {
  /** Countdown tick */
  countdownTick: () => triggerHaptic(HapticPattern.LIGHT),

  /** Photo capture */
  capture: () => triggerHaptic(HapticPattern.HEAVY),

  /** Validation success */
  validationSuccess: () => triggerHaptic(HapticPattern.SUCCESS),

  /** Validation failure */
  validationFailure: () => triggerHaptic(HapticPattern.WARNING),

  /** Position transition */
  transition: () => triggerHaptic(HapticPattern.MEDIUM),

  /** Scan complete */
  complete: async () => {
    await triggerHaptic(HapticPattern.SUCCESS);
    // Double tap for emphasis
    setTimeout(() => triggerHaptic(HapticPattern.SUCCESS), 100);
  },

  /** Button press */
  buttonPress: () => triggerHaptic(HapticPattern.SELECTION),

  /** Toggle switch */
  toggle: () => triggerHaptic(HapticPattern.LIGHT),
};

export default scannerHaptics;
