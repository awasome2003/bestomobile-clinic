import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Card } from '../ui';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon: string;
  value: number;
  label: string;
  trend?: { value: number; positive: boolean };
  color?: string;
}

export function StatCard({ icon, value, label, trend, color }: Props) {
  const { colors, spacing: s } = useTheme();
  const valueColor = color || colors.textPrimary;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text variant="h3">{icon}</Text>
        {trend && (
          <View
            style={[
              styles.trendBadge,
              { backgroundColor: trend.positive ? colors.successLight : colors.errorLight },
            ]}
          >
            <Text
              variant="caption"
              color={trend.positive ? colors.success : colors.error}
            >
              {trend.positive ? '+' : ''}{trend.value}%
            </Text>
          </View>
        )}
      </View>
      <Text variant="h2" color={valueColor} style={{ marginTop: s.sm }}>
        {value}
      </Text>
      <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: s.xxs }}>
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trendBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
});
