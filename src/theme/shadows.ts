import { Platform, ViewStyle } from 'react-native';

/**
 * Brand blue tinted shadows per DESIGN_BLUEPRINT §6.2
 * Shadow color: #2E5FA2 (brand blue) at low opacity
 */
function shadow(
  offsetY: number,
  opacity: number,
  shadowRadius: number,
  elevation: number,
): ViewStyle {
  return Platform.select({
    ios: {
      shadowColor: '#2E5FA2',
      shadowOffset: { width: 0, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: shadowRadius,
    },
    android: { elevation },
  }) as ViewStyle;
}

export const shadows = {
  xs: shadow(1, 0.05, 2, 1),
  sm: shadow(2, 0.08, 4, 2),
  md: shadow(4, 0.08, 8, 4),
  lg: shadow(8, 0.10, 16, 8),
  xl: shadow(16, 0.14, 24, 12),
} as const;
