import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity, FlatList,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format, addDays } from 'date-fns';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Button, Card, Chip, IconContainer, Spinner } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { doctorApi } from '../../api/doctor.api';
import { TextInput } from 'react-native';

type Props = NativeStackScreenProps<DoctorScheduleStackParamList, 'CreateAppointment'>;

const APPOINTMENT_TYPES = [
  { key: 'consultation', label: 'Consultation', icon: 'stethoscope' },
  { key: 'follow_up', label: 'Follow-up', icon: 'calendar-refresh' },
  { key: 'procedure', label: 'Procedure', icon: 'medical-bag' },
  { key: 'teleconsult', label: 'Teleconsult', icon: 'video-outline' },
];

const TIME_SLOTS = (() => {
  const slots: string[] = [];
  for (let h = 8; h <= 20; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  return slots;
})();

export function DoctorAppointmentCreateScreen({ navigation }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const user = useAuthStore((st) => st.user);

  // Patient search
  const [patientSearch, setPatientSearch] = useState('');
  const [patients, setPatients] = useState<any[]>([]);
  const [searchingPatients, setSearchingPatients] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  // Form fields
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [appointmentType, setAppointmentType] = useState('consultation');
  const [reason, setReason] = useState('');
  const [duration, setDuration] = useState('30');

  // Submission
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Date navigation
  const dates = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));

  // Search patients
  useEffect(() => {
    if (patientSearch.length < 2) {
      setPatients([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingPatients(true);
      try {
        const res = await doctorApi.listPatients({ search: patientSearch, limit: 10 });
        setPatients(res.data);
      } catch {
        setPatients([]);
      } finally {
        setSearchingPatients(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [patientSearch]);

  const handleSelectPatient = (patient: any) => {
    setSelectedPatient(patient);
    setPatientSearch('');
    setPatients([]);
  };

  const validate = (): boolean => {
    if (!selectedPatient) { setError('Please select a patient'); return false; }
    if (!selectedTime) { setError('Please select a time slot'); return false; }
    return true;
  };

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setError('');
    setSubmitting(true);
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      // Use "fake UTC" convention — local display time encoded as UTC (matches backend)
      const scheduledAt = `${dateStr}T${selectedTime}:00.000Z`;

      await doctorApi.createAppointment({
        patient: selectedPatient._id,
        doctor: user?._id || '',
        scheduledAt,
        duration: parseInt(duration, 10) || 30,
        type: appointmentType,
        reason: reason.trim() || undefined,
        branch: user?.branch || undefined,
        source: 'doctor_mobile',
      });

      Alert.alert('Success', 'Appointment has been created.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      if (err.message?.includes('permission') || err.message?.includes('403')) {
        setError('You do not have permission to create appointments. Contact your clinic admin.');
      } else {
        setError(err.message || 'Failed to create appointment');
      }
    } finally {
      setSubmitting(false);
    }
  }, [selectedPatient, selectedDate, selectedTime, appointmentType, reason, duration, user, navigation]);

  return (
    <SafeScreen>
      <Header title="Create Appointment" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: s.md, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <Card style={{ marginBottom: s.md, padding: 12, borderRadius: 12, backgroundColor: colors.errorLight }}>
            <Text variant="bodySmall" color={colors.error}>{error}</Text>
          </Card>
        ) : null}

        {/* Patient Selection */}
        <Text variant="label" style={{ marginBottom: 8 }}>Patient</Text>
        {selectedPatient ? (
          <Card style={{ marginBottom: s.md, borderRadius: 16 }}>
            <View style={styles.selectedPatientRow}>
              <IconContainer icon="account" color={colors.primary} bgColor={colors.primaryLight} size="md" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text variant="label">{selectedPatient.name}</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  {selectedPatient.patientId || selectedPatient.email || selectedPatient.phone}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedPatient(null)}>
                <MaterialCommunityIcons name="close-circle" size={22} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>
          </Card>
        ) : (
          <View style={{ marginBottom: s.md }}>
            <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: r.md }]}>
              <MaterialCommunityIcons name="magnify" size={20} color={colors.textTertiary} />
              <TextInput
                value={patientSearch}
                onChangeText={setPatientSearch}
                placeholder="Search patients by name, ID, or phone..."
                placeholderTextColor={colors.textTertiary}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {searchingPatients && <Spinner size={18} />}
            </View>
            {patients.length > 0 && (
              <Card style={{ borderRadius: 12, marginTop: 4, maxHeight: 200 }}>
                <FlatList
                  data={patients}
                  keyExtractor={(item) => item._id}
                  nestedScrollEnabled
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[styles.patientItem, { borderBottomColor: colors.border }]}
                      onPress={() => handleSelectPatient(item)}
                    >
                      <Text variant="label">{item.name}</Text>
                      <Text variant="caption" color={colors.textTertiary}>
                        {item.patientId || item.phone || item.email}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              </Card>
            )}
          </View>
        )}

        {/* Date Selection */}
        <Text variant="label" style={{ marginBottom: 8 }}>Date</Text>
        <FlatList
          horizontal
          data={dates}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.toISOString()}
          style={{ marginBottom: s.md }}
          renderItem={({ item }) => {
            const isSelected = format(item, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
            const isToday = format(item, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
            return (
              <TouchableOpacity
                onPress={() => setSelectedDate(item)}
                style={[
                  styles.dateChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderRadius: r.md,
                  },
                ]}
              >
                <Text
                  variant="caption"
                  color={isSelected ? '#ffffff' : colors.textTertiary}
                  style={{ fontWeight: '600' }}
                >
                  {format(item, 'EEE')}
                </Text>
                <Text
                  variant="h4"
                  color={isSelected ? '#ffffff' : colors.text}
                >
                  {format(item, 'd')}
                </Text>
                <Text
                  variant="caption"
                  color={isSelected ? 'rgba(255,255,255,0.8)' : colors.textTertiary}
                  style={{ fontSize: 10 }}
                >
                  {format(item, 'MMM')}
                </Text>
                {isToday && !isSelected && (
                  <View style={[styles.todayDot, { backgroundColor: colors.primary }]} />
                )}
              </TouchableOpacity>
            );
          }}
        />

        {/* Time Selection */}
        <Text variant="label" style={{ marginBottom: 8 }}>Time</Text>
        <View style={[styles.timeGrid, { marginBottom: s.md }]}>
          {TIME_SLOTS.map((slot) => {
            const isSelected = slot === selectedTime;
            return (
              <TouchableOpacity
                key={slot}
                onPress={() => setSelectedTime(slot)}
                style={[
                  styles.timeChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderRadius: r.sm,
                  },
                ]}
              >
                <Text
                  variant="caption"
                  color={isSelected ? '#ffffff' : colors.text}
                  style={{ fontWeight: isSelected ? '700' : '500' }}
                >
                  {slot}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Appointment Type */}
        <Text variant="label" style={{ marginBottom: 8 }}>Type</Text>
        <View style={[styles.typeRow, { marginBottom: s.md }]}>
          {APPOINTMENT_TYPES.map((type) => (
            <Chip
              key={type.key}
              label={type.label}
              selected={appointmentType === type.key}
              onPress={() => setAppointmentType(type.key)}
              icon={type.icon}
            />
          ))}
        </View>

        {/* Duration */}
        <Text variant="label" style={{ marginBottom: 8 }}>Duration (minutes)</Text>
        <View style={[styles.typeRow, { marginBottom: s.md }]}>
          {['15', '30', '45', '60'].map((d) => (
            <Chip
              key={d}
              label={`${d} min`}
              selected={duration === d}
              onPress={() => setDuration(d)}
            />
          ))}
        </View>

        {/* Reason */}
        <Text variant="label" style={{ marginBottom: 8 }}>Reason (optional)</Text>
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: r.md, marginBottom: s.lg }]}>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="Brief reason for visit..."
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.text, minHeight: 60 }]}
            multiline
          />
        </View>

        {/* Submit */}
        <Button
          title="Create Appointment"
          onPress={handleSubmit}
          loading={submitting}
          fullWidth
          style={{ borderRadius: r.full }}
          leftIcon={
            <MaterialCommunityIcons name="calendar-plus" size={18} color={colors.textInverse} />
          }
        />
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  selectedPatientRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    padding: 0,
  },
  patientItem: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dateChip: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginRight: 8,
    borderWidth: 1,
    minWidth: 56,
  },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 3,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
