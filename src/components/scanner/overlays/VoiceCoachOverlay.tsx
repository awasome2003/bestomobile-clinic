/**
 * VoiceCoachOverlay - Ambient voice indicator for mobile
 * Replaces chat bubbles with minimal waveform + auto-hiding text
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

interface VoiceCoachOverlayProps {
  isActive: boolean;
  currentMessage: string;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
}

/**
 * VoiceCoachOverlay Component
 * Shows animated waveform bars + auto-hiding text message
 */
export default function VoiceCoachOverlay({
  isActive,
  currentMessage,
  voiceEnabled,
  onToggleVoice,
}: VoiceCoachOverlayProps) {
  // Animated values for waveform bars
  const bar1 = React.useRef(new Animated.Value(0.3)).current;
  const bar2 = React.useRef(new Animated.Value(0.3)).current;
  const bar3 = React.useRef(new Animated.Value(0.3)).current;
  const bar4 = React.useRef(new Animated.Value(0.3)).current;
  const bar5 = React.useRef(new Animated.Value(0.3)).current;

  // Animated value for text
  const textOpacity = React.useRef(new Animated.Value(0)).current;

  /**
   * Animate waveform when active
   */
  useEffect(() => {
    if (isActive) {
      // Start waveform animation
      const animations = [
        { bar: bar1, delay: 0 },
        { bar: bar2, delay: 100 },
        { bar: bar3, delay: 200 },
        { bar: bar4, delay: 300 },
        { bar: bar5, delay: 400 },
      ];

      const loops = animations.map(({ bar, delay }) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(bar, {
              toValue: 1,
              duration: 400,
              useNativeDriver: false,
            }),
            Animated.timing(bar, {
              toValue: 0.3,
              duration: 400,
              useNativeDriver: false,
            }),
          ])
        )
      );

      loops.forEach((loop) => loop.start());

      return () => {
        loops.forEach((loop) => loop.stop());
      };
    } else {
      // Reset to idle state
      [bar1, bar2, bar3, bar4, bar5].forEach((bar) => {
        Animated.timing(bar, {
          toValue: 0.3,
          duration: 200,
          useNativeDriver: false,
        }).start();
      });
    }
  }, [isActive]);

  /**
   * Animate text fade in/out.
   * Duration scales with message length so text stays visible long enough
   * to match the spoken audio (~150 words/min average TTS speed).
   */
  useEffect(() => {
    if (currentMessage) {
      // Fade in
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Calculate display duration based on word count (~400ms per word, min 3s, max 8s)
      const wordCount = currentMessage.split(/\s+/).length;
      const displayMs = Math.min(8000, Math.max(3000, wordCount * 400));

      const timer = setTimeout(() => {
        Animated.timing(textOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start();
      }, displayMs);

      return () => clearTimeout(timer);
    } else {
      textOpacity.setValue(0);
    }
  }, [currentMessage]);

  const bars = [bar1, bar2, bar3, bar4, bar5];

  return (
    <View style={styles.container}>
      {/* Waveform bars */}
      <View style={styles.waveform}>
        {bars.map((bar, index) => (
          <Animated.View
            key={index}
            style={[
              styles.bar,
              {
                height: bar.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 32],
                }),
                opacity: bar.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.3, 1],
                }),
              },
            ]}
          />
        ))}
      </View>

      {/* Auto-hiding text message */}
      {currentMessage ? (
        <Animated.View style={[styles.messageContainer, { opacity: textOpacity }]}>
          <Text style={styles.messageText}>{currentMessage}</Text>
        </Animated.View>
      ) : null}

      {/* Voice toggle button */}
      <TouchableOpacity
        onPress={onToggleVoice}
        style={styles.toggleButton}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons
          name={voiceEnabled ? 'volume-high' : 'volume-off'}
          size={20}
          color="#fff"
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 30,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  bar: {
    width: 4,
    borderRadius: 2,
    backgroundColor: '#22d3ee', // cyan-400
  },
  messageContainer: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    marginTop: 8,
  },
  messageText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  toggleButton: {
    position: 'absolute',
    top: 0,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
