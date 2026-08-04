import React, { useState, useCallback, useEffect } from 'react';
import {
  View, ScrollView, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, Animated, TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Chip, Button, ErrorState,
  SectionCard, TextInput, Avatar,
} from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore, selectActivePatient } from '../../store/patient.store';
import { useAuthStore } from '../../store/auth.store';
import type { PatientProfile } from '../../types/models';

const GENDER_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer_not_to_say' },
] as const;

const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function EditProfileScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const navigation = useNavigation();
  const activePatientId = usePatientStore((st) => st.activePatientId);
  const activePatient = usePatientStore(selectActivePatient);
  const userRole = useAuthStore((st) => st.user?.role);
  const isGuardian = userRole === 'guardian';

  const [loading, setLoading] = useState(!activePatient);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [ecName, setEcName] = useState('');
  const [ecPhone, setEcPhone] = useState('');
  const [ecRelationship, setEcRelationship] = useState('');

  const populateForm = useCallback((p: PatientProfile) => {
    setName(p.name || '');
    setPhone(p.phone || '');
    setDateOfBirth(p.dateOfBirth || '');
    setGender(p.gender || '');
    setBloodGroup(p.bloodGroup || '');
    setStreet(p.address?.street || '');
    setCity(p.address?.city || '');
    setState(p.address?.state || '');
    setZipCode(p.address?.zipCode || '');
    setEcName(p.emergencyContact?.name || '');
    setEcPhone(p.emergencyContact?.phone || '');
    setEcRelationship(p.emergencyContact?.relationship || '');
  }, []);

  const fetchProfile = useCallback(async () => {
    if (!activePatientId) return;
    setLoading(true);
    try {
      const res = await portalApi.getProfile(activePatientId);
      populateForm(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [activePatientId, populateForm]);

  useEffect(() => {
    if (activePatient) {
      populateForm(activePatient);
      setLoading(false);
    } else {
      fetchProfile();
    }
  }, [activePatient, fetchProfile, populateForm]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Name is required';
    if (phone.trim() && !/^\+?[\d\s-]{7,15}$/.test(phone.trim())) errs.phone = 'Invalid phone number';
    if (dateOfBirth.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim())) errs.dateOfBirth = 'Use YYYY-MM-DD format';
    if (zipCode.trim() && !/^\d{5,6}$/.test(zipCode.trim())) errs.zipCode = 'Invalid ZIP code';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!activePatientId) {
      Alert.alert('Error', 'No patient profile selected');
      return;
    }
    if (!validate()) return;
    setSaving(true);
    try {
      await portalApi.updateProfile(activePatientId, {
        name: name.trim(),
        phone: phone.trim() || undefined,
        dateOfBirth: dateOfBirth.trim() || undefined,
        gender: (gender as PatientProfile['gender']) || undefined,
        bloodGroup: bloodGroup.trim() || undefined,
        address: {
          street: street.trim(),
          city: city.trim(),
          state: state.trim(),
          zipCode: zipCode.trim(),
        },
        emergencyContact: {
          name: ecName.trim(),
          phone: ecPhone.trim(),
          relationship: ecRelationship.trim(),
        },
      });
      Alert.alert('Success', 'Profile updated successfully');
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <SafeScreen noPadding><DetailSkeleton showHeader sections={3} /></SafeScreen>;
  }

  if (error) {
    return (
      <SafeScreen noPadding>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Edit Profile</Text>
          </View>
        </GradientHeader>
        <ErrorState error={error} onRetry={fetchProfile} />
      </SafeScreen>
    );
  }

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
              <Text variant="h2" color="#fff">Edit Profile</Text>
            </View>
          </GradientHeader>

          {/* Avatar Section */}
          <AnimatedSection delay={0}>
            <View style={styles.avatarSection}>
              <Avatar name={name || 'User'} size="xl" />
            </View>
          </AnimatedSection>

          <View style={styles.content}>
            {/* Guardian Notice */}
            {isGuardian && (
              <AnimatedSection delay={50}>
                <View style={[styles.noticeBox, { backgroundColor: colors.warningLight, borderRadius: r.xl }]}>
                  <MaterialCommunityIcons name="information-outline" size={18} color={colors.warning} />
                  <Text variant="bodySmall" color={colors.warning} style={{ marginLeft: 10, flex: 1 }}>
                    As a guardian, you can update contact and emergency information only.
                  </Text>
                </View>
              </AnimatedSection>
            )}

            {/* Personal Info */}
            <AnimatedSection delay={100}>
              <SectionCard
                icon="account-outline"
                iconColor={colors.primary}
                iconBg={colors.primaryLight}
                title="Personal Information"
                style={{ marginBottom: 20 }}
              >
                <TextInput
                  label="Full Name *"
                  placeholder="Full name"
                  value={name}
                  onChangeText={setName}
                  editable={!isGuardian}
                  error={fieldErrors.name}
                  leftIcon={<MaterialCommunityIcons name="account" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Phone"
                  placeholder="Phone number"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  error={fieldErrors.phone}
                  leftIcon={<MaterialCommunityIcons name="phone-outline" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Date of Birth"
                  placeholder="YYYY-MM-DD"
                  value={dateOfBirth}
                  onChangeText={setDateOfBirth}
                  editable={!isGuardian}
                  error={fieldErrors.dateOfBirth}
                  leftIcon={<MaterialCommunityIcons name="calendar" size={18} color={colors.textTertiary} />}
                />

                <Text variant="label" style={{ marginBottom: 6, marginTop: 4 }}>Gender</Text>
                <View style={styles.chipRow}>
                  {GENDER_OPTIONS.map((opt) => (
                    <Chip
                      key={opt.value}
                      label={opt.label}
                      selected={gender === opt.value}
                      disabled={isGuardian}
                      onPress={() => setGender(gender === opt.value ? '' : opt.value)}
                    />
                  ))}
                </View>

                <Text variant="label" style={{ marginBottom: 6, marginTop: 16 }}>Blood Group</Text>
                <View style={styles.chipRow}>
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <Chip
                      key={bg}
                      label={bg}
                      selected={bloodGroup === bg}
                      disabled={isGuardian}
                      onPress={() => setBloodGroup(bloodGroup === bg ? '' : bg)}
                    />
                  ))}
                </View>
              </SectionCard>
            </AnimatedSection>

            {/* Address */}
            <AnimatedSection delay={200}>
              <SectionCard
                icon="map-marker-outline"
                iconColor={colors.info}
                iconBg={colors.infoLight}
                title="Address"
                style={{ marginBottom: 20 }}
              >
                <TextInput
                  label="Street"
                  placeholder="Street address"
                  value={street}
                  onChangeText={setStreet}
                  leftIcon={<MaterialCommunityIcons name="home-outline" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="City"
                  placeholder="City"
                  value={city}
                  onChangeText={setCity}
                  leftIcon={<MaterialCommunityIcons name="city-variant-outline" size={18} color={colors.textTertiary} />}
                />
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <TextInput
                      label="State"
                      placeholder="State"
                      value={state}
                      onChangeText={setState}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <TextInput
                      label="ZIP Code"
                      placeholder="ZIP"
                      value={zipCode}
                      onChangeText={setZipCode}
                      keyboardType="number-pad"
                      error={fieldErrors.zipCode}
                    />
                  </View>
                </View>
              </SectionCard>
            </AnimatedSection>

            {/* Emergency Contact */}
            <AnimatedSection delay={300}>
              <SectionCard
                icon="phone-alert-outline"
                iconColor={colors.error}
                iconBg={colors.errorLight}
                title="Emergency Contact"
                style={{ marginBottom: 20 }}
              >
                <TextInput
                  label="Name"
                  placeholder="Contact name"
                  value={ecName}
                  onChangeText={setEcName}
                  leftIcon={<MaterialCommunityIcons name="account-outline" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Phone"
                  placeholder="Contact phone"
                  value={ecPhone}
                  onChangeText={setEcPhone}
                  keyboardType="phone-pad"
                  leftIcon={<MaterialCommunityIcons name="phone-outline" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Relationship"
                  placeholder="e.g. Spouse, Parent, Sibling"
                  value={ecRelationship}
                  onChangeText={setEcRelationship}
                  leftIcon={<MaterialCommunityIcons name="account-heart-outline" size={18} color={colors.textTertiary} />}
                />
              </SectionCard>
            </AnimatedSection>

            {/* Save Button */}
            <AnimatedSection delay={400}>
              <Button
                title={saving ? 'Saving...' : 'Save Changes'}
                onPress={handleSave}
                loading={saving}
                disabled={saving}
                fullWidth
                style={{ borderRadius: r.full, marginTop: 4 }}
                leftIcon={!saving ? <MaterialCommunityIcons name="check" size={20} color="#fff" /> : undefined}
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
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  content: {
    paddingHorizontal: 20,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 16,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
  },
});
