import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Card, IconContainer } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';
import { formatINR } from '../../../utils/currency';

interface Props {
  patientsThisMonth: number;
  revenueThisMonth: number;
  onPress: () => void;
}

export function MonthlyStatsRow({ patientsThisMonth, revenueThisMonth, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <Card style={styles.card} onPress={onPress}>
        <IconContainer
          icon="account-group"
          color={colors.primary}
          bgColor={colors.primaryLight}
          size="sm"
        />
        <Text variant="h2" color={colors.textPrimary} style={{ marginTop: 10 }}>
          {patientsThisMonth}
        </Text>
        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
          Patients this month
        </Text>
      </Card>

      <Card style={styles.card} onPress={onPress}>
        <IconContainer
          icon="currency-inr"
          color={colors.success}
          bgColor={colors.successLight}
          size="sm"
        />
        <Text variant="h2" color={colors.textPrimary} style={{ marginTop: 10 }}>
          {formatINR(revenueThisMonth)}
        </Text>
        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
          Revenue this month
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  card: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
  },
});
