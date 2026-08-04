import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export function Toast({ message, type }: Props) {
  const { colors, radius: r, shadows: sh } = useTheme();
  const bgMap = { success: colors.success, error: colors.error, warning: colors.warning, info: colors.info };
  return (
    <View style={[styles.toast, { backgroundColor: bgMap[type], borderRadius: r.md }, sh.lg]}>
      <Text variant="label" color={colors.textInverse}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', top: 60, left: 16, right: 16, paddingHorizontal: 16, paddingVertical: 12, zIndex: 9999 },
});
