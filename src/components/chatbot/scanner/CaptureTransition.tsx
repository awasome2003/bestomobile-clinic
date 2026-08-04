/**
 * CaptureTransition — Position transition animation (Mobile).
 * Shows checkmark + next position label during the transition.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../ui';
import { SCAN_POSITIONS } from '../../../constants/dentalScanGuide';

interface Props {
  visible: boolean;
  nextPosition: number;
}

export default function CaptureTransition({ visible, nextPosition }: Props) {
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  const nextPos = SCAN_POSITIONS[nextPosition];

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 200, friction: 15, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.timing(opacityAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    }
  }, [visible, opacityAnim, scaleAnim]);

  if (!visible) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.container, { opacity: opacityAnim }]}>
      <Animated.View style={[styles.content, { transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.checkCircle}>
          <MaterialCommunityIcons name="check" size={24} color="#fff" />
        </View>

        {nextPos && (
          <>
            <Text style={styles.nextLabel}>Next position</Text>
            <Text style={styles.nextTitle}>{nextPos.label}</Text>
          </>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  content: {
    alignItems: 'center',
  },
  checkCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(16,185,129,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  nextLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '500',
  },
  nextTitle: {
    color: '#00e5ff',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
});
