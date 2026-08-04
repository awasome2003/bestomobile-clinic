import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface MenuRowProps {
  icon: string;
  label: string;
  value?: string;
  badge?: number;
  onPress?: () => void;
  destructive?: boolean;
  iconColor?: string;
  iconBgColor?: string;
}

export function MenuRow({
  icon,
  label,
  value,
  badge,
  onPress,
  destructive = false,
  iconColor,
  iconBgColor,
}: MenuRowProps) {
  const { colors, radius: r } = useTheme();

  const fg = destructive ? colors.error : (iconColor || colors.primary);
  const bg = destructive ? colors.errorLight : (iconBgColor || colors.primaryLight);
  const textColor = destructive ? colors.error : colors.textPrimary;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.6}
      disabled={!onPress}
    >
      <View style={[styles.iconCircle, { backgroundColor: bg, borderRadius: r.md }]}>
        <MaterialCommunityIcons name={icon} size={20} color={fg} />
      </View>
      <View style={styles.content}>
        <Text variant="body" color={textColor} style={{ flex: 1 }}>{label}</Text>
        {value && (
          <Text variant="bodySmall" color={colors.textTertiary} style={{ marginRight: 8 }}>
            {value}
          </Text>
        )}
        {badge != null && badge > 0 && (
          <View style={[styles.badge, { backgroundColor: colors.error }]}>
            <Text variant="caption" color="#ffffff" style={{ fontSize: 10, lineHeight: 14 }}>
              {badge > 99 ? '99+' : String(badge)}
            </Text>
          </View>
        )}
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textDisabled} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  iconCircle: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    marginRight: 8,
  },
});
