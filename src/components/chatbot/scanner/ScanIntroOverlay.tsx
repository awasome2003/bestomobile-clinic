/**
 * ScanIntroOverlay — Animated 3-position preview before scanning starts (Mobile).
 * Auto-dismisses after 4 seconds, or user can tap to skip.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableWithoutFeedback, Animated } from 'react-native';
import { Text } from '../../ui';
import PositionSilhouette from './PositionSilhouette';
import { SCAN_POSITIONS } from '../../../constants/dentalScanGuide';

interface Props {
  visible: boolean;
  onDone: () => void;
  onSkip: () => void;
}

export default function ScanIntroOverlay({ visible, onDone, onSkip }: Props) {
  const opacityAnim = useRef(new Animated.Value(0)).current;
  // One ref holding the whole array — calling useRef inside .map() puts a hook
  // in a callback, which only happens to work because SCAN_POSITIONS has a
  // fixed length. This keeps the hook count constant by construction.
  const items = useRef(SCAN_POSITIONS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (!visible) {
      Animated.timing(opacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start();
      return;
    }

    // Fade in
    Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();

    // Stagger items
    const staggerAnims = items.map((anim, i) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        delay: 300 + i * 300,
        useNativeDriver: true,
      }),
    );
    Animated.stagger(300, staggerAnims).start();

    // Auto-dismiss
    const timer = setTimeout(() => {
      onDone();
    }, 4000);

    return () => clearTimeout(timer);
  }, [visible, onDone]);

  if (!visible) return null;

  return (
    <TouchableWithoutFeedback onPress={onSkip}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.container, { opacity: opacityAnim }]}>
        <Text style={styles.title}>4 Quick Positions</Text>

        <View style={styles.row}>
          {SCAN_POSITIONS.map((pos, i) => {
            const translateY = items[i].interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            });
            return (
              <Animated.View
                key={pos.id}
                style={[styles.posItem, { opacity: items[i], transform: [{ translateY }] }]}
              >
                <PositionSilhouette position={pos.id} size={70} />
                <Text style={styles.posLabel}>{pos.label}</Text>
              </Animated.View>
            );
          })}
        </View>

        <Text style={styles.hint}>Tap anywhere to start</Text>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  title: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  posItem: {
    alignItems: 'center',
  },
  posLabel: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  hint: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    marginTop: 32,
  },
});
