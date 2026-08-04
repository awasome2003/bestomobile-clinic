import React, { useState } from 'react';
import {
  View, ScrollView, StyleSheet, TextInput, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorMoreStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Spinner } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { doctorApi } from '../../api/doctor.api';
import { useAuthStore } from '../../store/auth.store';
import { secureStorage } from '../../utils/storage';
import { STORAGE_KEYS } from '../../constants/storage-keys';

type Props = NativeStackScreenProps<DoctorMoreStackParamList, 'EditProfile'>;

export function EditProfileScreen({ navigation }: Props) {
  const { colors, radius: r } = useTheme();
  const user = useAuthStore((state) => state.user);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [specialization, setSpecialization] = useState(user?.specialization || '');
  const [consultationFee, setConsultationFee] = useState(
    user?.consultationFee != null ? String(user.consultationFee) : ''
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Name is required');
      return;
    }
    setSaving(true);
    try {
      const data: Record<string, any> = {
        name: name.trim(),
      };
      if (phone.trim()) data.phone = phone.trim();
      if (specialization.trim()) data.specialization = specialization.trim();
      const fee = parseFloat(consultationFee);
      if (!isNaN(fee) && fee >= 0) data.consultationFee = fee;

      const res = await doctorApi.updateProfile(data);
      const updatedUser = res.data;

      // Update local auth store with new user data
      const currentUser = useAuthStore.getState().user;
      if (currentUser) {
        const merged = { ...currentUser, ...updatedUser };
        useAuthStore.setState({ user: merged });
        await secureStorage.setToken(STORAGE_KEYS.USER, JSON.stringify(merged));
      }

      Alert.alert('Success', 'Profile updated successfully');
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.backgroundSecondary,
      borderColor: colors.border,
      borderRadius: r.lg,
      color: colors.textPrimary,
    },
  ];

  const saveButton = (
    <TouchableOpacity onPress={handleSave} disabled={saving} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <MaterialCommunityIcons name="check" size={24} color={saving ? colors.textTertiary : colors.primary} />
    </TouchableOpacity>
  );

  if (!user) return null;

  return (
    <SafeScreen>
      <Header title="Edit Profile" rightAction={saveButton} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        >
          {/* Personal Info */}
          <Card style={[styles.section, { borderRadius: r.xl }]}>
            <Text variant="h4" style={styles.sectionTitle}>Personal Information</Text>

            <Text variant="caption" color={colors.textTertiary} style={styles.label}>Full Name *</Text>
            <TextInput
              style={inputStyle}
              value={name}
              onChangeText={setName}
              placeholder="Full name"
              placeholderTextColor={colors.textTertiary}
            />

            <Text variant="caption" color={colors.textTertiary} style={styles.label}>Phone</Text>
            <TextInput
              style={inputStyle}
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone number"
              placeholderTextColor={colors.textTertiary}
              keyboardType="phone-pad"
            />

            <Text variant="caption" color={colors.textTertiary} style={styles.label}>Email</Text>
            <TextInput
              style={[...inputStyle, { opacity: 0.6 }]}
              value={user.email}
              editable={false}
              placeholderTextColor={colors.textTertiary}
            />
          </Card>

          {/* Professional Details */}
          <Card style={[styles.section, { borderRadius: r.xl }]}>
            <Text variant="h4" style={styles.sectionTitle}>Professional Details</Text>

            <Text variant="caption" color={colors.textTertiary} style={styles.label}>Specialization</Text>
            <TextInput
              style={inputStyle}
              value={specialization}
              onChangeText={setSpecialization}
              placeholder="e.g. General Dentistry, Orthodontics"
              placeholderTextColor={colors.textTertiary}
            />

            <Text variant="caption" color={colors.textTertiary} style={styles.label}>Consultation Fee</Text>
            <TextInput
              style={inputStyle}
              value={consultationFee}
              onChangeText={setConsultationFee}
              placeholder="e.g. 500"
              placeholderTextColor={colors.textTertiary}
              keyboardType="numeric"
            />

            <Text variant="caption" color={colors.textTertiary} style={styles.label}>License Number</Text>
            <TextInput
              style={[...inputStyle, { opacity: 0.6 }]}
              value={user.licenseNumber || 'Not specified'}
              editable={false}
              placeholderTextColor={colors.textTertiary}
            />
          </Card>

          {/* Save Button */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: colors.primary, borderRadius: r.xl }]}
            activeOpacity={0.8}
          >
            {saving ? (
              <Spinner size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="check" size={20} color="#ffffff" />
                <Text variant="label" color="#ffffff" style={{ marginLeft: 8 }}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginTop: 8,
    marginBottom: 32,
  },
});
