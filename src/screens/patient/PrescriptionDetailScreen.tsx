import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, RefreshControl,
  Animated, TouchableOpacity,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Card, Button, Avatar, StatusBadge, ErrorState,
  IconContainer, SectionCard, InfoRow, ProgressBar,
} from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { usePatientStore } from '../../store/patient.store';
import { portalApi } from '../../api/portal.api';
import type { Prescription, Medication } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { getPrescriptionStatusColor } from '../../utils/status-colors';

type RouteType = RouteProp<PatientHealthStackParamList, 'PrescriptionDetail'>;
type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'PrescriptionDetail'>;

/* ── Constants ── */

const DOSAGE_ICONS: Record<string, { icon: string; label: string }> = {
  morning: { icon: 'weather-sunny', label: 'Morning' },
  afternoon: { icon: 'weather-partly-cloudy', label: 'Afternoon' },
  evening: { icon: 'weather-sunset', label: 'Evening' },
  night: { icon: 'weather-night', label: 'Night' },
  before_meals: { icon: 'food-off', label: 'Before Meals' },
  after_meals: { icon: 'food', label: 'After Meals' },
  bedtime: { icon: 'bed', label: 'Bedtime' },
};

function parseDosageSchedule(frequency: string): string[] {
  const freq = frequency.toLowerCase();
  if (freq.includes('morning') && freq.includes('night')) return ['morning', 'night'];
  if (freq.includes('twice') || freq.includes('2x')) return ['morning', 'evening'];
  if (freq.includes('thrice') || freq.includes('3x')) return ['morning', 'afternoon', 'night'];
  if (freq.includes('four') || freq.includes('4x')) return ['morning', 'afternoon', 'evening', 'night'];
  if (freq.includes('before meal')) return ['before_meals'];
  if (freq.includes('after meal')) return ['after_meals'];
  if (freq.includes('bedtime')) return ['bedtime'];
  if (freq.includes('morning')) return ['morning'];
  return [];
}

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function PrescriptionDetailScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const prescriptionId = route.params?.prescriptionId;
  const activePatientId = usePatientStore(st => st.activePatientId);

  // All hooks must be called unconditionally (Rules of Hooks)
  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reminderLoading, setReminderLoading] = useState(false);

  /* ── Data Fetching ── */

  const fetchPrescription = useCallback(async (silent = false) => {
    if (!prescriptionId) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.getPrescription(prescriptionId);
      setPrescription(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load prescription');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [prescriptionId]);

  useEffect(() => { fetchPrescription(); }, [fetchPrescription]);

  const onRefresh = () => { setRefreshing(true); fetchPrescription(true); };

  if (!prescriptionId) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error="Missing prescription ID. Please navigate from the prescriptions list." onRetry={() => navigation.goBack()} />
      </SafeScreen>
    );
  }

  /* ── Handlers ── */

  const handleEnableReminders = async () => {
    if (!activePatientId) return;
    setReminderLoading(true);
    try {
      await portalApi.enableReminders(activePatientId, prescriptionId);
      setPrescription(prev => prev ? { ...prev, followUpRemindersEnabled: true } : prev);
      Alert.alert('Success', 'Care reminders enabled');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to enable reminders');
    } finally {
      setReminderLoading(false);
    }
  };

  const handleDisableReminders = async () => {
    if (!activePatientId) return;
    Alert.alert('Disable Reminders', 'Are you sure? Pending reminders will be cancelled.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disable', style: 'destructive', onPress: async () => {
          setReminderLoading(true);
          try {
            await portalApi.disableReminders(activePatientId, prescriptionId);
            setPrescription(prev => prev ? { ...prev, followUpRemindersEnabled: false } : prev);
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to disable reminders');
          } finally {
            setReminderLoading(false);
          }
        },
      },
    ]);
  };

  /* ── Loading / Error ── */

  if (loading) {
    return <SafeScreen noPadding><DetailSkeleton showHeader sections={4} /></SafeScreen>;
  }

  if (error || !prescription) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error={error || 'Prescription not found'} onRetry={fetchPrescription} />
      </SafeScreen>
    );
  }

  /* ── Derived Values ── */

  const statusColor = getPrescriptionStatusColor(prescription.status);
  const isActive = prescription.status === 'active';

  let validDaysLeft: number | null = null;
  let validTotalDays = 0;
  if (prescription.validUntil) {
    const diff = new Date(prescription.validUntil).getTime() - Date.now();
    if (diff > 0) validDaysLeft = Math.ceil(diff / (24 * 60 * 60 * 1000));
    if (prescription.createdAt) {
      validTotalDays = Math.ceil(
        (new Date(prescription.validUntil).getTime() - new Date(prescription.createdAt).getTime()) / (24 * 60 * 60 * 1000)
      );
    }
  }

  /* ── Render ── */

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Prescription</Text>
        </View>
      </GradientHeader>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >

        <View style={styles.content}>
          {/* ── Status Hero Card ── */}
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={styles.heroCard}>
              <View style={styles.heroRow}>
                <IconContainer
                  icon={isActive ? 'pill' : prescription.status === 'cancelled' ? 'close-circle-outline' : 'check-circle-outline'}
                  color={isActive ? colors.success : prescription.status === 'cancelled' ? colors.error : colors.textTertiary}
                  bgColor={isActive ? colors.successLight : prescription.status === 'cancelled' ? colors.errorLight : colors.backgroundSecondary}
                  size="lg"
                />
                <View style={{ marginLeft: 16, flex: 1 }}>
                  <StatusBadge status={prescription.status} colorKey={statusColor} />
                  <Text variant="body" color={colors.textSecondary} style={{ marginTop: 6 }}>
                    {prescription.diagnosis}
                  </Text>
                </View>
              </View>

              {/* Doctor row */}
              <View style={[styles.doctorRow, { borderTopColor: colors.borderLight }]}>
                <Avatar name={prescription.doctor?.name || 'Doctor'} size="sm" />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text variant="label">{prescription.doctor?.name || 'Unknown'}</Text>
                  {prescription.doctor?.specialization && (
                    <Text variant="caption" color={colors.textTertiary}>
                      {prescription.doctor.specialization}
                    </Text>
                  )}
                </View>
              </View>
            </Card>
          </AnimatedSection>

          {/* ── Validity Card ── */}
          {prescription.validUntil && (
            <AnimatedSection delay={100}>
              <SectionCard
                icon="calendar-clock"
                iconColor={colors.warning}
                iconBg={colors.warningLight}
                title="Validity"
                style={{ marginBottom: 20 }}
              >
                <InfoRow
                  icon="calendar-end"
                  iconColor={colors.warning}
                  label="Valid Until"
                  value={formatDate(prescription.validUntil)}
                  variant="highlighted"
                />
                {validDaysLeft !== null && validTotalDays > 0 && (
                  <View style={{ marginTop: 12 }}>
                    <View style={styles.validityLabelRow}>
                      <Text variant="caption" color={colors.textTertiary}>Days remaining</Text>
                      <Text variant="labelSmall" color={validDaysLeft <= 7 ? colors.warning : colors.textSecondary}>
                        {validDaysLeft} days
                      </Text>
                    </View>
                    <ProgressBar
                      value={validTotalDays - validDaysLeft}
                      max={validTotalDays}
                      color={validDaysLeft <= 7 ? colors.warning : colors.success}
                      height={8}
                    />
                  </View>
                )}
                {validDaysLeft !== null && validDaysLeft <= 7 && (
                  <View style={[styles.warningBadge, { backgroundColor: colors.warningLight, borderRadius: r.full }]}>
                    <MaterialCommunityIcons name="alert-outline" size={14} color={colors.warning} />
                    <Text variant="caption" color={colors.warning} style={{ marginLeft: 4 }}>
                      Expiring soon
                    </Text>
                  </View>
                )}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Medications ── */}
          <AnimatedSection delay={200}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="pill" color={colors.success} bgColor={colors.successLight} size="sm" />
              <Text variant="h3" style={{ marginLeft: 12, flex: 1 }}>Medications</Text>
              <View style={[styles.countBadge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                <Text variant="labelSmall" color={colors.primary}>{prescription.medications.length}</Text>
              </View>
            </View>

            {prescription.medications.map((med: Medication, index: number) => {
              const schedule = parseDosageSchedule(med.frequency);
              return (
                <Card key={index} variant="elevated" style={styles.medCard}>
                  <View style={styles.medHeader}>
                    <View style={[styles.medIndex, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                      <Text variant="labelSmall" color={colors.primary}>{index + 1}</Text>
                    </View>
                    <Text variant="label" style={{ flex: 1 }}>{med.name}</Text>
                  </View>

                  <InfoRow icon="eyedropper" iconColor={colors.info} label="Dosage" value={med.dosage} variant="highlighted" />
                  <InfoRow icon="repeat" iconColor={colors.warning} label="Frequency" value={med.frequency} />
                  <InfoRow icon="calendar-range" iconColor={colors.success} label="Duration" value={med.duration} variant="highlighted" />

                  {/* Visual dosage schedule */}
                  {schedule.length > 0 && (
                    <View style={[styles.scheduleRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                      {schedule.map(key => {
                        const cfg = DOSAGE_ICONS[key];
                        if (!cfg) return null;
                        return (
                          <View key={key} style={styles.scheduleItem}>
                            <MaterialCommunityIcons name={cfg.icon} size={18} color={colors.primary} />
                            <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>{cfg.label}</Text>
                          </View>
                        );
                      })}
                    </View>
                  )}

                  {med.instructions && (
                    <View style={[styles.instructionsBox, { backgroundColor: colors.warningLight, borderRadius: r.md }]}>
                      <MaterialCommunityIcons name="information-outline" size={16} color={colors.warning} />
                      <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: 8, flex: 1 }}>
                        {med.instructions}
                      </Text>
                    </View>
                  )}
                </Card>
              );
            })}
          </AnimatedSection>

          {/* ── Notes ── */}
          {prescription.notes && (
            <AnimatedSection delay={300}>
              <SectionCard
                icon="text-box-outline"
                iconColor={colors.textTertiary}
                iconBg={colors.backgroundSecondary}
                title="Notes"
                style={{ marginBottom: 20 }}
              >
                <Text variant="body">{prescription.notes}</Text>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Care Reminders ── */}
          <AnimatedSection delay={400}>
            <SectionCard
              icon="bell-ring-outline"
              iconColor={colors.info}
              iconBg={colors.infoLight}
              title="Care Reminders"
              style={{ marginBottom: 20 }}
            >
              {!prescription.followUpRemindersEnabled && isActive ? (
                <View>
                  <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 14 }}>
                    Get timely reminders for your medications. We'll send notifications based on each medication's schedule.
                  </Text>
                  <Button
                    title="Enable Care Reminders"
                    onPress={handleEnableReminders}
                    loading={reminderLoading}
                    fullWidth
                    style={{ borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="bell-plus" size={18} color="#fff" />}
                  />
                </View>
              ) : prescription.followUpRemindersEnabled ? (
                <View>
                  <View style={[styles.reminderActiveBadge, { backgroundColor: colors.successLight, borderRadius: r.md }]}>
                    <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} />
                    <Text variant="bodySmall" color={colors.success} style={{ marginLeft: 8 }}>Reminders Active</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                    <Button
                      title="View Tasks"
                      variant="secondary"
                      size="sm"
                      onPress={() => navigation.navigate('CareTaskList')}
                      style={{ flex: 1, borderRadius: r.full }}
                    />
                    <Button
                      title="Disable"
                      variant="ghost"
                      size="sm"
                      onPress={handleDisableReminders}
                      loading={reminderLoading}
                    />
                  </View>
                </View>
              ) : (
                <Text variant="bodySmall" color={colors.textTertiary}>
                  Reminders are only available for active prescriptions.
                </Text>
              )}
            </SectionCard>
          </AnimatedSection>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

/* ── Styles ── */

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
  heroCard: {
    marginBottom: 20,
    borderRadius: 20,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  validityLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  medCard: {
    marginBottom: 14,
    borderRadius: 20,
  },
  medHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  medIndex: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    marginTop: 10,
  },
  scheduleItem: {
    alignItems: 'center',
  },
  instructionsBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    marginTop: 10,
  },
  reminderActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
});
