import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { formatINR } from '../../utils/currency';

interface PendingPaymentBannerProps {
  amount: number;
  count: number;
  onPress: () => void;
}

export function PendingPaymentBanner({ amount, count, onPress }: PendingPaymentBannerProps) {
  const { colors, radius: r } = useTheme();

  if (amount <= 0) return null;

  return (
    <TouchableOpacity
      style={[styles.banner, { backgroundColor: colors.warningLight, borderRadius: r.lg }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.warningLight }]}>
        <MaterialCommunityIcons name="receipt" size={20} color={colors.warning} />
      </View>
      <View style={styles.textContainer}>
        <Text variant="label" color={colors.textPrimary}>
          {formatINR(amount)} pending
        </Text>
        <Text variant="caption" color={colors.textSecondary}>
          {count} {count === 1 ? 'invoice' : 'invoices'} awaiting payment
        </Text>
      </View>
      <View style={styles.cta}>
        <Text variant="labelSmall" color={colors.warning}>Pay</Text>
        <MaterialCommunityIcons name="chevron-right" size={16} color={colors.warning} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});
