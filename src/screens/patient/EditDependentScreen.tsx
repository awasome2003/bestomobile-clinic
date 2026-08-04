import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, Animated } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Chip, Button, SectionCard, TextInput } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import DatePicker from 'react-native-date-picker';
import type { PatientProfileStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<PatientProfileStackParamList, 'EditDependent'>;
type Route = RouteProp<PatientProfileStackParamList, 'EditDependent'>;

const GENDERS = ['male', 'female', 'other'] as const;
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function EditDependentScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dependent = route.params?.dependent;

  // All hooks must be called unconditionally (Rules of Hooks)
  const nameParts = (dependent?.name || '').split(' ');
  const [firstName, setFirstName] = useState(nameParts[0] || '');
  const [lastName, setLastName] = useState(nameParts.slice(1).join(' ') || '');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(
    dependent?.dateOfBirth ? new Date(dependent.dateOfBirth) : null,
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [gender, setGender] = useState(dependent?.gender || '');
  const [phone, setPhone] = useState(dependent?.phone || '');
  const [bloodGroup, setBloodGroup] = useState(dependent?.bloodGroup || '');
  const [submitting, setSubmitting] = useState(false);

  // Detach state
  const [showDetach, setShowDetach] = useState(dependent?.showDetach || false);
  const [detachEmail, setDetachEmail] = useState('');
  const [detachPhone, setDetachPhone] = useState('');
  const [detachPassword, setDetachPassword] = useState('');

  if (!dependent?._id) {
    return (
      <SafeScreen noPadding>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Edit Dependent</Text>
          </View>
        </GradientHeader>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.error} />
          <Text variant="h4" style={{ marginTop: 12, textAlign: 'center' }}>Missing Dependent Data</Text>
          <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center' }}>
            Please navigate here from the Dependents screen.
          </Text>
          <Button title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: 20 }} />
        </View>
      </SafeScreen>
    );
  }

  const handleUpdate = async () => {
    const data: Record<string, any> = {};
    if (firstName.trim()) data.firstName = firstName.trim();
    if (lastName.trim()) data.lastName = lastName.trim();
    if (dateOfBirth) data.dateOfBirth = dateOfBirth.toISOString();
    if (gender) data.gender = gender;
    if (phone.trim()) data.phone = phone.trim();
    if (bloodGroup) data.bloodGroup = bloodGroup;

    if (Object.keys(data).length === 0) {
      Alert.alert('No Changes', 'Nothing to update');
      return;
    }

    try {
      setSubmitting(true);
      await portalApi.updateDependent(dependent._id, data);
      Alert.alert('Success', 'Dependent updated', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDetach = async () => {
    if (!detachEmail.trim() || !detachPhone.trim() || !detachPassword) {
      Alert.alert('Missing Fields', 'Email, phone, and password are required for detaching');
      return;
    }
    if (detachPassword.length < 8) {
      Alert.alert('Invalid Password', 'Password must be at least 8 characters');
      return;
    }

    Alert.alert(
      'Confirm Detach',
      `This will create an independent account for ${dependent.name}. They will have their own login and will no longer appear in your dependents list. Their medical history will be preserved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Detach',
          onPress: async () => {
            try {
              setSubmitting(true);
              await portalApi.detachDependent(dependent._id, {
                email: detachEmail.trim(),
                phone: detachPhone.trim(),
                password: detachPassword,
              });
              Alert.alert('Success', 'Dependent is now an independent patient with their own login', [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to detach');
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">{showDetach ? 'Detach Dependent' : 'Edit Dependent'}</Text>
        </View>
      </GradientHeader>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {!showDetach ? (
          <>
            {/* Personal Info */}
            <AnimatedSection delay={0}>
              <SectionCard
                icon="account-outline"
                iconColor={colors.primary}
                iconBg={colors.primaryLight}
                title="Personal Information"
                style={{ marginBottom: s.md }}
              >
                <TextInput
                  label="First Name"
                  placeholder="First name"
                  value={firstName}
                  onChangeText={setFirstName}
                  leftIcon={<MaterialCommunityIcons name="account" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Last Name"
                  placeholder="Last name"
                  value={lastName}
                  onChangeText={setLastName}
                  leftIcon={<MaterialCommunityIcons name="account-outline" size={18} color={colors.textTertiary} />}
                />

                <Text variant="label" style={{ marginBottom: 6, marginTop: 4 }}>Date of Birth</Text>
                <TouchableOpacity
                  style={[styles.dateInput, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, borderWidth: 1, borderColor: colors.border }]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialCommunityIcons name="calendar" size={18} color={colors.textTertiary} />
                    <Text
                      variant="body"
                      color={dateOfBirth ? colors.textPrimary : colors.textDisabled}
                      style={{ marginLeft: 10 }}
                    >
                      {dateOfBirth
                        ? dateOfBirth.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                        : 'Select date'}
                    </Text>
                  </View>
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

                <Text variant="label" style={{ marginBottom: 6, marginTop: 16 }}>Gender</Text>
                <View style={styles.chipRow}>
                  {GENDERS.map((g) => (
                    <Chip
                      key={g}
                      label={g.charAt(0).toUpperCase() + g.slice(1)}
                      selected={gender === g}
                      onPress={() => setGender(g)}
                    />
                  ))}
                </View>

                <TextInput
                  label="Phone"
                  placeholder="Phone number"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  leftIcon={<MaterialCommunityIcons name="phone-outline" size={18} color={colors.textTertiary} />}
                />

                <Text variant="label" style={{ marginBottom: 6, marginTop: 4 }}>Blood Group</Text>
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

            <AnimatedSection delay={100}>
              <Button
                title={submitting ? 'Saving...' : 'Save Changes'}
                onPress={handleUpdate}
                loading={submitting}
                disabled={submitting}
                fullWidth
                style={{ borderRadius: r.full }}
                leftIcon={!submitting ? <MaterialCommunityIcons name="check" size={20} color="#fff" /> : undefined}
              />
            </AnimatedSection>

            {/* Detach button — only if dependent is 18+ */}
            {dependent.canDetach && (
              <AnimatedSection delay={200}>
                <TouchableOpacity
                  onPress={() => setShowDetach(true)}
                  style={[styles.detachToggleBtn, { backgroundColor: colors.warningLight, borderRadius: r.full }]}
                >
                  <MaterialCommunityIcons name="account-arrow-right" size={18} color={colors.warning} />
                  <Text variant="label" color={colors.warning} style={{ marginLeft: 8 }}>Detach as Independent Patient</Text>
                </TouchableOpacity>
              </AnimatedSection>
            )}
          </>
        ) : (
          <>
            {/* Detach Form */}
            <AnimatedSection delay={0}>
              <SectionCard
                icon="account-arrow-right"
                iconColor={colors.warning}
                iconBg={colors.warningLight}
                title="Detach Account"
                style={{ marginBottom: s.md }}
              >
                <View style={[styles.warningBox, { backgroundColor: colors.warningLight, borderRadius: r.lg }]}>
                  <MaterialCommunityIcons name="alert-outline" size={18} color={colors.warning} />
                  <Text variant="bodySmall" color={colors.warning} style={{ marginLeft: 8, flex: 1 }}>
                    This will create an independent patient account. {dependent.name} will have their own login credentials and will no longer appear in your dependents list.
                  </Text>
                </View>

                <TextInput
                  label="Email *"
                  placeholder="Their new login email"
                  value={detachEmail}
                  onChangeText={setDetachEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<MaterialCommunityIcons name="email-outline" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Phone *"
                  placeholder="Their phone number"
                  value={detachPhone}
                  onChangeText={setDetachPhone}
                  keyboardType="phone-pad"
                  leftIcon={<MaterialCommunityIcons name="phone-outline" size={18} color={colors.textTertiary} />}
                />
                <TextInput
                  label="Password *"
                  placeholder="Min 8 characters"
                  value={detachPassword}
                  onChangeText={setDetachPassword}
                  secureTextEntry
                  leftIcon={<MaterialCommunityIcons name="lock-outline" size={18} color={colors.textTertiary} />}
                />
              </SectionCard>
            </AnimatedSection>

            <AnimatedSection delay={100}>
              <Button
                title={submitting ? 'Processing...' : 'Detach & Create Account'}
                onPress={handleDetach}
                loading={submitting}
                disabled={submitting}
                fullWidth
                style={{ borderRadius: r.full, backgroundColor: colors.warning }}
                leftIcon={!submitting ? <MaterialCommunityIcons name="account-arrow-right" size={20} color="#fff" /> : undefined}
              />

              <TouchableOpacity
                onPress={() => setShowDetach(false)}
                style={[styles.cancelBtn, { borderRadius: r.full }]}
              >
                <Text variant="label" color={colors.textSecondary}>Back to Edit</Text>
              </TouchableOpacity>
            </AnimatedSection>
          </>
        )}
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
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  detachToggleBtn: {
    marginTop: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    marginTop: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  warningBox: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'flex-start',
    marginBottom: 8,
  },
});
