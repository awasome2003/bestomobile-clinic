/**
 * SplashScreen - Immersive initial loading screen for mobile
 * Medical-grade welcome with auto-advance to consent
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

interface SplashScreenProps {
  onComplete: () => void;
  clinicName?: string;
}

/**
 * SplashScreen Component
 * Shows briefly (2.5s) with brand + features, then auto-advances
 */
export default function SplashScreen({ onComplete, clinicName = 'BestoClinic' }: SplashScreenProps) {
  // Animated values
  const logoScale = React.useRef(new Animated.Value(0)).current;
  const logoRotate = React.useRef(new Animated.Value(0)).current;
  const titleOpacity = React.useRef(new Animated.Value(0)).current;
  const subtitleOpacity = React.useRef(new Animated.Value(0)).current;
  const featuresOpacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Logo animation
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(logoRotate, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Sequential text animations
    Animated.sequence([
      Animated.delay(300),
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(featuresOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-advance after 2.5 seconds
    const timer = setTimeout(() => {
      onComplete();
    }, 2500);

    return () => clearTimeout(timer);
  }, [onComplete]);

  const features = [
    { icon: 'line-scan' as const, label: 'AI-Powered' },
    { icon: 'lightning-bolt' as const, label: 'Instant' },
    { icon: 'shield-check' as const, label: 'Secure' },
  ];

  return (
    <LinearGradient
      colors={['#111827', '#000000', '#164e63']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      {/* Logo */}
      <Animated.View
        style={[
          styles.logoContainer,
          {
            transform: [
              { scale: logoScale },
              {
                rotate: logoRotate.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['-180deg', '0deg'],
                }),
              },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={['#22d3ee', '#0891b2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.logoGradient}
        >
          <MaterialCommunityIcons name="sparkles" size={48} color="#fff" />
        </LinearGradient>
      </Animated.View>

      {/* Title */}
      <Animated.Text style={[styles.title, { opacity: titleOpacity }]}>
        Dental AI Scanner
      </Animated.Text>

      {/* Subtitle */}
      <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
        Powered by {clinicName}
      </Animated.Text>

      {/* Features */}
      <Animated.View style={[styles.features, { opacity: featuresOpacity }]}>
        {features.map((feature, index) => (
          <View key={index} style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <MaterialCommunityIcons name={feature.icon} size={24} color="#22d3ee" />
            </View>
            <Text style={styles.featureLabel}>{feature.label}</Text>
          </View>
        ))}
      </Animated.View>

      {/* Loading indicator */}
      <Animated.View style={[styles.loadingContainer, { opacity: featuresOpacity }]}>
        <View style={styles.loadingDots}>
          {[0, 1, 2].map((i) => (
            <Animated.View key={i} style={styles.dot} />
          ))}
        </View>
        <Text style={styles.loadingText}>Initializing scanner...</Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    marginBottom: 32,
  },
  logoGradient: {
    width: 96,
    height: 96,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#22d3ee',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#d1d5db',
    marginBottom: 32,
    textAlign: 'center',
  },
  features: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 32,
  },
  featureItem: {
    alignItems: 'center',
    gap: 8,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    gap: 8,
  },
  loadingDots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22d3ee',
  },
  loadingText: {
    fontSize: 14,
    color: '#9ca3af',
  },
});
