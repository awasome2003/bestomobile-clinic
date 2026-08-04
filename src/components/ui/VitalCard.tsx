import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface VitalCardProps {
  icon: string;
  label: string;
  value: string | number;
  unit?: string;
  color: string;
  bgColor: string;
  onPress?: () => void;
}

export function VitalCard({
  icon,
  label,
  value,
  unit,
  color,
  bgColor,
  onPress,
}: VitalCardProps) {
  const { colors, radius: r, shadows } = useTheme();

  const content = (
    <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: r.lg }, shadows.sm]}>
      <View style={[styles.iconCircle, { backgroundColor: bgColor, borderRadius: r.md }]}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
      </View>
      <View style={styles.textContainer}>
        <View style={styles.valueRow}>
          <Text variant="h3" color={colors.textPrimary}>{value}</Text>
          {unit && (
            <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
              {unit}
            </Text>
          )}
        </View>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.wrapper}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={styles.wrapper}>{content}</View>;
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  card: {
    padding: 16,
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    gap: 2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
});
