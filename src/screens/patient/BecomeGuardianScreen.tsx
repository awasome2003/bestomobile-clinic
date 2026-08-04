/**
 * BecomeGuardianScreen — upgrades a `patient` account to `guardian`.
 *
 * Needed because under-18s cannot register on their own (see the age gate in
 * RegisterScreen and authService._assertSelfRegistrationAge). A parent who
 * already signed up as a plain patient would otherwise have no way to add a
 * child: the Dependents menu is hidden behind `isGuardian`.
 */
import React, { useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, Animated, TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Button, SectionCard } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { useAuth } from '../../hooks/useAuth';

/** Mirrors GUARDIAN_CONSENT_TEXT in the API's patientPortal.service.js. */
const CONSENT_POINTS = [
  'You confirm you are the legal parent or guardian of the person you add.',
  'You accept responsibility for managing their appointments, prescriptions, health records and care reminders.',
  'Their medical data will be visible to you inside this app.',
  'When they turn 18 you can detach them, which gives them their own login and moves their history to your archive.',
];

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function BecomeGuardianScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<any>();
  const { becomeGuardian } = useAuth();

  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!consentAccepted) {
      Alert.alert('Consent Required', 'Please accept the guardian responsibility agreement to continue.');
      return;
    }
    try {
      setSubmitting(true);
      await becomeGuardian();
      Alert.alert(
        'You are now a guardian',
        'You can now add family members and manage their care.',
        // Replace so Back does not return to a screen this account has outgrown.
        [{ text: 'Add a Family Member', onPress: () => navigation.replace('Dependents') }],
      );
    } catch (err: any) {
      Alert.alert('Could not upgrade account', err?.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeScreen noPadding>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Add a Family Member</Text>
          </View>
        </GradientHeader>

        <View style={styles.content}>
          <AnimatedSection delay={0}>
            <SectionCard
              icon="account-child-outline"
              iconColor={colors.primary}
              iconBg={colors.primaryLight}
              title="Managing care for a child"
            >
              <Text variant="body" color={colors.textSecondary}>
                Anyone under 18 cannot have their own account. To book appointments and
                track care for a child, your account needs to become a guardian account.
              </Text>
              <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 10 }}>
                This does not change anything about your own records — you keep everything
                you have today and simply gain the ability to manage dependents.
              </Text>
            </SectionCard>
          </AnimatedSection>

          <AnimatedSection delay={100}>
            <SectionCard
              icon="shield-check-outline"
              iconColor={colors.secondary}
              iconBg={colors.secondaryLight}
              title="What you are agreeing to"
            >
              {CONSENT_POINTS.map((point) => (
                <View key={point} style={styles.bulletRow}>
                  <MaterialCommunityIcons
                    name="circle-small"
                    size={20}
                    color={colors.textTertiary}
                    style={{ marginTop: 1 }}
                  />
                  <Text variant="bodySmall" color={colors.textSecondary} style={{ flex: 1 }}>
                    {point}
                  </Text>
                </View>
              ))}
            </SectionCard>
          </AnimatedSection>

          <AnimatedSection delay={200}>
            <TouchableOpacity
              onPress={() => setConsentAccepted(!consentAccepted)}
              activeOpacity={0.7}
              style={[
                styles.consentCard,
                {
                  backgroundColor: consentAccepted ? colors.primaryLight : colors.backgroundSecondary,
                  borderRadius: r.xl,
                  borderWidth: consentAccepted ? 1 : 0,
                  borderColor: consentAccepted ? colors.primary : 'transparent',
                },
              ]}
            >
              <MaterialCommunityIcons
                name={consentAccepted ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={24}
                color={consentAccepted ? colors.primary : colors.textTertiary}
              />
              <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: 12, flex: 1 }}>
                I confirm I am the legal guardian and accept full responsibility for managing
                the medical care and health records of the dependents I add.
              </Text>
            </TouchableOpacity>
          </AnimatedSection>

          <AnimatedSection delay={300}>
            <Button
              title={submitting ? 'Upgrading...' : 'Continue'}
              onPress={handleSubmit}
              loading={submitting}
              disabled={!consentAccepted || submitting}
              fullWidth
              style={{ borderRadius: r.full, marginTop: 8 }}
              leftIcon={!submitting
                ? <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
                : undefined}
            />
          </AnimatedSection>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginBottom: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 2,
    marginTop: 6,
  },
  consentCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
  },
});
