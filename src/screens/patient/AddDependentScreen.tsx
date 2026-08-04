import React, { useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, Animated,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePicker from 'react-native-date-picker';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Card, Button, Chip, SectionCard,
  TextInput as UITextInput,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';

const GENDERS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
] as const;

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function AddDependentScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [gender, setGender] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const canSubmit = firstName.trim() && lastName.trim() && dateOfBirth && gender && consentAccepted && !submitting;

  const handleSubmit = async () => {
    if (!firstName.trim() || !lastName.trim() || !dateOfBirth || !gender) {
      Alert.alert('Missing Fields', 'Please fill in all required fields (First name, Last name, Date of birth, Gender)');
      return;
    }
    if (!consentAccepted) {
      Alert.alert('Consent Required', 'You must accept the guardian consent agreement before adding a dependent.');
      return;
    }

    try {
      setSubmitting(true);
      await portalApi.createDependent({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth: dateOfBirth.toISOString(),
        gender,
        consentAccepted: true,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(bloodGroup ? { bloodGroup } : {}),
      });
      Alert.alert('Success', 'Dependent added successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add dependent');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeScreen noPadding>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Header */}
          <GradientHeader height={140}>
            <View style={styles.headerContent}>
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
              </TouchableOpacity>
              <Text variant="h2" color="#fff">Add Dependent</Text>
            </View>
          </GradientHeader>

          <View style={styles.content}>
            {/* Personal Info */}
            <AnimatedSection delay={0}>
              <SectionCard
                icon="account-child-outline"
                iconColor={colors.primary}
                iconBg={colors.primaryLight}
                title="Personal Information"
                style={{ marginBottom: 20 }}
              >
                <UITextInput
                  label="First Name *"
                  placeholder="First name"
                  value={firstName}
                  onChangeText={setFirstName}
                  leftIcon={<MaterialCommunityIcons name="account" size={18} color={colors.textTertiary} />}
                />
                <UITextInput
                  label="Last Name *"
                  placeholder="Last name"
                  value={lastName}
                  onChangeText={setLastName}
                  leftIcon={<MaterialCommunityIcons name="account" size={18} color={colors.textTertiary} />}
                />

                {/* Date of Birth */}
                <Text variant="label" style={{ marginBottom: 6, marginTop: 4 }}>Date of Birth *</Text>
                <TouchableOpacity
                  style={[styles.dateInput, { backgroundColor: colors.backgroundSecondary, borderRadius: r.lg }]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <MaterialCommunityIcons name="calendar" size={18} color={colors.textTertiary} />
                  <Text
                    variant="body"
                    color={dateOfBirth ? colors.textPrimary : colors.textTertiary}
                    style={{ marginLeft: 10, flex: 1 }}
                  >
                    {dateOfBirth
                      ? dateOfBirth.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                      : 'Select date'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
                <DatePicker
                  modal
                  open={showDatePicker}
                  date={dateOfBirth || new Date(2015, 0, 1)}
                  mode="date"
                  maximumDate={new Date()}
                  onConfirm={(d) => { setShowDatePicker(false); setDateOfBirth(d); }}
                  onCancel={() => setShowDatePicker(false)}
                />

                {/* Gender */}
                <Text variant="label" style={{ marginBottom: 6, marginTop: 16 }}>Gender *</Text>
                <View style={styles.chipRow}>
                  {GENDERS.map((g) => (
                    <Chip
                      key={g.value}
                      label={g.label}
                      selected={gender === g.value}
                      onPress={() => setGender(gender === g.value ? '' : g.value)}
                    />
                  ))}
                </View>

                {/* Blood Group */}
                <Text variant="label" style={{ marginBottom: 6, marginTop: 16 }}>Blood Group</Text>
                <View style={styles.chipRow}>
                  {BLOOD_GROUPS.map((bg) => (
                    <Chip
                      key={bg}
                      label={bg}
                      selected={bloodGroup === bg}
                      onPress={() => setBloodGroup(bloodGroup === bg ? '' : bg)}
                    />
                  ))}
                </View>
              </SectionCard>
            </AnimatedSection>

            {/* Contact */}
            <AnimatedSection delay={100}>
              <SectionCard
                icon="phone-outline"
                iconColor={colors.info}
                iconBg={colors.infoLight}
                title="Contact"
                style={{ marginBottom: 20 }}
              >
                <UITextInput
                  label="Phone"
                  placeholder="Phone number (optional)"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  leftIcon={<MaterialCommunityIcons name="phone-outline" size={18} color={colors.textTertiary} />}
                />
              </SectionCard>
            </AnimatedSection>

            {/* Consent */}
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
                  I confirm I am the legal guardian of this minor and accept responsibility for their medical care and data management.
                </Text>
              </TouchableOpacity>
            </AnimatedSection>

            {/* Submit */}
            <AnimatedSection delay={300}>
              <Button
                title={submitting ? 'Adding...' : 'Add Dependent'}
                onPress={handleSubmit}
                loading={submitting}
                disabled={!canSubmit}
                fullWidth
                style={{ borderRadius: r.full, marginTop: 8 }}
                leftIcon={!submitting ? <MaterialCommunityIcons name="account-plus" size={20} color="#fff" /> : undefined}
              />
            </AnimatedSection>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  consentCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    marginBottom: 16,
  },
});
