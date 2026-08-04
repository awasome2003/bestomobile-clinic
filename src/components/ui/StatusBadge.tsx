import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';
import { formatStatus } from '../../utils/status-colors';

interface Props {
  status: string;
  colorKey?: string;
}

export function StatusBadge({ status, colorKey = 'textTertiary' }: Props) {
  const { colors } = useTheme();
  const color = (colors as any)[colorKey] || colors.textTertiary;
  const bgColor = (colors as any)[`${colorKey}Light`] || colors.backgroundTertiary;

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="labelSmall" color={color}>{formatStatus(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 2, height: 22, borderRadius: 999 },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 4 },
});
