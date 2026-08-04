import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity,
  FlatList, Vibration, Animated, RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { format, addDays } from 'date-fns';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, Button, Avatar, StatusBadge, ErrorState,
  TextInput, IconContainer, Chip, SectionCard, InfoRow,
  BottomSheet,
} from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import { onQueueCalled, offQueueCalled } from '../../api/socket';
import type { Appointment, QueuePositionData, QueueCalledPayload } from '../../types/models';
import type { PatientAppointmentStackParamList } from '../../types/navigation';
import { formatDate, formatTime, formatDateTime } from '../../utils/date';
import { getAppointmentStatusColor, formatStatus } from '../../utils/status-colors';

type RouteType = RouteProp<PatientAppointmentStackParamList, 'AppointmentDetail'>;

/* ── Constants ── */

const STATUS_GRADIENTS: Record<string, [string, string]> = {
  confirmed: ['#2E5FA2', '#1A3F73'],
  completed: ['#16A34A', '#0F7A36'],
  cancelled: ['#DC2626', '#991B1B'],
  pending: ['#EA580C', '#C2410C'],
  requested: ['#EA580C', '#C2410C'],
  checked_in: ['#0284C7', '#0369A1'],
  in_progress: ['#0284C7', '#0369A1'],
  no_show: ['#DC2626', '#991B1B'],
};

const STATUS_ICONS: Record<string, string> = {
  confirmed: 'calendar-check',
  completed: 'check-circle-outline',
  cancelled: 'close-circle-outline',
  pending: 'clock-outline',
  requested: 'clock-outline',
  checked_in: 'login',
  in_progress: 'play-circle-outline',
  no_show: 'account-off-outline',
};

const TYPE_ICONS: Record<string, string> = {
  consultation: 'stethoscope',
  follow_up: 'calendar-refresh',
  procedure: 'medical-bag',
  emergency: 'ambulance',
  teleconsult: 'video-outline',
};

const CANCEL_REASONS = [
  'Schedule conflict',
  'Feeling better',
  'Found another clinic',
  'Other',
];

