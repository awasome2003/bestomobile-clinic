import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon: React.ReactNode;
  onPress: () => void;
  color?: string;
  style?: ViewStyle;
  label?: string;
}

export function FloatingActionButton({ icon, onPress, color, style, label }: Props) {
  const { colors, radius: r, shadows: sh } = useTheme();
  const bg = color || colors.primary;
  const renderedIcon = typeof icon === 'string'
    ? <MaterialCommunityIcons name={icon} size={24} color={colors.textInverse} />
    : icon;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.fab, { backgroundColor: bg, borderRadius: label ? r.xl : r.full }, sh.lg, style]}
    >
      {renderedIcon}
      {label && <Text variant="buttonSmall" color={colors.textInverse} style={{ marginLeft: 8 }}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: { position: 'absolute', bottom: 24, right: 16, width: 56, height: 56, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
});
