export const palette = {
  // ── Primary Scale (Blue) — from brand #2E5FA2 ──
  primary50:  '#EEF4FB',
  primary100: '#D5E3F5',
  primary200: '#ABC7EB',
  primary300: '#7FA8DF',
  primary400: '#5488D0',
  primary500: '#2E6AB8',
  primary600: '#2E5FA2',
  primary700: '#264D84',
  primary800: '#1F3D68',
  primary900: '#1A3155',
  primary950: '#0F1D33',

  // ── Secondary Scale (Green) — from brand #4CA626 ──
  secondary50:  '#F2FAF0',
  secondary100: '#E0F4DB',
  secondary200: '#C1E8B7',
  secondary300: '#94D680',
  secondary400: '#6BC44E',
  secondary500: '#4CA626',
  secondary600: '#3D8A1F',
  secondary700: '#316E19',
  secondary800: '#285814',
  secondary900: '#204810',
  secondary950: '#112808',

  // ── Neutral Scale — Slate Blue tinted ──
  neutral50:  '#F8FAFB',
  neutral100: '#F1F4F6',
  neutral200: '#E4E8EC',
  neutral300: '#CED4DA',
  neutral400: '#A8B2BD',
  neutral500: '#7C8A97',
  neutral600: '#556170',
  neutral700: '#3D4A57',
  neutral800: '#27333F',
  neutral900: '#151E27',
  neutral950: '#0B1015',

  // ── Semantic Colors ──
  green50:  '#F2FAF0',
  green500: '#22C55E',
  green600: '#16A34A',
  yellow50: '#FFFBEB',
  yellow400:'#FACC15',
  yellow500:'#F59E0B',
  red50:    '#FEF2F2',
  red500:   '#EF4444',
  red600:   '#DC2626',
  blue50:   '#EFF6FF',
  blue500:  '#3B82F6',
  blue600:  '#2563EB',
  purple500:'#8B5CF6',
  purple600:'#7C3AED',

  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
} as const;

export const lightColors = {
  background:          palette.neutral50,
  backgroundSecondary: palette.neutral100,
  backgroundTertiary:  palette.neutral200,
  surface:             palette.white,
  surfaceElevated:     palette.white,

  textPrimary:   palette.neutral900,
  textSecondary: palette.neutral600,
  textTertiary:  palette.neutral500,
  textDisabled:  palette.neutral400,
  textInverse:   palette.white,

  primary:        palette.primary600,
  primaryPressed: palette.primary700,
  primaryLight:   palette.primary50,
  primaryText:    palette.primary700,
  headerGradientStart: palette.primary600,
  headerGradientEnd:   palette.primary700,

  secondary:        palette.secondary500,
  secondaryPressed: palette.secondary600,
  secondaryLight:   palette.secondary50,
  secondaryText:    palette.secondary700,

  border:      palette.neutral300,
  borderLight: palette.neutral200,
  borderFocus: palette.primary500,

  success:      palette.secondary500,
  successLight: palette.secondary50,
  warning:      palette.yellow500,
  warningLight: palette.yellow50,
  error:        palette.red500,
  errorLight:   palette.red50,
  info:         palette.primary600,
  infoLight:    palette.primary50,

  tabBarBackground: palette.white,
  tabBarBorder:     palette.neutral200,
  tabBarActive:     palette.primary600,
  tabBarInactive:   palette.neutral400,

  cardBackground: palette.white,
  cardBorder:     palette.neutral200,

  shimmer:          palette.neutral200,
  shimmerHighlight: palette.neutral100,

  overlay: 'rgba(11, 16, 21, 0.5)',
} as const;

/**
 * Every theme token is a colour string. Deriving this from `typeof lightColors`
 * directly would carry the `as const` literal types through (e.g. `'#151E27'`),
 * which makes any reassignment — `let c = colors.textPrimary; c = colors.textInverse`
 * — a type error. Mapping to `string` keeps the key set exact while widening values.
 */
export type ThemeColors = { [K in keyof typeof lightColors]: string };

export const darkColors: ThemeColors = {
  background:          palette.neutral950,
  backgroundSecondary: palette.neutral900,
  backgroundTertiary:  palette.neutral800,
  surface:             palette.neutral900,
  surfaceElevated:     palette.neutral800,

  textPrimary:   palette.neutral50,
  textSecondary: palette.neutral300,
  textTertiary:  palette.neutral400,
  textDisabled:  palette.neutral600,
  textInverse:   palette.neutral950,

  primary:        palette.primary400,
  primaryPressed: palette.primary500,
  primaryLight:   'rgba(46, 95, 162, 0.15)',
  primaryText:    palette.primary300,
  headerGradientStart: palette.primary900,
  headerGradientEnd:   palette.primary950,

  secondary:        palette.secondary400,
  secondaryPressed: palette.secondary500,
  secondaryLight:   'rgba(76, 166, 38, 0.15)',
  secondaryText:    palette.secondary300,

  border:      palette.neutral700,
  borderLight: palette.neutral800,
  borderFocus: palette.primary400,

  success:      '#4ADE80',
  successLight: 'rgba(76, 166, 38, 0.15)',
  warning:      '#FBBF24',
  warningLight: 'rgba(245, 158, 11, 0.15)',
  error:        '#F87171',
  errorLight:   'rgba(239, 68, 68, 0.15)',
  info:         '#60A5FA',
  infoLight:    'rgba(46, 95, 162, 0.15)',

  tabBarBackground: palette.neutral900,
  tabBarBorder:     palette.neutral800,
  tabBarActive:     palette.primary400,
  tabBarInactive:   palette.neutral500,

  cardBackground: palette.neutral900,
  cardBorder:     palette.neutral800,

  shimmer:          palette.neutral800,
  shimmerHighlight: palette.neutral700,

  overlay: 'rgba(0, 0, 0, 0.6)',
};
