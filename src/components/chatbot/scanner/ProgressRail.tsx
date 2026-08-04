/**
 * ProgressRail — Horizontal thumbnail progress strip (Mobile).
 * Shows 3 circular slots for each scan position.
 */

import React, { useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Animated } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../ui';
import { SCAN_POSITIONS } from '../../../constants/dentalScanGuide';
import type { CapturedFrame } from './scannerStateMachine';

interface Props {
  currentPosition: number;
  captures: CapturedFrame[];
}

function PulseRing() {
  const anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1.3, duration: 1000, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  const opacity = anim.interpolate({ inputRange: [1, 1.3], outputRange: [0.6, 0] });

  return (
    <Animated.View
      style={[styles.pulseRing, { transform: [{ scale: anim }], opacity }]}
      pointerEvents="none"
    />
  );
}

export default function ProgressRail({ currentPosition, captures }: Props) {
  return (
    <View style={styles.container}>
      {SCAN_POSITIONS.map((pos, i) => {
        const captured = captures.find((c) => c.angle === pos.id);
        const isActive = i === currentPosition && !captured;
        const isDone = !!captured;

        return (
          <View key={pos.id} style={styles.item}>
            <View style={styles.slotOuter}>
              {/* Slot circle */}
              <View
                style={[
                  styles.slot,
                  isDone && styles.slotDone,
                  isActive && styles.slotActive,
                ]}
              >
                {isDone && captured.thumbnailUri ? (
                  <Image source={{ uri: captured.thumbnailUri }} style={styles.thumbnail} />
                ) : (
                  <Text style={[styles.slotNumber, isActive && styles.slotNumberActive]}>
                    {i + 1}
                  </Text>
                )}
              </View>

              {/* Checkmark badge */}
              {isDone && (
                <View style={styles.checkBadge}>
                  <MaterialCommunityIcons name="check" size={10} color="#fff" />
                </View>
              )}

              {/* Active pulse */}
              {isActive && <PulseRing />}
            </View>

            {/* Label */}
            <Text
              style={[
                styles.label,
                isDone && styles.labelDone,
                isActive && styles.labelActive,
              ]}
            >
              {pos.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const SLOT_SIZE = 44;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  item: {
    alignItems: 'center',
    gap: 4,
  },
  slotOuter: {
    position: 'relative',
    width: SLOT_SIZE + 8,
    height: SLOT_SIZE + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slot: {
    width: SLOT_SIZE,
    height: SLOT_SIZE,
    borderRadius: SLOT_SIZE / 2,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slotDone: {
    borderStyle: 'solid',
    borderColor: '#10b981',
  },
  slotActive: {
    borderStyle: 'solid',
    borderColor: '#00e5ff',
  },
  thumbnail: {
    width: SLOT_SIZE - 4,
    height: SLOT_SIZE - 4,
    borderRadius: (SLOT_SIZE - 4) / 2,
  },
  slotNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.3)',
  },
  slotNumberActive: {
    color: '#00e5ff',
  },
  checkBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: SLOT_SIZE + 4,
    height: SLOT_SIZE + 4,
    borderRadius: (SLOT_SIZE + 4) / 2,
    borderWidth: 2,
    borderColor: '#00e5ff',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.4)',
  },
  labelDone: {
    color: '#10b981',
  },
  labelActive: {
    color: '#00e5ff',
  },
});
