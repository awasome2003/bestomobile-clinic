import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { useUIStore } from '../../store/ui.store';

const BANNER_HEIGHT = 36;
const ANIMATION_DURATION = 300;

export function OfflineBanner() {
  const { colors, spacing: s } = useTheme();
  const isOnline = useUIStore((state) => state.isOnline);
  const translateY = useRef(new Animated.Value(-BANNER_HEIGHT)).current;

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: isOnline ? -BANNER_HEIGHT : 0,
      duration: ANIMATION_DURATION,
      useNativeDriver: true,
    }).start();
  }, [isOnline, translateY]);

  // Always render so the animation out can complete,
  // but the banner starts off-screen when online.
  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.error,
          height: BANNER_HEIGHT,
          paddingHorizontal: s.md,
          transform: [{ translateY }],
        },
      ]}
      pointerEvents={isOnline ? 'none' : 'auto'}
    >
      <Text
        variant="caption"
        color={colors.textInverse}
        style={styles.text}
      >
        {'\u26A0\uFE0F'}  No internet connection
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
