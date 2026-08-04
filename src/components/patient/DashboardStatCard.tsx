import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Card } from '../ui';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon: string;
  value: number;
  label: string;
  valueColor?: string;
}

export function DashboardStatCard({ icon, value, label, valueColor }: Props) {
  const { colors, spacing: s } = useTheme();
  const displayColor = valueColor || colors.textPrimary;

  return (
    <Card style={styles.card}>
      <Text variant="h3" style={{ marginBottom: s.xs }}>
        {icon}
      </Text>
      <Text variant="h2" color={displayColor}>
        {value}
      </Text>
      <Text
        variant="caption"
        color={colors.textSecondary}
        style={{ marginTop: s.xxs }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    alignItems: 'center',
  },
});
