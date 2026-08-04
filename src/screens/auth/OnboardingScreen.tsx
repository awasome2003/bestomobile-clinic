import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  FlatList,
  Animated,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { Text, Button } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { palette } from '../../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Onboarding'>;

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const VISUAL_HEIGHT = SCREEN_H * 0.52;

interface Slide {
  id: string;
  gradientStart: string;
  gradientEnd: string;
  primaryIcon: string;
  floatingIcons: { name: string; size: number; top: number; left: number; opacity: number }[];
  title: string;
  subtitle: string;
  description: string;
}

const SLIDES: Slide[] = [
  {
    id: 'discover',
    gradientStart: palette.primary500,
    gradientEnd: palette.primary700,
    primaryIcon: 'stethoscope',
    floatingIcons: [
      { name: 'magnify', size: 36, top: 28, left: 24, opacity: 0.15 },
      { name: 'map-marker', size: 28, top: 40, left: SCREEN_W - 80, opacity: 0.12 },
      { name: 'star-outline', size: 24, top: VISUAL_HEIGHT - 120, left: 36, opacity: 0.1 },
      { name: 'heart-pulse', size: 30, top: VISUAL_HEIGHT - 100, left: SCREEN_W - 90, opacity: 0.12 },
    ],
    title: 'Discover Top Doctors',
    subtitle: 'Near You',
    description:
      'Search verified doctors by specialty, ratings, and real-time availability — all within your area.',
  },
  {
    id: 'book',
    gradientStart: palette.secondary500,
    gradientEnd: palette.secondary700,
    primaryIcon: 'calendar-clock',
    floatingIcons: [
      { name: 'check-circle-outline', size: 32, top: 32, left: 28, opacity: 0.15 },
      { name: 'bell-outline', size: 26, top: 44, left: SCREEN_W - 76, opacity: 0.12 },
      { name: 'lightning-bolt', size: 28, top: VISUAL_HEIGHT - 110, left: 40, opacity: 0.1 },
      { name: 'clock-fast', size: 24, top: VISUAL_HEIGHT - 95, left: SCREEN_W - 84, opacity: 0.12 },
    ],
    title: 'Book Appointments',
    subtitle: 'Instantly',
    description:
      'See live availability, pick your preferred time slot, and confirm your appointment in seconds.',
  },
  {
    id: 'secure',
    gradientStart: palette.primary600,
    gradientEnd: palette.primary800,
    primaryIcon: 'shield-check',
    floatingIcons: [
      { name: 'file-document-outline', size: 30, top: 30, left: 30, opacity: 0.15 },
      { name: 'lock-outline', size: 26, top: 38, left: SCREEN_W - 78, opacity: 0.12 },
      { name: 'credit-card-outline', size: 28, top: VISUAL_HEIGHT - 115, left: 34, opacity: 0.1 },
      { name: 'cloud-check-outline', size: 26, top: VISUAL_HEIGHT - 100, left: SCREEN_W - 86, opacity: 0.12 },
    ],
    title: 'Your Health',
    subtitle: 'Secured & Accessible',
    description:
      'Medical records, prescriptions, and payments — encrypted end-to-end, accessible anytime from anywhere.',
  },
];

