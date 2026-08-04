/**
 * Jaw Model Guide (React Native) — 3D animated guide showing target jaw positions.
 *
 * Phase 1 Implementation:
 * - Placeholder with animated illustrations (React Native Animated)
 * - Shows target pose for each position
 * - Smooth transitions between positions
 *
 * Phase 2 Enhancement (when 3D model acquired):
 * - Replace with expo-gl + three.js or react-native-3d
 * - Actual jaw animations from GLTF model
 * - Camera angle transitions
 *
 * @version 2.0 (Placeholder)
 * @date April 2026
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getCurrentPosition, type EnhancedScanPosition } from '../../constants/enhancedScanPositions';
import { colors } from '../../theme/colors';

interface PositionIllustrationProps {
  animate: boolean;
}

/**
 * Position illustration components (Animated placeholders)
 * TODO: Replace with actual 3D model when available
 */
const PositionIllustrations: Record<string, React.FC<PositionIllustrationProps>> = {
  front_smile: ({ animate }) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (animate) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
          ])
        ).start();
      }
    }, [animate, pulseAnim]);

    return (
      <Animated.View style={[styles.illustration, { transform: [{ scale: pulseAnim }] }]}>
        <View style={[styles.headOutline, styles.headFront]}>
          <View style={[styles.mouth, styles.mouthSmile]}>
            <View style={styles.teethRow}>
              {[...Array(4)].map((_, i) => (
                <View key={i} style={styles.tooth} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.instructionOverlay}>
          <MaterialCommunityIcons name="emoticon-happy-outline" size={32} color={colors.primary} />
          <Text style={styles.instructionText}>Big Smile</Text>
        </View>
      </Animated.View>
    );
  },

  left_lateral: ({ animate }) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (animate) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
          ])
        ).start();
      }
    }, [animate, pulseAnim]);

    return (
      <Animated.View style={[styles.illustration, { transform: [{ scale: pulseAnim }] }]}>
        <View style={[styles.headOutline, styles.headRotatedRight]}>
          <View style={[styles.mouth, styles.mouthSide]}>
            <View style={styles.teethSide}>
              {[...Array(3)].map((_, i) => (
                <View key={i} style={styles.tooth} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.instructionOverlay}>
          <Text style={styles.iconLarge}>↶</Text>
          <Text style={styles.instructionText}>Turn Right</Text>
        </View>
      </Animated.View>
    );
  },

  right_lateral: ({ animate }) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (animate) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
          ])
        ).start();
      }
    }, [animate, pulseAnim]);

    return (
      <Animated.View style={[styles.illustration, { transform: [{ scale: pulseAnim }] }]}>
        <View style={[styles.headOutline, styles.headRotatedLeft]}>
          <View style={[styles.mouth, styles.mouthSide]}>
            <View style={styles.teethSide}>
              {[...Array(3)].map((_, i) => (
                <View key={i} style={styles.tooth} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.instructionOverlay}>
          <Text style={styles.iconLarge}>↷</Text>
          <Text style={styles.instructionText}>Turn Left</Text>
        </View>
      </Animated.View>
    );
  },

  upper_occlusal: ({ animate }) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (animate) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
          ])
        ).start();
      }
    }, [animate, pulseAnim]);

    return (
      <Animated.View style={[styles.illustration, { transform: [{ scale: pulseAnim }] }]}>
        <View style={[styles.headOutline, styles.headTiltedBack]}>
          <View style={[styles.mouth, styles.mouthOcclusal]}>
            <View style={styles.teethArch}>
              {[...Array(4)].map((_, i) => (
                <View key={i} style={styles.tooth} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.instructionOverlay}>
          <Text style={styles.iconLarge}>⤴</Text>
          <Text style={styles.instructionText}>Tilt Back</Text>
        </View>
      </Animated.View>
    );
  },

  lower_occlusal: ({ animate }) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (animate) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
          ])
        ).start();
      }
    }, [animate, pulseAnim]);

    return (
      <Animated.View style={[styles.illustration, { transform: [{ scale: pulseAnim }] }]}>
        <View style={[styles.headOutline, styles.headTiltedForward]}>
          <View style={[styles.mouth, styles.mouthOcclusal]}>
            <View style={styles.teethArch}>
              {[...Array(4)].map((_, i) => (
                <View key={i} style={styles.tooth} />
              ))}
            </View>
          </View>
        </View>
        <View style={styles.instructionOverlay}>
          <Text style={styles.iconLarge}>⤵</Text>
          <Text style={styles.instructionText}>Tilt Forward</Text>
        </View>
      </Animated.View>
    );
  },

  close_smile: ({ animate }) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (animate) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
          ])
        ).start();
      }
    }, [animate, pulseAnim]);

    return (
      <Animated.View style={[styles.illustration, { transform: [{ scale: pulseAnim }] }]}>
        <View style={[styles.headOutline, styles.headZoomed]}>
          <View style={[styles.mouth, styles.mouthGentleSmile]}>
            <View style={styles.teethRow}>
              {[...Array(3)].map((_, i) => (
                <View key={i} style={styles.tooth} />
              ))}
            </View>
            <View style={styles.gums} />
          </View>
        </View>
        <View style={styles.instructionOverlay}>
          <MaterialCommunityIcons name="magnify" size={32} color={colors.primary} />
          <Text style={styles.instructionText}>Close-Up</Text>
        </View>
      </Animated.View>
    );
  },
};

