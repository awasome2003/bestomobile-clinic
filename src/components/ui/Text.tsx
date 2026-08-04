import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type { typography } from '../../theme/typography';

interface Props extends TextProps {
  variant?: keyof typeof typography;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

export function Text({ variant = 'body', color, align, style, ...rest }: Props) {
  const { typography: t, colors } = useTheme();
  return (
    <RNText
      style={[t[variant], { color: color || colors.textPrimary }, align && { textAlign: align }, style]}
      {...rest}
    />
  );
}
