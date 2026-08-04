import type { ThemeColors } from '../theme/colors';
import type { typography } from '../theme/typography';
import type { spacing, layout } from '../theme/spacing';
import type { shadows } from '../theme/shadows';
import type { radius } from '../theme/radius';

export type Colors = ThemeColors;
export type Typography = typeof typography;
export type Spacing = typeof spacing;
export type Layout = typeof layout;
export type Shadows = typeof shadows;
export type Radius = typeof radius;

export interface Theme {
  isDark: boolean;
  colors: Colors;
  typography: Typography;
  spacing: Spacing;
  layout: Layout;
  shadows: Shadows;
  radius: Radius;
}
