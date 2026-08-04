import React, { useRef } from 'react';
import { View, TouchableOpacity, Animated, ViewStyle, StyleSheet, StyleProp } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

const LAYOUT_KEYS = new Set([
  'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'flex', 'flexGrow', 'flexShrink', 'flexBasis',
  'alignSelf',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight',
  'marginHorizontal', 'marginVertical',
  'position', 'top', 'bottom', 'left', 'right',
  'zIndex',
]);

function splitStyle(style?: StyleProp<ViewStyle>): { layout: ViewStyle; visual: ViewStyle } {
  const flat = StyleSheet.flatten(style) || {};
  const layout: Record<string, any> = {};
  const visual: Record<string, any> = {};
  for (const [key, value] of Object.entries(flat)) {
    if (LAYOUT_KEYS.has(key)) {
      layout[key] = value;
    } else {
      visual[key] = value;
    }
  }
  return { layout: layout as ViewStyle, visual: visual as ViewStyle };
}

interface Props {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined' | 'sunken';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, variant = 'default', onPress, style }: Props) {
  const { colors, radius: r, spacing: s, shadows: sh } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const base: ViewStyle = {
    borderRadius: r.md,
    padding: s.md,
    ...(variant === 'default' ? { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.cardBorder, ...sh.sm } : {}),
    ...(variant === 'elevated' ? { backgroundColor: colors.cardBackground, ...sh.md } : {}),
    ...(variant === 'outlined' ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border } : {}),
    ...(variant === 'sunken' ? { backgroundColor: colors.backgroundSecondary } : {}),
  };

  if (onPress) {
    const { layout, visual } = splitStyle(style);

    const onPressIn = () => {
      Animated.spring(scaleAnim, {
        toValue: 0.97,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }).start();
    };
    const onPressOut = () => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }).start();
    };

    return (
      <Animated.View style={[layout, { transform: [{ scale: scaleAnim }] }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={[base, visual]}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}
