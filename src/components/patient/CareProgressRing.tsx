import React from 'react';
import { View, StyleSheet } from 'react-native';
import { CircularProgress } from '../ui/CircularProgress';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

interface CareProgressRingProps {
  completed: number;
  total: number;
  size?: number;
  label?: string;
}

export function CareProgressRing({
  completed,
  total,
  size = 120,
  label = "today's tasks",
}: CareProgressRingProps) {
  const { colors } = useTheme();
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <View style={styles.container}>
      <CircularProgress
        value={completed}
        max={total}
        size={size}
        strokeWidth={size > 80 ? 10 : 6}
        color={colors.primary}
        bgColor={colors.primaryLight}
      >
        <Text variant="h2" color={colors.textPrimary}>{percentage}%</Text>
      </CircularProgress>
      <View style={styles.stats}>
        <Text variant="h4" color={colors.textPrimary}>
          {completed} of {total}
        </Text>
        <Text variant="bodySmall" color={colors.textSecondary}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  stats: {
    flex: 1,
    gap: 2,
  },
});