function getCountdown(scheduledAt: string): string | null {
  const diff = new Date(scheduledAt).getTime() - Date.now();
  if (diff <= 0 || diff > 24 * 60 * 60 * 1000) return null;
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function AppointmentDetailScreen() {
  const { colors, radius: r, spacing: s, shadows: sh } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteType>();
  const { appointmentId } = route.params;
  const activePatientId = usePatientStore((st) => st.activePatientId);

  // ── Core state ──
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // ── Cancel BottomSheet ──
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelDetails, setCancelDetails] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // ── Confirm attendance ──
  const [confirmLoading, setConfirmLoading] = useState(false);

  // ── Check-in & Queue ──
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [queueInfo, setQueueInfo] = useState<QueuePositionData | null>(null);
  const [queueCalledData, setQueueCalledData] = useState<QueueCalledPayload | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Reschedule BottomSheet ──
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState<Date | null>(null);
  const [rescheduleTime, setRescheduleTime] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState(false);

  // ── Countdown ──
  const [countdown, setCountdown] = useState<string | null>(null);

  // ── Pulse animation for "You're Up!" banner ──
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const rescheduleDates = useMemo(() => {
    const arr: Date[] = [];
    const today = new Date();
    for (let i = 1; i <= 30; i++) arr.push(addDays(today, i));
    return arr;
  }, []);

  const timeSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 9; h < 18; h++) {
      slots.push(`${h.toString().padStart(2, '0')}:00`);
      slots.push(`${h.toString().padStart(2, '0')}:30`);
    }
    return slots;
  }, []);

  /* ── Data fetching ── */

  const fetchAppointment = useCallback(async (silent = false) => {
    if (!activePatientId) { setError('No patient profile selected'); setLoading(false); return; }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.getAppointment(appointmentId);
      setAppointment(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load appointment');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId, appointmentId]);

  useEffect(() => { fetchAppointment(); }, [fetchAppointment]);

  // Refresh when screen regains focus (e.g. returning from background after notification action)
  useFocusEffect(useCallback(() => { fetchAppointment(true); }, [fetchAppointment]));

  /* ── Countdown timer ── */

  useEffect(() => {
    if (!appointment) return;
    const isUpcoming = ['requested', 'confirmed', 'checked_in'].includes(appointment.status);
    if (!isUpcoming) return;
    const update = () => setCountdown(getCountdown(appointment.scheduledAt));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [appointment?.status, appointment?.scheduledAt]);

  /* ── Pulse animation for "You're Up!" ── */

  useEffect(() => {
    if (!queueCalledData) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.03, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [queueCalledData, pulseAnim]);

  /* ── Socket: queue:called ── */

  useEffect(() => {
    const handler = (payload: QueueCalledPayload) => {
      setQueueCalledData(payload);
      setQueueInfo((prev) => prev ? { ...prev, status: 'in_consultation', position: 0 } : prev);
      Vibration.vibrate([0, 300, 100, 300]);
    };
    onQueueCalled(handler);
    return () => { offQueueCalled(handler); };
  }, []);

  /* ── Queue position polling ── */

  const fetchQueuePosition = useCallback(async () => {
    if (!appointment) return;
    try {
      const res = await portalApi.getQueuePosition(appointment._id);
      if (res.data) setQueueInfo(res.data);
    } catch (_) { /* silent */ }
  }, [appointment?._id]);

  useEffect(() => {
    if (appointment?.status === 'checked_in') {
      fetchQueuePosition();
      pollRef.current = setInterval(fetchQueuePosition, 60_000);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [appointment?.status, fetchQueuePosition]);

  /* ── Check-in eligibility ── */

  const checkInEligible = useMemo(() => {
    if (!appointment || appointment.status !== 'confirmed') return false;
    if (appointment.type === 'teleconsult') return false;
    const now = Date.now();
    const scheduled = new Date(appointment.scheduledAt).getTime();
    return now >= scheduled - 60 * 60 * 1000 && now <= scheduled + 30 * 60 * 1000;
  }, [appointment]);

  /* ── Handlers ── */

  const handleCancel = async () => {
    const reason = cancelReason === 'Other' ? cancelDetails.trim() : cancelReason;
    if (!activePatientId || !appointment || !reason) return;
    setActionLoading(true);
    try {
      const res = await portalApi.cancelAppointment(activePatientId, appointment._id, reason);
      setAppointment(res.data);
      setCancelOpen(false);
      setCancelReason('');
      setCancelDetails('');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to cancel appointment');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReschedule = useCallback(async () => {
    if (!rescheduleDate || !rescheduleTime || !activePatientId || !appointment) return;
    setRescheduling(true);
    try {
      const dateStr = format(rescheduleDate, 'yyyy-MM-dd');
      // Use "fake UTC" convention — local display time encoded as UTC (matches backend)
      const scheduledAt = `${dateStr}T${rescheduleTime}:00.000Z`;
      const res = await portalApi.rescheduleAppointment(activePatientId, appointment._id, scheduledAt);
      setAppointment(res.data);
      setRescheduleOpen(false);
      setRescheduleDate(null);
      setRescheduleTime(null);
      Alert.alert('Success', 'Appointment has been rescheduled.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reschedule appointment');
    } finally {
      setRescheduling(false);
    }
  }, [rescheduleDate, rescheduleTime, activePatientId, appointment]);

  const handleConfirmAttendance = async (status: 'confirmed' | 'declined') => {
    if (!activePatientId || !appointment) return;
    setConfirmLoading(true);
    try {
      const res = await portalApi.confirmAttendance(activePatientId, appointment._id, status);
      setAppointment(res.data);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update attendance');
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!activePatientId || !appointment) return;
    setCheckInLoading(true);
    try {
      const res = await portalApi.checkIn(activePatientId, appointment._id);
      setAppointment((prev) => prev ? { ...prev, status: 'checked_in' as const, checkedInAt: new Date().toISOString() } : prev);
      if (res.data?.queueEntry) {
        setQueueInfo({
          inQueue: true,
          status: 'waiting',
          position: res.data.queueEntry.position,
          tokenNumber: res.data.queueEntry.tokenNumber,
          estimatedWaitMinutes: res.data.queueEntry.estimatedWaitMinutes,
        });
      }
    } catch (err: any) {
      Alert.alert('Check-In Failed', err.message || 'Unable to check in. Please try again.');
    } finally {
      setCheckInLoading(false);
    }
  };

  const handleJoinVideo = () => {
    if (!appointment) return;
    (navigation as any).navigate('Modal', { screen: 'VideoCall', params: { appointmentId: appointment._id } });
  };

  const onRefresh = () => { setRefreshing(true); fetchAppointment(true); };

  /* ── Loading / Error ── */

  if (loading) {
    return <SafeScreen noPadding><DetailSkeleton showHeader sections={4} /></SafeScreen>;
  }

  if (error || !appointment) {
    return (
      <SafeScreen>
        <View style={{ paddingHorizontal: 20 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error={error || 'Appointment not found'} onRetry={fetchAppointment} />
      </SafeScreen>
    );
  }

  /* ── Derived values ── */

  const isCancellable = ['requested', 'confirmed', 'checked_in'].includes(appointment.status);
  const isReschedulable = ['requested', 'confirmed', 'checked_in'].includes(appointment.status);
  const isTeleconsult = appointment.type === 'teleconsult' && ['confirmed', 'checked_in', 'in_progress'].includes(appointment.status) && appointment.patientConfirmation?.status === 'confirmed';
  const isCompleted = appointment.status === 'completed';
  const gradientColors = STATUS_GRADIENTS[appointment.status] || STATUS_GRADIENTS.confirmed;
  const statusIcon = STATUS_ICONS[appointment.status] || 'calendar';
  const typeIcon = TYPE_ICONS[appointment.type] || 'calendar';

  const confirmStatus = (appointment as any).patientConfirmation?.status;
  const showAttendancePrompt = ['confirmed', 'checked_in', 'requested'].includes(appointment.status)
    && (!confirmStatus || confirmStatus === 'pending');
  const showAttendanceResult = confirmStatus === 'confirmed' || confirmStatus === 'declined';

  const cancelBtnDisabled = cancelReason === 'Other' ? !cancelDetails.trim() : !cancelReason;

  /* ── Render ── */

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Appointment Details</Text>
        </View>
      </GradientHeader>
      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >

        {/* ── Status + Doctor Cards ── */}
        <View style={styles.content}>
          {/* Status Banner */}
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={styles.statusCard}>
              <View style={styles.statusRow}>
                <View style={[styles.statusIconCircle, { backgroundColor: gradientColors[0] }]}>
                  <MaterialCommunityIcons name={statusIcon} size={24} color="#fff" />
                </View>
                <View style={{ marginLeft: 14, flex: 1 }}>
                  <Text variant="label">{formatStatus(appointment.status)}</Text>
                  <View style={styles.typeBadge}>
                    <MaterialCommunityIcons name={typeIcon} size={14} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                      {formatStatus(appointment.type)}
                    </Text>
                  </View>
                </View>
                {countdown && (
                  <View style={[styles.countdownPill, { backgroundColor: colors.primaryLight }]}>
                    <MaterialCommunityIcons name="clock-fast" size={14} color={colors.primary} />
                    <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>
                      {countdown}
                    </Text>
                  </View>
                )}
              </View>
            </Card>
          </AnimatedSection>

          {/* Doctor Card */}
          <AnimatedSection delay={100}>
            <Card variant="elevated" style={{ marginBottom: 20, borderRadius: 20 }}>
              <View style={styles.doctorRow}>
                <Avatar name={appointment.doctor.name} size="lg" />
                <View style={{ marginLeft: 14, flex: 1 }}>
                  <Text variant="label">{appointment.doctor.name}</Text>
                  {appointment.doctor.specialization && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      {appointment.doctor.specialization}
                    </Text>
                  )}
                </View>
              </View>
            </Card>
          </AnimatedSection>

          {/* ── Schedule Section ── */}
          <AnimatedSection delay={100}>
            <SectionCard
              icon="clock-outline"
              iconColor={colors.info}
              iconBg={colors.infoLight}
              title="Schedule"
              style={{ marginBottom: 20 }}
            >
              <InfoRow icon="calendar" iconColor={colors.info} label="Date" value={formatDate(appointment.scheduledAt)} variant="highlighted" />
              <InfoRow icon="clock-outline" iconColor={colors.info} label="Time" value={formatTime(appointment.scheduledAt)} />
              <InfoRow icon="timer-outline" iconColor={colors.info} label="Duration" value={`${appointment.duration} min`} variant="highlighted" />
              {appointment.branch && (
                <InfoRow icon="map-marker-outline" iconColor={colors.info} label="Branch" value={appointment.branch.name} />
              )}
            </SectionCard>
          </AnimatedSection>

          {/* ── Attendance Confirmation ── */}
          {showAttendancePrompt && (
            <AnimatedSection delay={200}>
              <SectionCard
                icon="bell-ring-outline"
                iconColor={colors.warning}
                iconBg={colors.warningLight}
                title="Confirm Attendance"
                accentColor={colors.warning}
                style={{ marginBottom: 20 }}
              >
                <Text variant="body" color={colors.textSecondary} style={{ marginBottom: s.md }}>
                  Please let us know if you'll be attending this appointment.
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button
                    title="I'll Be There"
                    onPress={() => handleConfirmAttendance('confirmed')}
                    loading={confirmLoading}
                    style={{ flex: 1, borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="check-circle-outline" size={18} color={colors.textInverse} />}
                  />
                  <Button
                    title="Can't Make It"
                    variant="danger"
                    onPress={() => handleConfirmAttendance('declined')}
                    loading={confirmLoading}
                    style={{ flex: 1, borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="close-circle-outline" size={18} color="#fff" />}
                  />
                </View>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Attendance Result ── */}
          {showAttendanceResult && (
            <AnimatedSection delay={200}>
              <Card style={{ ...styles.attendanceResult, borderLeftColor: confirmStatus === 'confirmed' ? colors.success : colors.warning, marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <IconContainer
                    icon={confirmStatus === 'confirmed' ? 'check-circle-outline' : 'alert-circle-outline'}
                    color={confirmStatus === 'confirmed' ? colors.success : colors.warning}
                    bgColor={confirmStatus === 'confirmed' ? colors.successLight : colors.warningLight}
                    size="sm"
                  />
                  <Text variant="label" style={{ marginLeft: 12, flex: 1 }}>
                    {confirmStatus === 'confirmed'
                      ? "You've confirmed attendance"
                      : "You indicated you can't attend. Consider rescheduling or cancelling."}
                  </Text>
                </View>
              </Card>
            </AnimatedSection>
          )}

          {/* ── Check-In ── */}
          {checkInEligible && !queueInfo && (
            <AnimatedSection delay={200}>
              <SectionCard
                icon="login"
                iconColor={colors.primary}
                iconBg={colors.primaryLight}
                title="Check In"
                accentColor={colors.primary}
                style={{ marginBottom: 20 }}
              >
                <Text variant="body" color={colors.textSecondary} style={{ marginBottom: s.md }}>
                  You can check in now. This will add you to the clinic queue.
                </Text>
                <Button
                  title="Check In Now"
                  onPress={handleCheckIn}
                  loading={checkInLoading}
                  fullWidth
                  style={{ borderRadius: r.full }}
                  leftIcon={<MaterialCommunityIcons name="login" size={18} color={colors.textInverse} />}
                />
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Queue Position ── */}
          {queueInfo?.inQueue && !queueCalledData && (
            <AnimatedSection delay={200}>
              <SectionCard
                icon="account-clock-outline"
                iconColor={colors.info}
                iconBg={colors.infoLight}
                title="Queue Status"
                accentColor={colors.info}
                style={{ marginBottom: 20 }}
              >
                <View style={{ alignItems: 'center', paddingVertical: s.sm }}>
                  {queueInfo.tokenNumber != null && (
                    <View style={{ alignItems: 'center', marginBottom: 12 }}>
                      <Text variant="caption" color={colors.textTertiary}>Token Number</Text>
                      <View style={[styles.tokenCircle, { borderColor: colors.info }]}>
                        <Text variant="h1" color={colors.info}>#{queueInfo.tokenNumber}</Text>
                      </View>
                    </View>
                  )}
                  {queueInfo.status === 'waiting' && queueInfo.position != null && (
                    <View style={{ alignItems: 'center', marginBottom: 8 }}>
                      <Text variant="h3" color={colors.textPrimary}>
                        {queueInfo.position === 0 ? "You're next!" : `${queueInfo.position} ahead of you`}
                      </Text>
                      {queueInfo.estimatedWaitMinutes != null && queueInfo.estimatedWaitMinutes > 0 && (
                        <View style={[styles.waitBadge, { backgroundColor: colors.infoLight, borderRadius: r.full }]}>
                          <MaterialCommunityIcons name="clock-outline" size={14} color={colors.info} />
                          <Text variant="caption" color={colors.info} style={{ marginLeft: 4 }}>
                            ~{queueInfo.estimatedWaitMinutes} min estimated wait
                          </Text>
                        </View>
                      )}
                    </View>
                  )}
                  {queueInfo.status === 'in_consultation' && (
                    <View style={{ alignItems: 'center' }}>
                      <IconContainer icon="check-circle" color={colors.success} bgColor={colors.successLight} size="lg" />
                      <Text variant="h3" color={colors.success} style={{ marginTop: 8 }}>In Consultation</Text>
                    </View>
                  )}
                </View>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── You're Up! Banner ── */}
          {queueCalledData && (
            <Animated.View style={{ transform: [{ scale: pulseAnim }], marginBottom: 20 }}>
              <Card variant="elevated" style={{ ...styles.calledBanner, backgroundColor: colors.successLight }}>
                <View style={{ alignItems: 'center', paddingVertical: s.md }}>
                  <View style={[styles.calledIconCircle, { backgroundColor: colors.success }]}>
                    <MaterialCommunityIcons name="hand-wave" size={32} color="#fff" />
                  </View>
                  <Text variant="h2" color={colors.success} style={{ marginTop: 12 }}>You're Up!</Text>
                  <Text variant="body" color={colors.textSecondary} style={{ marginTop: 4, textAlign: 'center' }}>
                    {queueCalledData.room
                      ? `Please proceed to Room ${queueCalledData.room}`
                      : 'Please proceed to the reception'}
                  </Text>
                  <View style={[styles.tokenBadge, { backgroundColor: colors.success, borderRadius: r.full }]}>
                    <Text variant="labelSmall" color="#fff">Token #{queueCalledData.tokenNumber}</Text>
                  </View>
                </View>
              </Card>
            </Animated.View>
          )}

          {/* ── Details / Reason / Notes ── */}
          {(appointment.reason || appointment.notes) && (
            <AnimatedSection delay={300}>
              <SectionCard
                icon="text-box-outline"
                iconColor={colors.warning}
                iconBg={colors.warningLight}
                title="Details"
                style={{ marginBottom: 20 }}
              >
                {appointment.reason && (
                  <InfoRow icon="message-text-outline" iconColor={colors.warning} label="Reason" value={appointment.reason} />
                )}
                {appointment.notes && (
                  <InfoRow icon="note-text-outline" iconColor={colors.textTertiary} label="Notes" value={appointment.notes} />
                )}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Payment Info ── */}
          {appointment.invoice && (
            <AnimatedSection delay={400}>
              <Card
                variant="elevated"
                style={{ marginBottom: 20, borderRadius: r.xl }}
                onPress={() => (navigation as any).navigate('ProfileTab', { screen: 'PaymentHistory' })}
              >
                <View style={styles.invoiceRow}>
                  <IconContainer icon="receipt" color={colors.secondary} bgColor={colors.secondaryLight} size="md" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text variant="label">Invoice Linked</Text>
                    <Text variant="caption" color={colors.textTertiary}>
                      Payment record available
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
                </View>
              </Card>
            </AnimatedSection>
          )}

          {/* ── Cancellation Info ── */}
          {appointment.cancelReason && (
            <AnimatedSection delay={300}>
              <SectionCard
                icon="cancel"
                iconColor={colors.error}
                iconBg={colors.errorLight}
                title="Cancelled"
                accentColor={colors.error}
                style={{ marginBottom: 20 }}
              >
                <Text variant="body">{appointment.cancelReason}</Text>
                {appointment.cancelledAt && (
                  <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>
                    {formatDateTime(appointment.cancelledAt)}
                  </Text>
                )}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Action Buttons ── */}
          {(isTeleconsult || isReschedulable || isCancellable || isCompleted) && (
            <AnimatedSection delay={500}>
              <View style={styles.actionsContainer}>
                {isTeleconsult && (
                  <Button
                    title="Join Video Call"
                    onPress={handleJoinVideo}
                    fullWidth
                    style={{ marginBottom: 10, borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="video-outline" size={18} color={colors.textInverse} />}
                  />
                )}
                {isReschedulable && (
                  <Button
                    title="Reschedule"
                    variant="outline"
                    onPress={() => setRescheduleOpen(true)}
                    fullWidth
                    style={{ marginBottom: 10, borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="calendar-edit" size={18} color={colors.primary} />}
                  />
                )}
                {isCancellable && (
                  <Button
                    title="Cancel Appointment"
                    variant="danger"
                    onPress={() => setCancelOpen(true)}
                    fullWidth
                    style={{ marginBottom: 10, borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="close-circle-outline" size={18} color="#fff" />}
                  />
                )}
                {isCompleted && (
                  <Button
                    title="Write a Review"
                    variant="outline"
                    onPress={() => (navigation as any).navigate('ProfileTab', { screen: 'Review', params: { appointmentId: appointment._id, doctorId: appointment.doctor._id } })}
                    fullWidth
                    style={{ borderRadius: r.full }}
                    leftIcon={<MaterialCommunityIcons name="star-outline" size={18} color={colors.primary} />}
                  />
                )}
              </View>
            </AnimatedSection>
          )}
        </View>
      </ScrollView>

      {/* ── Cancel BottomSheet ── */}
      <BottomSheet isOpen={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel Appointment">
        <Text variant="body" color={colors.textSecondary} style={{ marginBottom: 16 }}>
          Please select a reason for cancellation.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {CANCEL_REASONS.map((reason) => (
            <Chip
              key={reason}
              label={reason}
              selected={cancelReason === reason}
              onPress={() => setCancelReason(reason)}
            />
          ))}
        </View>
        {cancelReason === 'Other' && (
          <TextInput
            label="Details"
            placeholder="Please provide more details..."
            value={cancelDetails}
            onChangeText={setCancelDetails}
            multiline
            numberOfLines={3}
          />
        )}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Button
            title="Go Back"
            variant="ghost"
            onPress={() => setCancelOpen(false)}
            style={{ flex: 1, borderRadius: r.full }}
          />
          <Button
            title="Confirm Cancel"
            variant="danger"
            onPress={handleCancel}
            loading={actionLoading}
            disabled={cancelBtnDisabled}
            style={{ flex: 1, borderRadius: r.full }}
          />
        </View>
      </BottomSheet>

      {/* ── Reschedule BottomSheet ── */}
      <BottomSheet
        isOpen={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        title="Reschedule Appointment"
        enableDynamicSizing={false}
        snapPoints={['70%']}
      >
        <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 12 }}>
          Pick a new date and time for your appointment.
        </Text>

        <Text variant="label" style={{ marginBottom: 8 }}>Date</Text>
        <FlatList
          horizontal
          data={rescheduleDates}
          keyExtractor={(_, i) => i.toString()}
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16, maxHeight: 44 }}
          renderItem={({ item: d }) => (
            <Chip
              label={format(d, 'EEE d MMM')}
              selected={rescheduleDate !== null && format(rescheduleDate, 'yyyy-MM-dd') === format(d, 'yyyy-MM-dd')}
              onPress={() => setRescheduleDate(d)}
            />
          )}
        />

        <Text variant="label" style={{ marginBottom: 8 }}>Time</Text>
        <View style={styles.timeGrid}>
          {timeSlots.map((slot) => {
            const isSelected = rescheduleTime === slot;
            return (
              <TouchableOpacity
                key={slot}
                onPress={() => setRescheduleTime(slot)}
                style={[
                  styles.timeSlot,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.backgroundSecondary,
                    borderRadius: r.sm,
                  },
                ]}
              >
                <Text variant="caption" color={isSelected ? '#fff' : colors.textPrimary}>
                  {slot}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <Button
            title="Cancel"
            variant="ghost"
            onPress={() => setRescheduleOpen(false)}
            style={{ flex: 1, borderRadius: r.full }}
          />
          <Button
            title="Reschedule"
            onPress={handleReschedule}
            loading={rescheduling}
            disabled={!rescheduleDate || !rescheduleTime}
            style={{ flex: 1, borderRadius: r.full }}
          />
        </View>
      </BottomSheet>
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
  statusCard: {
    marginBottom: 16,
    borderRadius: 20,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 10,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attendanceResult: {
    borderLeftWidth: 4,
    borderRadius: 16,
  },
  tokenCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  waitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 8,
  },
  calledBanner: {
    borderRadius: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#16A34A',
  },
  calledIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenBadge: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginTop: 10,
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsContainer: {
    marginTop: 4,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeSlot: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
