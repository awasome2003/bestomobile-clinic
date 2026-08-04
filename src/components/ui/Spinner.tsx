import React from 'react';
import { ActivityIndicator, View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  size?: 'small' | 'large';
  color?: string;
  fullScreen?: boolean;
  style?: ViewStyle;
}

export function Spinner({ size = 'small', color, fullScreen, style }: Props) {
  const { colors } = useTheme();
  if (fullScreen) {
    return (
      <View style={[styles.full, { backgroundColor: colors.background }, style]}>
        <ActivityIndicator size="large" color={color || colors.primary} />
      </View>
    );
  }
  return <ActivityIndicator size={size} color={color || colors.primary} style={style} />;
}

const styles = StyleSheet.create({
  full: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
