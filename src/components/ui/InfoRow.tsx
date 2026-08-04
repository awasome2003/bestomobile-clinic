import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon?: string;
  iconColor?: string;
  label: string;
  value: string | React.ReactNode;
  variant?: 'default' | 'highlighted';
}

export function InfoRow({ icon, iconColor, label, value, variant = 'default' }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  const isHighlighted = variant === 'highlighted';
  const bg = isHighlighted ? colors.primaryLight : 'transparent';

  return (
    <View style={[styles.row, { backgroundColor: bg, borderRadius: r.sm, padding: isHighlighted ? s.sm : s.xs }]}>
      {icon && (
        <MaterialCommunityIcons
          name={icon}
          size={18}
          color={iconColor || colors.textTertiary}
          style={{ marginRight: s.sm }}
        />
      )}
      <Text variant="bodySmall" color={colors.textSecondary} style={styles.label}>
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text variant="label" color={colors.textPrimary} style={styles.value} numberOfLines={2}>
          {value}
        </Text>
      ) : (
        <View style={styles.value}>{value}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  label: {
    flex: 1,
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
});
