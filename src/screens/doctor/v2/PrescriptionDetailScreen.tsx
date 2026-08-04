import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Alert, Switch } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { StickyPatientBanner } from '../../../components/doctor/StickyPatientBanner';
import { Text, Card, Button, Spinner, ErrorState, StatusBadge, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { formatDate } from '../../../utils/date';

type Props = NativeStackScreenProps<DoctorMoreStackParamList, 'PrescriptionDetail'>;

export function PrescriptionDetailScreen({ route, navigation }: Props) {
  const { colors, radius: r } = useTheme();
  const { prescriptionId } = route.params;

  const [rx, setRx] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [togglingReminder, setTogglingReminder] = useState(false);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetchRx = useCallback(async () => {
    try {
      setError('');
      const res = await doctorApi.getPrescription(prescriptionId);
      setRx(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load');
    }
  }, [prescriptionId]);

  useEffect(() => { setLoading(true); fetchRx().finally(() => setLoading(false)); }, [fetchRx]);

  const handleCancel = () => {
    Alert.alert('Cancel Prescription', 'This action cannot be undone.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel', style: 'destructive', onPress: async () => {
        setCancelling(true);
        try { await doctorApi.cancelPrescription(prescriptionId); fetchRx(); } catch (e: any) { Alert.alert('Error', e.message); }
        finally { setCancelling(false); }
      }},
    ]);
  };

  const handleToggleReminder = async (value: boolean) => {
    setTogglingReminder(true);
    try {
      const pid = rx?.patient?._id;
      if (!pid) return;
      if (value) {
        await doctorApi.enablePrescriptionReminders(pid, prescriptionId);
      } else {
        await doctorApi.disablePrescriptionReminders(pid, prescriptionId);
      }
      setRx((prev: any) => ({ ...prev, reminderEnabled: value }));
    } catch { /* silent */ }
    finally { setTogglingReminder(false); }
  };

  if (loading) return <SafeScreen><Spinner fullScreen /></SafeScreen>;
  if (error) return <SafeScreen><ErrorState error={error} onRetry={fetchRx} /></SafeScreen>;
  if (!rx) return null;

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Prescription" showBack />
      {rx.patient && (
        <StickyPatientBanner patient={{ name: rx.patient.name, avatar: rx.patient.avatar }} />
      )}
      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {/* Status & Date */}
        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text variant="label">Status</Text>
            <StatusBadge status={rx.status} />
          </View>
          <View style={styles.infoRow}>
            <Text variant="label">Date</Text>
            <Text variant="body" color={colors.textSecondary}>{formatDate(rx.createdAt)}</Text>
          </View>
          {rx.diagnosis && (
            <View style={styles.infoRow}>
              <Text variant="label">Diagnosis</Text>
              <Text variant="body" color={colors.textSecondary} style={{ flex: 1, textAlign: 'right' }} numberOfLines={2}>{rx.diagnosis}</Text>
            </View>
          )}
          {rx.validUntil && (
            <View style={styles.infoRow}>
              <Text variant="label">Valid Until</Text>
              <Text variant="body" color={colors.textSecondary}>{formatDate(rx.validUntil)}</Text>
            </View>
          )}
        </Card>

        {/* Medications */}
        <Text variant="h4" style={{ marginTop: 16, marginBottom: 8 }}>Medications ({rx.medications?.length || 0})</Text>
        {(rx.medications || []).map((med: any, i: number) => (
          <Card key={i} variant="outlined" style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconContainer icon="pill" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text variant="body" style={{ fontWeight: '600' }}>{med.name}</Text>
                <Text variant="caption" color={colors.textTertiary}>{med.dosage} — {med.frequency} — {med.duration}</Text>
              </View>
            </View>
          </Card>
        ))}

        {/* Notes */}
        {rx.notes && (
          <Card style={{ marginTop: 12 }}>
            <Text variant="label" style={{ marginBottom: 4 }}>Notes</Text>
            <Text variant="body" color={colors.textSecondary}>{rx.notes}</Text>
          </Card>
        )}

        {/* Reminder Toggle */}
        <Card style={{ marginTop: 12 }}>
          <View style={styles.reminderRow}>
            <View style={{ flex: 1 }}>
              <Text variant="label">Follow-up Reminders</Text>
              <Text variant="caption" color={colors.textTertiary}>Send patient reminder notifications</Text>
            </View>
            <Switch value={rx.reminderEnabled ?? false} onValueChange={handleToggleReminder} disabled={togglingReminder} trackColor={{ false: colors.border, true: colors.primaryLight }} thumbColor={rx.reminderEnabled ? colors.primary : colors.textDisabled} />
          </View>
        </Card>

        {/* Actions */}
        {rx.status === 'active' && (
          <View style={{ marginTop: 20 }}>
            <Button title="Edit Prescription" variant="outline" fullWidth onPress={() => navigation.navigate('PrescriptionList')} style={{ marginBottom: 8, borderRadius: r.full }} />
            <Button title={cancelling ? 'Cancelling...' : 'Cancel Prescription'} variant="ghost" fullWidth onPress={handleCancel} loading={cancelling} style={{ borderRadius: r.full }} leftIcon={<MaterialCommunityIcons name="close-circle-outline" size={18} color={colors.error} />} />
          </View>
        )}
      </Animated.ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  infoCard: { padding: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  reminderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
