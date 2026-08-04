import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, RefreshControl } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorPatientsStackParamList } from '../../../types/navigation';
import type { PatientProfile, Appointment, Prescription } from '../../../types/models';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { StickyPatientBanner } from '../../../components/doctor/StickyPatientBanner';
import {
  Text, Card, Avatar, StatusBadge, Spinner, ErrorState, IconContainer,
} from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { formatDate, formatTime } from '../../../utils/date';
import { getAppointmentStatusColor, formatStatus } from '../../../utils/status-colors';

type Props = NativeStackScreenProps<DoctorPatientsStackParamList, 'PatientRecord'>;

export function PatientRecordScreen({ navigation, route }: Props) {
  const { colors, radius: r } = useTheme();
  const { patientId } = route.params;

  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([]);
  const [recentPrescriptions, setRecentPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetchPatient = useCallback(async () => {
    try {
      setError('');
      const [patientRes, aptsRes, rxRes] = await Promise.all([
        doctorApi.getPatient(patientId),
        doctorApi.getPatientAppointments(patientId, { limit: 5, sort: '-scheduledAt' }),
        doctorApi.getPatientPrescriptions(patientId, { limit: 5, sort: '-createdAt' }),
      ]);
      setPatient(patientRes.data);
      setRecentAppointments(aptsRes.data);
      setRecentPrescriptions(rxRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load patient record');
    }
  }, [patientId]);

  useEffect(() => { setLoading(true); fetchPatient().finally(() => setLoading(false)); }, [fetchPatient]);
  const onRefresh = useCallback(async () => { setRefreshing(true); await fetchPatient(); setRefreshing(false); }, [fetchPatient]);

  if (loading) return <SafeScreen noPadding><CollapsibleHeader scrollY={scrollY} title="Patient Record" showBack /><Spinner fullScreen /></SafeScreen>;
  if (error || !patient) return <SafeScreen noPadding><CollapsibleHeader scrollY={scrollY} title="Patient Record" showBack /><ErrorState error={error || 'Patient not found'} onRetry={fetchPatient} /></SafeScreen>;

  const age = patient.dateOfBirth
    ? `${Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / 31557600000)}y`
    : undefined;

  const handleAppointmentPress = (apt: Appointment) => {
    const parent = navigation.getParent();
    if (parent) parent.navigate('ScheduleTab', { screen: 'AppointmentDetail', params: { appointmentId: apt._id } });
  };

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Patient Record" showBack />
      <StickyPatientBanner
        patient={{
          name: patient.name,
          age: age,
          gender: patient.gender,
          allergies: patient.medicalHistory?.allergies,
          avatar: patient.avatar,
        }}
        onViewRecord={() => {}}
      />
      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      >
        {/* Patient Info */}
        <Card style={{ marginBottom: 16 }}>
          <View style={styles.headerRow}>
            <Avatar name={patient.name} source={patient.avatar} size={56} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text variant="h3">{patient.name}</Text>
              <Text variant="caption" color={colors.textTertiary}>ID: {patient.patientId}</Text>
            </View>
          </View>
          <View style={[styles.metaRow, { marginTop: 12 }]}>
            <MetaItem label="Age" value={age || 'N/A'} />
            <MetaItem label="Gender" value={formatStatus(patient.gender || 'N/A')} />
            <MetaItem label="Blood" value={patient.bloodGroup || 'N/A'} />
            {patient.phone && <MetaItem label="Phone" value={patient.phone} />}
          </View>
        </Card>

        {/* Medical History */}
        <Text variant="h4" style={{ marginBottom: 8 }}>Medical History</Text>
        <Card style={{ marginBottom: 16 }}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="medical-bag" color={colors.error} bgColor={colors.errorLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Health Overview</Text>
          </View>

          {patient.medicalHistory?.allergies && patient.medicalHistory.allergies.length > 0 && (
            <View style={{ marginBottom: 12 }}>
              <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Allergies</Text>
              <View style={styles.tagsRow}>
                {patient.medicalHistory.allergies.map((a) => (
                  <View key={a} style={[styles.tag, { backgroundColor: colors.errorLight, borderRadius: r.full }]}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={14} color={colors.error} />
                    <Text variant="caption" color={colors.error} style={{ marginLeft: 4 }}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {patient.medicalHistory?.conditions && patient.medicalHistory.conditions.length > 0 && (
            <View style={{ marginBottom: 12 }}>
              <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Conditions</Text>
              <View style={styles.tagsRow}>
                {patient.medicalHistory.conditions.map((c) => (
                  <View key={c} style={[styles.tag, { backgroundColor: colors.infoLight, borderRadius: r.full }]}>
                    <MaterialCommunityIcons name="stethoscope" size={14} color={colors.info} />
                    <Text variant="caption" color={colors.info} style={{ marginLeft: 4 }}>{c}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {patient.medicalHistory?.medications && patient.medicalHistory.medications.length > 0 && (
            <View>
              <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Current Medications</Text>
              <View style={styles.tagsRow}>
                {patient.medicalHistory.medications.map((m) => (
                  <View key={m} style={[styles.tag, { backgroundColor: colors.warningLight, borderRadius: r.full }]}>
                    <MaterialCommunityIcons name="pill" size={14} color={colors.warning} />
                    <Text variant="caption" color={colors.warning} style={{ marginLeft: 4 }}>{m}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {!patient.medicalHistory?.allergies?.length && !patient.medicalHistory?.conditions?.length && !patient.medicalHistory?.medications?.length && (
            <Text variant="body" color={colors.textTertiary}>No medical history recorded</Text>
          )}
        </Card>

        {/* Recent Appointments */}
        <Text variant="h4" style={{ marginBottom: 8 }}>Recent Appointments</Text>
        {recentAppointments.length > 0 ? (
          recentAppointments.slice(0, 3).map((apt) => (
            <Card key={apt._id} variant="outlined" style={{ marginBottom: 8 }} onPress={() => handleAppointmentPress(apt)}>
              <View style={styles.aptRow}>
                <IconContainer icon="calendar-clock" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text variant="body" style={{ fontWeight: '600' }}>{formatDate(apt.scheduledAt)} - {formatTime(apt.scheduledAt)}</Text>
                  <Text variant="caption" color={colors.textTertiary}>{formatStatus(apt.type)}</Text>
                </View>
                <StatusBadge status={apt.status} colorKey={getAppointmentStatusColor(apt.status)} />
              </View>
            </Card>
          ))
        ) : (
          <Text variant="body" color={colors.textTertiary} style={{ marginBottom: 16 }}>No recent appointments</Text>
        )}

        {/* Quick Links */}
        <Text variant="h4" style={{ marginTop: 8, marginBottom: 8 }}>Patient Records</Text>
        <Card style={{ marginBottom: 8 }} onPress={() => navigation.navigate('PatientCompliance', { patientId })}>
          <View style={styles.aptRow}>
            <IconContainer icon="heart-pulse" color={colors.primary} bgColor={colors.primaryLight} size="md" />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '600' }}>Care Compliance</Text>
              <Text variant="caption" color={colors.textTertiary}>View medication adherence and reminders</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
          </View>
        </Card>
        <Card style={{ marginBottom: 8 }} onPress={() => navigation.navigate('ConsentList', { patientId })}>
          <View style={styles.aptRow}>
            <IconContainer icon="file-sign" color={colors.info} bgColor={colors.infoLight} size="md" />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '600' }}>Consents</Text>
              <Text variant="caption" color={colors.textTertiary}>View patient consent records</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
          </View>
        </Card>
        <Card style={{ marginBottom: 16 }} onPress={() => navigation.navigate('InvoiceList', { patientId })}>
          <View style={styles.aptRow}>
            <IconContainer icon="receipt" color={colors.success} bgColor={colors.successLight} size="md" />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '600' }}>Invoices</Text>
              <Text variant="caption" color={colors.textTertiary}>View billing and payment history</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
          </View>
        </Card>

        {/* Prescriptions */}
        <Text variant="h4" style={{ marginBottom: 8 }}>Prescriptions</Text>
        {recentPrescriptions.length > 0 ? (
          recentPrescriptions.slice(0, 3).map((rx) => (
            <Card key={rx._id} variant="outlined" style={{ marginBottom: 8 }}
              onPress={() => {
                const parent = navigation.getParent();
                if (parent) parent.navigate('ScheduleTab', { screen: 'PrescriptionDetail', params: { prescriptionId: rx._id } });
              }}
            >
              <View style={styles.aptRow}>
                <IconContainer icon="pill" color={colors.success} bgColor={colors.successLight} size="sm" />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text variant="body" style={{ fontWeight: '600' }}>{rx.diagnosis}</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {rx.medications.length} medication{rx.medications.length !== 1 ? 's' : ''} - {formatDate(rx.createdAt)}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
              </View>
            </Card>
          ))
        ) : (
          <Text variant="body" color={colors.textTertiary}>No prescriptions yet</Text>
        )}
      </Animated.ScrollView>
    </SafeScreen>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View>
      <Text variant="caption" color={colors.textTertiary}>{label}</Text>
      <Text variant="label">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  aptRow: { flexDirection: 'row', alignItems: 'center' },
});