export function OnboardingScreen({ navigation }: Props) {
  const { colors, spacing: s } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  const onViewChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index ?? 0);
    }
  }).current;

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleNext = useCallback(() => {
    if (activeIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1 });
    } else {
      navigation.replace('Welcome');
    }
  }, [activeIndex, navigation]);

  const handleSkip = useCallback(() => {
    navigation.replace('Welcome');
  }, [navigation]);

  const renderSlide = ({ item, index }: { item: Slide; index: number }) => {
    const inputRange = [
      (index - 1) * SCREEN_W,
      index * SCREEN_W,
      (index + 1) * SCREEN_W,
    ];

    const iconScale = scrollX.interpolate({
      inputRange,
      outputRange: [0.6, 1, 0.6],
      extrapolate: 'clamp',
    });

    const iconOpacity = scrollX.interpolate({
      inputRange,
      outputRange: [0, 1, 0],
      extrapolate: 'clamp',
    });

    const textTranslateY = scrollX.interpolate({
      inputRange,
      outputRange: [40, 0, 40],
      extrapolate: 'clamp',
    });

    const textOpacity = scrollX.interpolate({
      inputRange,
      outputRange: [0, 1, 0],
      extrapolate: 'clamp',
    });

    return (
      <View style={[styles.slide, { width: SCREEN_W }]}>
        {/* Visual Hero Zone */}
        <LinearGradient
          colors={[item.gradientStart, item.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.visualZone}
        >
          {/* Floating decorative icons */}
          {item.floatingIcons.map((fi, i) => (
            <Animated.View
              key={i}
              style={[
                styles.floatingIcon,
                { top: fi.top, left: fi.left, opacity: iconOpacity.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, fi.opacity],
                }) },
              ]}
            >
              <MaterialCommunityIcons name={fi.name as any} size={fi.size} color="#fff" />
            </Animated.View>
          ))}

          {/* Central icon circle */}
          <Animated.View
            style={[
              styles.centralIconCircle,
              { transform: [{ scale: iconScale }], opacity: iconOpacity },
            ]}
          >
            <View style={styles.innerIconCircle}>
              <MaterialCommunityIcons name={item.primaryIcon as any} size={56} color="#fff" />
            </View>
          </Animated.View>

          {/* Decorative ring */}
          <Animated.View
            style={[
              styles.decorativeRing,
              { opacity: iconOpacity.interpolate({ inputRange: [0, 1], outputRange: [0, 0.1] }) },
            ]}
          />
        </LinearGradient>

        {/* Text Content */}
        <Animated.View
          style={[
            styles.textContent,
            { transform: [{ translateY: textTranslateY }], opacity: textOpacity },
          ]}
        >
          <Text variant="h1" align="center" style={styles.slideTitle}>
            {item.title}
          </Text>
          <Text
            variant="h2"
            align="center"
            color={colors.primary}
            style={styles.slideSubtitle}
          >
            {item.subtitle}
          </Text>
          <Text
            variant="body"
            color={colors.textSecondary}
            align="center"
            style={styles.slideDesc}
          >
            {item.description}
          </Text>
        </Animated.View>
      </View>
    );
  };

  const isLast = activeIndex === SLIDES.length - 1;

  // Progress bar width
  const progressWidth = scrollX.interpolate({
    inputRange: [0, (SLIDES.length - 1) * SCREEN_W],
    outputRange: ['33.33%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Skip */}
      {!isLast && (
        <TouchableOpacity
          onPress={handleSkip}
          style={styles.skipBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text variant="label" color={colors.textTertiary}>
            Skip
          </Text>
        </TouchableOpacity>
      )}

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        keyExtractor={(item) => item.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewChanged}
        viewabilityConfig={viewConfig}
      />

      {/* Bottom controls */}
      <View style={[styles.bottomControls, { paddingHorizontal: s.lg }]}>
        {/* Progress bar */}
        <View style={[styles.progressTrack, { backgroundColor: colors.borderLight }]}>
          <Animated.View
            style={[
              styles.progressFill,
              { backgroundColor: colors.primary, width: progressWidth },
            ]}
          />
        </View>

        {/* CTA */}
        <Button
          title={isLast ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          size="lg"
          fullWidth
          style={{ marginTop: s.lg }}
        />

        {/* Sign in link */}
        <TouchableOpacity
          onPress={() => navigation.navigate('UnifiedLogin')}
          style={styles.signInLink}
          activeOpacity={0.7}
        >
          <Text variant="body" color={colors.textTertiary}>
            Already have an account?{' '}
          </Text>
          <Text variant="label" color={colors.primary}>
            Sign In
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skipBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 16,
    right: 20,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  slide: {
    flex: 1,
  },

  /* ── Visual Zone ── */
  visualZone: {
    height: VISUAL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  floatingIcon: {
    position: 'absolute',
  },
  centralIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorativeRing: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: '#fff',
  },

  /* ── Text Content ── */
  textContent: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 32,
    alignItems: 'center',
  },
  slideTitle: {
    fontSize: 26,
    lineHeight: 32,
  },
  slideSubtitle: {
    marginTop: 4,
    fontSize: 20,
    lineHeight: 26,
  },
  slideDesc: {
    marginTop: 16,
    lineHeight: 22,
    maxWidth: 300,
  },

  /* ── Bottom Controls ── */
  bottomControls: {
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
    paddingTop: 8,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  signInLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 4,
  },
});
