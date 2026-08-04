import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Modal, TextInput, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import type { Appointment, AppointmentStatus } from '../../types/models';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Button, Avatar, StatusBadge, Spinner, ErrorState, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { doctorApi } from '../../api/doctor.api';
import { formatDate, formatTime, formatDateTime } from '../../utils/date';
import { getAppointmentStatusColor, formatStatus } from '../../utils/status-colors';

type Props = NativeStackScreenProps<DoctorScheduleStackParamList, 'AppointmentDetail'>;

const STATUS_ACCENT: Record<string, string> = {
  confirmed: 'primary', completed: 'success', cancelled: 'error',
  pending: 'warning', requested: 'warning', checked_in: 'info',
  in_progress: 'info', no_show: 'error',
};

export function AppointmentDetailScreen({ navigation, route }: Props) {
  const { colors, radius: r } = useTheme();
  const { appointmentId } = route.params;

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const fetchAppointment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorApi.getAppointment(appointmentId);
      setAppointment(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load appointment');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => { fetchAppointment(); }, [fetchAppointment]);

  const handleStatusUpdate = async (newStatus: AppointmentStatus, reason?: string) => {
    if (!appointment) return;
    setActionLoading(true);
    try {
      await doctorApi.updateAppointment(appointment._id, {
        status: newStatus,
        ...(reason ? { cancelReason: reason } : {}),
      });
      await fetchAppointment();
      const labels: Record<string, string> = {
        confirmed: 'Appointment confirmed',
        checked_in: 'Patient checked in',
        no_show: 'Marked as no-show',
        cancelled: 'Appointment cancelled',
      };
      Alert.alert('Success', labels[newStatus] || 'Status updated');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = () => {
    if (!cancelReason.trim()) {
      Alert.alert('Required', 'Please provide a reason for cancellation');
      return;
    }
    setCancelModalVisible(false);
    handleStatusUpdate('cancelled' as AppointmentStatus, cancelReason.trim());
    setCancelReason('');
  };

  if (loading) return <SafeScreen><Header title="Appointment" /><Spinner fullScreen /></SafeScreen>;
  if (error || !appointment) {
    return <SafeScreen><Header title="Appointment" /><ErrorState error={error || 'Appointment not found'} onRetry={fetchAppointment} /></SafeScreen>;
  }

  const canConsult = ['checked_in', 'in_progress'].includes(appointment.status);
  const isTerminal = ['completed', 'cancelled', 'no_show'].includes(appointment.status);
  const isTeleconsult = appointment.type === 'teleconsult' && ['confirmed', 'checked_in', 'in_progress'].includes(appointment.status);
  const accentKey = STATUS_ACCENT[appointment.status] || 'primary';
  const accentColor = (colors as any)[accentKey] || colors.primary;
  const accentBg = (colors as any)[accentKey + 'Light'] || colors.primaryLight;

  return (
    <SafeScreen>
      <Header title="Appointment" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Status Hero */}
        <Card style={{ ...styles.sectionCard, borderTopWidth: 4, borderTopColor: accentColor }}>
          <View style={styles.heroRow}>
            <IconContainer
              icon={appointment.status === 'completed' ? 'check-circle-outline' : appointment.status === 'cancelled' ? 'close-circle-outline' : appointment.status === 'no_show' ? 'account-off-outline' : 'calendar-check'}
              color={accentColor} bgColor={accentBg} size="lg"
            />
            <View style={{ marginLeft: 16, flex: 1 }}>
              <StatusBadge status={appointment.status} colorKey={getAppointmentStatusColor(appointment.status)} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>
                {formatStatus(appointment.type)} appointment
              </Text>
            </View>
          </View>
        </Card>

        {/* Patient Info */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="account-outline" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Patient</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar name={appointment.patient.name} size="lg" />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text variant="label">{appointment.patient.name}</Text>
              {appointment.patient.patientId && (
                <Text variant="caption" color={colors.textTertiary}>ID: {appointment.patient.patientId}</Text>
              )}
            </View>
          </View>
        </Card>

        {/* Schedule */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="clock-outline" color={colors.info} bgColor={colors.infoLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Schedule</Text>
          </View>
          <InfoStrip label="Date" value={formatDate(appointment.scheduledAt)} colors={colors} r={r} />
          <InfoStrip label="Time" value={formatTime(appointment.scheduledAt)} colors={colors} r={r} top />
          <InfoStrip label="Duration" value={`${appointment.duration} min`} colors={colors} r={r} top />
          {appointment.branch && <InfoStrip label="Branch" value={appointment.branch.name} colors={colors} r={r} top />}
        </Card>

        {/* Reason & Notes */}
        {(appointment.reason || appointment.notes) && (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="text-box-outline" color={colors.warning} bgColor={colors.warningLight} size="sm" />
              <Text variant="h4" style={{ marginLeft: 12 }}>Details</Text>
            </View>
            {appointment.reason && (
              <View style={{ marginBottom: appointment.notes ? 12 : 0 }}>
                <Text variant="caption" color={colors.textTertiary}>Reason</Text>
                <Text variant="body" style={{ marginTop: 2 }}>{appointment.reason}</Text>
              </View>
            )}
            {appointment.notes && (
              <View>
                <Text variant="caption" color={colors.textTertiary}>Notes</Text>
                <Text variant="body" style={{ marginTop: 2 }}>{appointment.notes}</Text>
              </View>
            )}
          </Card>
        )}

        {/* Cancellation */}
        {appointment.cancelReason && (
          <Card style={{ ...styles.sectionCard, borderLeftWidth: 4, borderLeftColor: colors.error }}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="cancel" color={colors.error} bgColor={colors.errorLight} size="sm" />
              <Text variant="h4" style={{ marginLeft: 12 }}>Cancelled</Text>
            </View>
            <Text variant="body">{appointment.cancelReason}</Text>
            {appointment.cancelledAt && (
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>
                {formatDateTime(appointment.cancelledAt)}
              </Text>
            )}
          </Card>
        )}

        {/* Status Actions */}
        {!isTerminal && (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="gesture-tap" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
              <Text variant="h4" style={{ marginLeft: 12 }}>Actions</Text>
            </View>

            {appointment.status === 'requested' && (
              <Button
                title="Confirm Appointment"
                onPress={() => handleStatusUpdate('confirmed' as AppointmentStatus)}
                loading={actionLoading}
                fullWidth
                style={{ borderRadius: r.full, marginBottom: 10 }}
                leftIcon={<MaterialCommunityIcons name="check-circle-outline" size={18} color={colors.textInverse} />}
              />
            )}

            {appointment.status === 'confirmed' && (
              <Button
                title="Check In Patient"
                onPress={() => handleStatusUpdate('checked_in' as AppointmentStatus)}
                loading={actionLoading}
                fullWidth
                style={{ borderRadius: r.full, marginBottom: 10 }}
                leftIcon={<MaterialCommunityIcons name="account-check-outline" size={18} color={colors.textInverse} />}
              />
            )}

            {isTeleconsult && (
              <Button
                title="Join Video Call"
                onPress={() => (navigation as any).navigate('Modal', { screen: 'VideoCall', params: { appointmentId: appointment._id } })}
                fullWidth
                style={{ borderRadius: r.full, marginBottom: 10 }}
                leftIcon={<MaterialCommunityIcons name="video-outline" size={18} color={colors.textInverse} />}
              />
            )}

            {canConsult && (
              <Button
                title="Start Consultation"
                onPress={() => navigation.navigate('Consultation', { appointmentId: appointment._id, patientId: appointment.patient._id })}
                fullWidth
                style={{ borderRadius: r.full, marginBottom: 10 }}
                leftIcon={<MaterialCommunityIcons name="stethoscope" size={18} color={colors.textInverse} />}
              />
            )}

            {['confirmed', 'checked_in'].includes(appointment.status) && (
              <Button
                title="Mark No-Show"
                variant="secondary"
                onPress={() => {
                  Alert.alert('No-Show', 'Mark this patient as no-show?', [
                    { text: 'Go Back', style: 'cancel' },
                    { text: 'Confirm', onPress: () => handleStatusUpdate('no_show' as AppointmentStatus) },
                  ]);
                }}
                loading={actionLoading}
                fullWidth
                style={{ borderRadius: r.full, marginBottom: 10 }}
                leftIcon={<MaterialCommunityIcons name="account-off-outline" size={18} color={colors.textPrimary} />}
              />
            )}

            {['requested', 'confirmed', 'checked_in'].includes(appointment.status) && (
              <Button
                title="Cancel Appointment"
                variant="danger"
                onPress={() => setCancelModalVisible(true)}
                loading={actionLoading}
                fullWidth
                style={{ borderRadius: r.full }}
                leftIcon={<MaterialCommunityIcons name="close-circle-outline" size={18} color={colors.textInverse} />}
              />
            )}
          </Card>
        )}

        {/* View Patient Record — always visible */}
        <View style={{ marginTop: isTerminal ? 8 : 0 }}>
          <Button
            title="View Patient Record"
            variant="outline"
            onPress={() => (navigation as any).navigate('PatientsTab', { screen: 'PatientRecord', params: { patientId: appointment.patient._id } })}
            fullWidth
            style={{ borderRadius: r.full }}
            leftIcon={<MaterialCommunityIcons name="folder-account-outline" size={18} color={colors.primary} />}
          />
        </View>
      </ScrollView>

      {/* Cancel Reason Modal */}
      <Modal visible={cancelModalVisible} transparent animationType="fade" onRequestClose={() => setCancelModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderRadius: r.xl }]}>
            <Text variant="h3" style={{ marginBottom: 8 }}>Cancel Appointment</Text>
            <Text variant="bodySmall" color={colors.textTertiary} style={{ marginBottom: 16 }}>
              Please provide a reason for cancellation.
            </Text>
            <TextInput
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="Enter cancellation reason..."
              placeholderTextColor={colors.textTertiary}
              multiline
              numberOfLines={3}
              style={[styles.reasonInput, {
                color: colors.textPrimary,
                backgroundColor: colors.backgroundSecondary,
                borderRadius: r.md,
                borderColor: colors.border,
              }]}
            />
            <View style={styles.modalActions}>
              <Button
                title="Go Back"
                variant="ghost"
                onPress={() => { setCancelModalVisible(false); setCancelReason(''); }}
                style={{ flex: 1, marginRight: 8 }}
              />
              <Button
                title="Confirm Cancel"
                variant="danger"
                onPress={handleCancel}
                loading={actionLoading}
                style={{ flex: 1, marginLeft: 8 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeScreen>
  );
}

function InfoStrip({ label, value, colors, r, top }: { label: string; value: string; colors: any; r: any; top?: boolean }) {
  return (
    <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }, top && { marginTop: 8 }]}>
      <Text variant="bodySmall" color={colors.textSecondary}>{label}</Text>
      <Text variant="label">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: { marginBottom: 16, padding: 20, borderRadius: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    padding: 24,
  },
  reasonInput: {
    borderWidth: 1,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: 16,
  },
});
