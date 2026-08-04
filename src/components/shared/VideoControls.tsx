import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onEndCall: () => void;
  isMicOn: boolean;
  isCameraOn: boolean;
}

export function VideoControls({
  onToggleMic,
  onToggleCamera,
  onEndCall,
  isMicOn,
  isCameraOn,
}: Props) {
  const { colors, spacing: s } = useTheme();

  return (
    <View style={[styles.container, { paddingVertical: s.md, paddingHorizontal: s.lg }]}>
      {/* Mic toggle */}
      <TouchableOpacity
        onPress={onToggleMic}
        activeOpacity={0.7}
        style={[
          styles.controlButton,
          {
            backgroundColor: isMicOn
              ? 'rgba(255, 255, 255, 0.2)'
              : 'rgba(255, 255, 255, 0.4)',
          },
        ]}
      >
        <Text style={styles.controlIcon}>
          {isMicOn ? '\uD83C\uDF99\uFE0F' : '\uD83D\uDD07'}
        </Text>
        <Text style={styles.controlLabel} numberOfLines={1}>
          {isMicOn ? 'Mute' : 'Unmute'}
        </Text>
      </TouchableOpacity>

      {/* End call */}
      <TouchableOpacity
        onPress={onEndCall}
        activeOpacity={0.7}
        style={[
          styles.endCallButton,
          { backgroundColor: colors.error },
        ]}
      >
        <Text style={styles.endCallIcon}>
          {'\uD83D\uDCF5'}
        </Text>
        <Text style={[styles.controlLabel, { color: colors.textInverse }]} numberOfLines={1}>
          End
        </Text>
      </TouchableOpacity>

      {/* Camera toggle */}
      <TouchableOpacity
        onPress={onToggleCamera}
        activeOpacity={0.7}
        style={[
          styles.controlButton,
          {
            backgroundColor: isCameraOn
              ? 'rgba(255, 255, 255, 0.2)'
              : 'rgba(255, 255, 255, 0.4)',
          },
        ]}
      >
        <Text style={styles.controlIcon}>
          {isCameraOn ? '\uD83D\uDCF7' : '\uD83D\uDEAB'}
        </Text>
        <Text style={styles.controlLabel} numberOfLines={1}>
          {isCameraOn ? 'Cam Off' : 'Cam On'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const BUTTON_SIZE = 64;
const END_CALL_SIZE = 72;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 40,
  },
  controlButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlIcon: {
    fontSize: 24,
  },
  controlLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
    fontWeight: '500',
  },
  endCallButton: {
    width: END_CALL_SIZE,
    height: END_CALL_SIZE,
    borderRadius: END_CALL_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
  },
  endCallIcon: {
    fontSize: 28,
  },
});
