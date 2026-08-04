import React from 'react';
import { TouchableOpacity, ActivityIndicator, StyleSheet, ViewStyle, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  title, onPress, variant = 'primary', size = 'md', loading, disabled, leftIcon, fullWidth, style,
}: Props) {
  const { colors, radius: r, spacing: s } = useTheme();

  const heights: Record<Size, number> = { sm: 36, md: 44, lg: 52 };
  const paddings: Record<Size, number> = { sm: 16, md: 20, lg: 28 };
  const fontVariant = size === 'sm' ? 'buttonSmall' : 'button';

  const bgColors: Record<Variant, string> = {
    primary: colors.primary,
    secondary: colors.surface,
    outline: 'transparent',
    ghost: 'transparent',
    danger: colors.error,
    success: colors.secondary,
  };

  const textColors: Record<Variant, string> = {
    primary: colors.textInverse,
    secondary: colors.primaryText,
    outline: colors.primary,
    ghost: colors.primary,
    danger: colors.textInverse,
    success: colors.textInverse,
  };

  const borderStyles: ViewStyle =
    variant === 'outline' ? { borderWidth: 1, borderColor: colors.border } :
    variant === 'secondary' ? { borderWidth: 1, borderColor: colors.borderFocus } :
    {};

  const opacity = disabled || loading ? 0.5 : 1;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
      style={[
        styles.btn,
        {
          height: heights[size],
          paddingHorizontal: paddings[size],
          backgroundColor: bgColors[variant],
          borderRadius: r.sm,
          opacity,
        },
        borderStyles,
        fullWidth && { width: '100%' },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColors[variant]} size="small" />
      ) : (
        <View style={styles.content}>
          {leftIcon && <View style={{ marginRight: s.sm }}>{leftIcon}</View>}
          <Text variant={fontVariant} color={textColors[variant]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center' },
});