interface JawModelGuideProps {
  currentPositionIndex: number;
  animate?: boolean;
  style?: any;
}

/**
 * JawModelGuide Component
 */
export default function JawModelGuide({ currentPositionIndex = 0, animate = false, style }: JawModelGuideProps) {
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const position = getCurrentPosition(currentPositionIndex);

  // Fade transition on position change
  useEffect(() => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0.6, duration: 200, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [currentPositionIndex, fadeAnim]);

  if (!position) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.placeholder}>
          <MaterialCommunityIcons name="tooth-outline" size={32} color={colors.primary} />
          <Text style={styles.placeholderText}>Ready to scan</Text>
        </View>
      </View>
    );
  }

  const IllustrationComponent = PositionIllustrations[position.id];

  return (
    <Animated.View style={[styles.container, style, { opacity: fadeAnim }]}>
      <View style={styles.modelContainer}>
        {IllustrationComponent ? (
          <IllustrationComponent animate={animate} />
        ) : (
          <View style={styles.placeholder}>
            <MaterialCommunityIcons name="tooth-outline" size={32} color={colors.primary} />
            <Text style={styles.placeholderText}>{position.label}</Text>
          </View>
        )}
      </View>

      {/* Position indicator */}
      <View style={styles.positionIndicator}>
        <Text style={styles.positionLabel}>{position.label}</Text>
        <Text style={styles.positionProgress}>
          {currentPositionIndex + 1} of 6
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 20,
  },
  modelContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  illustration: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headOutline: {
    width: 120,
    height: 150,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 30,
  },
  headFront: {},
  headRotatedRight: {
    transform: [{ perspective: 400 }, { rotateY: '-15deg' }],
  },
  headRotatedLeft: {
    transform: [{ perspective: 400 }, { rotateY: '15deg' }],
  },
  headTiltedBack: {
    transform: [{ perspective: 400 }, { rotateX: '-10deg' }],
  },
  headTiltedForward: {
    transform: [{ perspective: 400 }, { rotateX: '10deg' }],
  },
  headZoomed: {
    transform: [{ scale: 1.2 }],
  },
  mouth: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mouthSmile: {
    width: 70,
    height: 35,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    borderTopWidth: 0,
  },
  mouthSide: {
    width: 40,
    height: 35,
    borderRadius: 20,
  },
  mouthOcclusal: {
    width: 50,
    height: 40,
    borderRadius: 25,
  },
  mouthGentleSmile: {
    width: 60,
    height: 25,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderTopWidth: 0,
  },
  teethRow: {
    flexDirection: 'row',
    gap: 2,
    padding: 4,
  },
  teethSide: {
    flexDirection: 'row',
    gap: 3,
    padding: 5,
  },
  teethArch: {
    flexDirection: 'row',
    gap: 3,
    padding: 5,
  },
  tooth: {
    width: 8,
    height: 10,
    backgroundColor: 'white',
    borderRadius: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  gums: {
    height: 3,
    width: '80%',
    backgroundColor: 'rgba(255, 200, 200, 0.6)',
    marginVertical: 2,
    borderRadius: 2,
  },
  instructionOverlay: {
    marginTop: 20,
    alignItems: 'center',
    gap: 4,
  },
  iconLarge: {
    fontSize: 40,
    lineHeight: 44,
  },
  instructionText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  positionIndicator: {
    alignItems: 'center',
    gap: 4,
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
  },
  positionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  positionProgress: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  placeholder: {
    alignItems: 'center',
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
 * TODO: When 3D model is available, replace with expo-gl implementation
 *
 * Example with expo-gl + three.js:
 *
 * import { GLView } from 'expo-gl';
 * import { Renderer, TextureLoader } from 'expo-three';
 * import * as THREE from 'three';
 * import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
 *
 * function JawModel3D({ position, animate }) {
 *   const onContextCreate = async (gl) => {
 *     const renderer = new Renderer({ gl });
 *     renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
 *
 *     const scene = new THREE.Scene();
 *     const camera = new THREE.PerspectiveCamera(50, gl.drawingBufferWidth / gl.drawingBufferHeight, 0.1, 1000);
 *     camera.position.z = 5;
 *
 *     const loader = new GLTFLoader();
 *     const gltf = await loader.loadAsync(require('../../assets/models/jaw-guide.glb'));
 *     scene.add(gltf.scene);
 *
 *     // Play animation
 *     if (position?.animation?.animationClip && gltf.animations.length) {
 *       const mixer = new THREE.AnimationMixer(gltf.scene);
 *       const clip = THREE.AnimationClip.findByName(gltf.animations, position.animation.animationClip);
 *       if (clip) mixer.clipAction(clip).play();
 *     }
 *
 *     const render = () => {
 *       requestAnimationFrame(render);
 *       renderer.render(scene, camera);
 *       gl.endFrameEXP();
 *     };
 *     render();
 *   };
 *
 *   return <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />;
 * }
 */
