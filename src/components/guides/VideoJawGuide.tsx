/**
 * Video Jaw Guide (React Native) — Video demonstrations for jaw positions.
 *
 * Simple video player showing 3 core jaw positions - much easier than 3D models!
 *
 * @version 2.0 (Video-based)
 * @date April 2026
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Video from 'react-native-video';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getCurrentPosition } from '../../constants/enhancedScanPositions';
import { colors } from '../../theme/colors';

// Video sources (update these paths after adding your videos)
const POSITION_VIDEOS = {
  front_smile: require('../../assets/videos/guides/front-smile.mp4'),
  left_lateral: require('../../assets/videos/guides/left-lateral.mp4'),
  right_lateral: require('../../assets/videos/guides/right-lateral.mp4'),
};

interface VideoJawGuideProps {
  currentPositionIndex: number;
  autoPlay?: boolean;
  style?: any;
}

export default function VideoJawGuide({
  currentPositionIndex = 0,
  autoPlay = true,
  style
}: VideoJawGuideProps) {
  const videoRef = useRef<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const position = getCurrentPosition(currentPositionIndex);
  const videoSource = position ? POSITION_VIDEOS[position.id as keyof typeof POSITION_VIDEOS] : null;

  // Reset loading state when position changes
  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [currentPositionIndex]);

  if (!position || !videoSource) {
    return (
      <View style={[styles.container, styles.placeholder, style]}>
        <MaterialCommunityIcons name="tooth-outline" size={32} color={colors.primary} />
        <Text style={styles.placeholderText}>Ready to scan</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {/* Video player */}
      <Video
        ref={videoRef}
        source={videoSource}
        style={styles.video}
        repeat
        muted
        paused={!autoPlay}
        resizeMode="cover"
        onLoad={() => setIsLoaded(true)}
        onError={(error) => {
          console.error('[VideoGuide] Error:', error);
          setHasError(true);
        }}
      />

      {/* Loading overlay */}
      {!isLoaded && !hasError && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading guide...</Text>
        </View>
      )}

      {/* Error fallback */}
      {hasError && (
        <View style={styles.errorOverlay}>
          <MaterialCommunityIcons name="video-outline" size={32} color={colors.textSecondary} />
          <Text style={styles.errorText}>{position.label}</Text>
        </View>
      )}

      {/* Instruction badge */}
      <View style={styles.instructionOverlay}>
        <View style={styles.instructionBadge}>
          <Text style={styles.instructionLabel}>{position.label}</Text>
          <Text style={styles.instructionProgress}>
            {currentPositionIndex + 1} of 3
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.primary,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    gap: 12,
  },
  loadingText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    gap: 12,
  },
  errorIcon: {
    fontSize: 48,
  },
  errorText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  instructionOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  instructionBadge: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    gap: 4,
  },
  instructionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  instructionProgress: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  placeholderIcon: {
    fontSize: 48,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});

/**
 * SETUP INSTRUCTIONS:
 *
 * 1. Install react-native-video:
 *    npm install react-native-video
 *    cd ios && pod install (for iOS)
 *
 * 2. Record 3 videos (5-10 seconds each, portrait orientation):
 *    - Front teeth smile
 *    - Left side teeth
 *    - Right side teeth
 *
 * 3. Compress videos (important for mobile!):
 *    ffmpeg -i input.mp4 -vcodec h264 -b:v 500k -s 720x1280 output.mp4
 *
 * 4. Place videos in:
 *    BestoClinicMobile/src/assets/videos/guides/
 *    - front-smile.mp4
 *    - left-lateral.mp4
 *    - right-lateral.mp4
 *
 * 5. Update POSITION_VIDEOS paths above if different location
 *
 * TARGET: Each video < 1MB for fast loading!
 */
