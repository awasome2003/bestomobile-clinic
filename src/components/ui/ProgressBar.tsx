import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  value: number;
  max?: number;
  color: string;
  trackColor?: string;
  height?: number;
  animated?: boolean;
  showLabel?: boolean;
  style?: ViewStyle;
}

export function ProgressBar({
  value,
  max = 100,
  color,
  trackColor,
  height = 6,
  animated = true,
  showLabel = false,
  style,
}: Props) {
  const { colors } = useTheme();
  const widthAnim = useRef(new Animated.Value(0)).current;
  const pct = max > 0 ? Math.min(Math.max(value / max, 0), 1) * 100 : 0;

  useEffect(() => {
    if (animated) {
      Animated.timing(widthAnim, {
        toValue: pct,
        duration: 600,
        useNativeDriver: false,
      }).start();
    } else {
      widthAnim.setValue(pct);
    }
  }, [pct, animated, widthAnim]);

  const track = trackColor || colors.backgroundTertiary;

  return (
    <View style={style}>
      {showLabel && (
        <Text variant="labelSmall" color={colors.textSecondary} style={styles.label}>
          {Math.round(pct)}%
        </Text>
      )}
      <View style={[styles.track, { height, backgroundColor: track, borderRadius: height / 2 }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              height,
              backgroundColor: color,
              borderRadius: height / 2,
              width: widthAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  label: {
    textAlign: 'right',
    marginBottom: 4,
  },
});
