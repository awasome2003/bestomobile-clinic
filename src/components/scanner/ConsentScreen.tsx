/**
 * ConsentScreen - Medical consent for mobile
 * Clean, professional consent flow with checkbox + CTA
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

interface ConsentScreenProps {
  onConsent: () => void;
  onDecline: () => void;
  clinicName?: string;
}

/**
 * ConsentScreen Component
 * Medical-grade consent with key points and "I Consent" CTA
 */
export default function ConsentScreen({
  onConsent,
  onDecline,
  clinicName = 'BestoClinic',
}: ConsentScreenProps) {
  const [agreed, setAgreed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConsent = () => {
    if (!agreed) return;

    setIsProcessing(true);
    // Brief delay for UX feedback
    setTimeout(() => {
      onConsent();
    }, 300);
  };

  const consentPoints = [
    {
      icon: 'camera' as const,
      title: 'Photo Capture',
      description: 'We will take 3 photos of your teeth (left, front, right) for analysis.',
    },
    {
      icon: 'brain' as const,
      title: 'AI Analysis',
      description: 'Images are analyzed by our AI to detect potential dental issues.',
    },
    {
      icon: 'lock' as const,
      title: 'Privacy & Data',
      description: 'Your images are encrypted and stored securely. We never share your data.',
    },
  ];

  return (
    <LinearGradient
      colors={['#111827', '#000000', '#1f2937']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <MaterialCommunityIcons name="shield-check" size={24} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Informed Consent</Text>
              <Text style={styles.headerSubtitle}>Before we begin your dental scan</Text>
            </View>
          </View>

          {/* Introduction */}
          <Text style={styles.introduction}>
            {clinicName}'s Dental AI Scanner uses advanced computer vision to analyze your dental
            health. Please review the following information before proceeding.
          </Text>

          {/* Consent points */}
          <View style={styles.pointsContainer}>
            {consentPoints.map((point, index) => (
              <View key={index} style={styles.pointItem}>
                <View style={styles.pointIcon}>
                  <MaterialCommunityIcons name={point.icon} size={20} color="#22d3ee" />
                </View>
                <View style={styles.pointContent}>
                  <Text style={styles.pointTitle}>{point.title}</Text>
                  <Text style={styles.pointDescription}>{point.description}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Important notice */}
          <View style={styles.notice}>
            <MaterialCommunityIcons name="alert-circle" size={20} color="#fbbf24" style={styles.noticeIcon} />
            <Text style={styles.noticeText}>
              <Text style={styles.noticeStrong}>Important:</Text> This scan is not a substitute for
              professional dental examination. Results are for informational purposes only.
            </Text>
          </View>

          {/* Checkbox agreement */}
          <TouchableOpacity
            onPress={() => setAgreed(!agreed)}
            style={styles.checkboxContainer}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
              {agreed && <MaterialCommunityIcons name="check" size={16} color="#fff" />}
            </View>
            <Text style={styles.checkboxText}>
              I understand and consent to the capture and analysis of my dental images. I have read
              and agree to the terms outlined above.
            </Text>
          </TouchableOpacity>

          {/* Action buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onDecline}
              disabled={isProcessing}
              style={[styles.button, styles.buttonSecondary]}
              activeOpacity={0.7}
            >
              <Text style={styles.buttonSecondaryText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConsent}
              disabled={!agreed || isProcessing}
              style={[
                styles.button,
                styles.buttonPrimary,
                (!agreed || isProcessing) && styles.buttonDisabled,
              ]}
              activeOpacity={0.7}
            >
              {isProcessing ? (
                <View style={styles.buttonContent}>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={styles.buttonPrimaryText}>Starting...</Text>
                </View>
              ) : (
                <View style={styles.buttonContent}>
                  <MaterialCommunityIcons name="check" size={20} color="#fff" />
                  <Text style={styles.buttonPrimaryText}>I Consent - Begin Scan</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    padding: 16,
    borderRadius: 16,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#a5f3fc',
  },
  introduction: {
    fontSize: 15,
    color: '#d1d5db',
    lineHeight: 22,
    marginBottom: 24,
  },
  pointsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  pointItem: {
    flexDirection: 'row',
    gap: 16,
    padding: 16,
    backgroundColor: 'rgba(31, 41, 55, 0.5)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(55, 65, 81, 0.5)',
  },
  pointIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointContent: {
    flex: 1,
  },
  pointTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  pointDescription: {
    fontSize: 14,
    color: '#9ca3af',
    lineHeight: 20,
  },
  notice: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    borderRadius: 16,
    marginBottom: 24,
  },
  noticeIcon: {
    flexShrink: 0,
    marginTop: 2,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    color: '#fef3c7',
    lineHeight: 20,
  },
  noticeStrong: {
    fontWeight: '600',
  },
  checkboxContainer: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: 'rgba(31, 41, 55, 0.3)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(55, 65, 81, 1)',
    marginBottom: 24,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#4b5563',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#22d3ee',
    borderColor: '#22d3ee',
  },
  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: '#d1d5db',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSecondary: {
    backgroundColor: '#374151',
  },
  buttonSecondaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#d1d5db',
  },
  buttonPrimary: {
    backgroundColor: '#0891b2',
  },
  buttonPrimaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  buttonDisabled: {
    backgroundColor: '#374151',
    opacity: 0.5,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
