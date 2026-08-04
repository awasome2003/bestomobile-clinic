/**
 * ScanCelebration — Completion celebration animation (Mobile).
 * Green checkmark + pulse + sparkle effect.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../ui';

interface Props {
  visible: boolean;
}

export default function ScanCelebration({ visible }: Props) {
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const textAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      Animated.timing(opacityAnim, { toValue: 0, duration: 400, useNativeDriver: true }).start();
      return;
    }

    // Sequence: fade in → scale check → pulse → show text
    Animated.sequence([
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 150, friction: 10, useNativeDriver: true }),
      Animated.parallel([
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.5, duration: 600, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
          ]),
          { iterations: 2 },
        ),
        Animated.timing(textAnim, { toValue: 1, duration: 400, delay: 200, useNativeDriver: true }),
      ]),
    ]).start();
  }, [visible, opacityAnim, scaleAnim, pulseAnim, textAnim]);

  if (!visible) return null;

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [1, 1.5],
    outputRange: [0.5, 0],
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.container, { opacity: opacityAnim }]}>
      {/* Green tint */}
      <View style={styles.greenTint} />

      {/* Pulse ring */}
      <Animated.View
        style={[
          styles.pulseRing,
          { transform: [{ scale: pulseAnim }], opacity: pulseOpacity },
        ]}
      />

      {/* Checkmark */}
      <Animated.View style={[styles.checkCircle, { transform: [{ scale: scaleAnim }] }]}>
        <MaterialCommunityIcons name="check-bold" size={36} color="#fff" />
      </Animated.View>

      {/* Text */}
      <Animated.View style={{ opacity: textAnim, marginTop: 16 }}>
        <Text style={styles.title}>Scan Complete!</Text>
        <Text style={styles.subtitle}>Analyzing your dental health...</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  greenTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16,185,129,0.1)',
  },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#10b981',
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  title: {
    color: '#10b981',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
  },
});
