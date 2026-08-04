import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity,
  FlatList, BackHandler, Dimensions, Animated,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Button, Card, Avatar, Chip,
  EmptyState, ErrorState, SearchBar, IconContainer, TextInput,
} from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { AvailabilityCalendar } from '../../components/booking/AvailabilityCalendar';
import { TimeSlotPicker } from '../../components/booking/TimeSlotPicker';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { clinicApi } from '../../api/clinic.api';
import { portalApi } from '../../api/portal.api';
import { usePatientStore, selectActivePatient } from '../../store/patient.store';
import { getSocket } from '../../api/socket';
import type {
  Department, Doctor, AppointmentType, BookAppointmentPayload, TimeSlot,
} from '../../types/models';
import type { PatientAppointmentStackParamList } from '../../types/navigation';

type RouteType = RouteProp<PatientAppointmentStackParamList, 'BookAppointment'>;

const STEPS = [
  { key: 'department', icon: 'hospital-building', label: 'Department' },
  { key: 'doctor', icon: 'doctor', label: 'Doctor' },
  { key: 'schedule', icon: 'calendar-clock', label: 'Schedule' },
  { key: 'confirm', icon: 'check-circle-outline', label: 'Confirm' },
] as const;

const APPOINTMENT_TYPES: Array<{ label: string; value: AppointmentType }> = [
  { label: 'Consultation', value: 'consultation' },
  { label: 'Follow Up', value: 'follow_up' },
  { label: 'Procedure', value: 'procedure' },
  { label: 'Teleconsult', value: 'teleconsult' },
];

const DEPT_ICONS: Record<string, string> = {
  dental: 'tooth-outline', orthodontic: 'tooth-outline',
  cardio: 'heart-pulse', heart: 'heart-pulse',
  ortho: 'bone', neuro: 'brain',
  derma: 'face-woman-shimmer', skin: 'face-woman-shimmer',
  eye: 'eye-outline', ophthal: 'eye-outline',
  ent: 'ear-hearing', pediatr: 'baby-face-outline',
  general: 'stethoscope', physio: 'human-handsup',
  radio: 'radiology-box-outline', lab: 'flask-outline',
  pharma: 'pill', surgery: 'medical-bag',
};

function getDeptIcon(name: string): string {
  const lower = name.toLowerCase();
  for (const [key, icon] of Object.entries(DEPT_ICONS)) {
    if (lower.includes(key)) return icon;
  }
  return 'medical-bag';
}

const SCREEN_W = Dimensions.get('window').width;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function BookAppointmentScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteType>();
  const activePatientId = usePatientStore((st) => st.activePatientId);
  const activePatient = usePatientStore(selectActivePatient);

  const [step, setStep] = useState(0);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const bookingSuccessRef = useRef(false);
  const successSubtitleRef = useRef('Your appointment has been booked successfully.');

  // Step transition animation
  const stepFade = useRef(new Animated.Value(1)).current;
  const stepSlide = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  const animateStepTransition = useCallback((newStep: number) => {
    const direction = newStep > step ? 1 : -1;
    Animated.parallel([
      Animated.timing(stepFade, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(stepSlide, { toValue: -30 * direction, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setStep(newStep);
      stepSlide.setValue(30 * direction);
      Animated.parallel([
        Animated.timing(stepFade, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(stepSlide, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    });
  }, [step, stepFade, stepSlide]);

  // Step 1 — Department
  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptLoading, setDeptLoading] = useState(true);
  const [deptError, setDeptError] = useState('');
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);

  // Step 2 — Doctor
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Step 3 — Schedule
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [slotsOnLeave, setSlotsOnLeave] = useState(false);
  const [slotsOffDay, setSlotsOffDay] = useState(false);
  const [slotLeaveReason, setSlotLeaveReason] = useState('');
  const [consultType, setConsultType] = useState<AppointmentType>('consultation');
  const [reason, setReason] = useState('');
  const [doctorPolicy, setDoctorPolicy] = useState<{
    slotDuration: number; bufferMinutes: number; minNoticeMinutes: number; maxAdvanceDays: number;
  } | null>(null);

  // Step 4
  const [submitting, setSubmitting] = useState(false);

  const DEPT_COLORS = useMemo(() => [
    { color: colors.primary, bg: colors.primaryLight },
    { color: colors.success, bg: colors.successLight },
    { color: colors.info, bg: colors.infoLight },
    { color: colors.warning, bg: colors.warningLight },
    { color: colors.error, bg: colors.errorLight },
  ], [colors]);

  // ── Fetch departments ──
  useEffect(() => {
    (async () => {
      try {
        setDeptLoading(true);
        const res = await clinicApi.listDepartments();
        setDepartments(res.data);
      } catch (err: any) {
        setDeptError(err.message || 'Failed to load departments');
      } finally {
        setDeptLoading(false);
      }
    })();
  }, []);

  // ── Pre-fill from route params ──
  useEffect(() => {
    if (route.params?.doctorId) {
      (async () => {
        try {
          setDocLoading(true);
          const res = await clinicApi.getDoctor(route.params!.doctorId!);
          const doc = res.data;
          setSelectedDoctor(doc);
          if (doc.department) {
            setSelectedDept({ _id: doc.department._id, name: doc.department.name } as Department);
          }
          setStep(2);
        } catch {
          // start from step 0
        } finally {
          setDocLoading(false);
        }
      })();
    }
  }, [route.params?.doctorId]);

  // ── Fetch doctors ──
  const fetchDoctors = useCallback(async (deptId: string) => {
    try {
      setDocLoading(true);
      setDocError('');
      const res = await clinicApi.listDoctors({ department: deptId });
      setDoctors(res.data);
    } catch (err: any) {
      setDocError(err.message || 'Failed to load doctors');
    } finally {
      setDocLoading(false);
    }
  }, []);

  // ── Fetch availability when date changes ──
  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return;
    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot(null);
    setSlotsError('');
    setSlotsOnLeave(false);
    setSlotsOffDay(false);
    setSlotLeaveReason('');
    portalApi.getDoctorAvailability(selectedDoctor._id, selectedDate, selectedDoctor.branch?._id)
      .then((res) => {
        if (cancelled) return;
        const d = res.data || res;
        setSlots((d as any).slots || []);
        setSlotsOnLeave(!!(d as any).isOnLeave);
        setSlotsOffDay(!!(d as any).isOffDay || !!(d as any).isOverrideDayOff || !!(d as any).isBranchClosed || !!(d as any).isBeyondMaxAdvance);
        setSlotLeaveReason((d as any).leaveReason || (d as any).reason || '');
        if ((d as any).bufferMinutes != null || (d as any).minNoticeMinutes != null) {
          setDoctorPolicy(prev => ({
            slotDuration: prev?.slotDuration ?? (d as any).slotDuration ?? 30,
            bufferMinutes: (d as any).bufferMinutes ?? prev?.bufferMinutes ?? 0,
            minNoticeMinutes: (d as any).minNoticeMinutes ?? prev?.minNoticeMinutes ?? 15,
            maxAdvanceDays: (d as any).maxAdvanceDays ?? prev?.maxAdvanceDays ?? 60,
          }));
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setSlots([]);
          setSlotsError(err?.message || 'Failed to load available slots');
        }
      })
      .finally(() => { if (!cancelled) setSlotsLoading(false); });
    return () => { cancelled = true; };
  }, [selectedDoctor, selectedDate]);

  // ── Availability summary fetcher ──
  const fetchSummary = useCallback(
    (month: number, year: number) => {
      if (!selectedDoctor) return Promise.resolve({ data: { dates: {}, doctorId: '', month, year, maxAdvanceDays: 60, minNoticeMinutes: 15 } });
      return portalApi.getDoctorAvailabilitySummary(selectedDoctor._id, month, year, selectedDoctor.branch?._id)
        .then((res: any) => {
          const d = res?.data || res;
          if (d.slotDuration || d.minNoticeMinutes) {
            setDoctorPolicy({
              slotDuration: d.slotDuration ?? 30,
              bufferMinutes: d.bufferMinutes ?? 0,
              minNoticeMinutes: d.minNoticeMinutes ?? 15,
              maxAdvanceDays: d.maxAdvanceDays ?? 60,
            });
          }
          return res;
        });
    },
    [selectedDoctor],
  );

  // ── Real-time socket sync ──
  useEffect(() => {
    if (step !== 2 || !selectedDoctor) return;
    const sock = getSocket();
    if (!sock) return;
    const handleUpdate = (payload: any) => {
      if (payload?.doctorId !== selectedDoctor._id) return;
      if (selectedDate && (!payload?.date || payload.date === selectedDate)) {
        setSlotsLoading(true);
        setSelectedSlot(null);
        portalApi.getDoctorAvailability(selectedDoctor._id, selectedDate, selectedDoctor.branch?._id)
          .then((res) => {
            const d = res.data || res;
            setSlots((d as any).slots || []);
            setSlotsOnLeave(!!(d as any).isOnLeave);
            setSlotsOffDay(!!(d as any).isOffDay || !!(d as any).isOverrideDayOff || !!(d as any).isBranchClosed || !!(d as any).isBeyondMaxAdvance);
            setSlotLeaveReason((d as any).leaveReason || (d as any).reason || '');
          })
          .catch(() => setSlots([]))
          .finally(() => setSlotsLoading(false));
      }
    };
    sock.on('availability:invalidated', handleUpdate);
    sock.on('appointment:update', handleUpdate);
    return () => {
      sock.off('availability:invalidated', handleUpdate);
      sock.off('appointment:update', handleUpdate);
    };
  }, [step, selectedDoctor, selectedDate]);

  // ── Filter doctors ──
  const filteredDoctors = useMemo(() => {
    if (!searchQuery.trim()) return doctors;
    const q = searchQuery.toLowerCase();
    return doctors.filter(
      (d) => d.name.toLowerCase().includes(q) || (d.specialization || '').toLowerCase().includes(q),
    );
  }, [doctors, searchQuery]);

  // ── Back handling ──
  const handleBack = useCallback(() => {
    if (step > 0) {
      animateStepTransition(step - 1);
    } else {
      navigation.goBack();
    }
  }, [step, animateStepTransition, navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 0) { animateStepTransition(step - 1); return true; }
      return false;
    });
    return () => sub.remove();
  }, [step, animateStepTransition]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove' as any, (e: any) => {
      if (bookingSuccessRef.current) return; // allow navigation after booking
      if (step > 0) { e.preventDefault(); animateStepTransition(step - 1); }
    });
    return unsubscribe;
  }, [navigation, step, animateStepTransition]);

  // ── Select handlers ──
  const handleSelectDept = (dept: Department) => {
    setSelectedDept(dept);
    setSelectedDoctor(null);
    setSearchQuery('');
    fetchDoctors(dept._id);
    animateStepTransition(1);
  };

  const handleSelectDoctor = (doc: Doctor) => {
    setSelectedDoctor(doc);
    animateStepTransition(2);
  };

  const handleContinueToConfirm = () => {
    if (!selectedDate || !selectedSlot) {
      Alert.alert('Missing Info', 'Please select a date and time slot.');
      return;
    }
    animateStepTransition(3);
  };

  const showSuccessAnimation = useCallback((subtitle?: string) => {
    bookingSuccessRef.current = true;
    setBookingSuccess(true);
    successSubtitleRef.current = subtitle || 'Your appointment has been booked successfully.';
    Animated.parallel([
      Animated.spring(successScale, { toValue: 1, speed: 8, bounciness: 12, useNativeDriver: true }),
      Animated.timing(successOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start(() => {
      setTimeout(() => navigation.goBack(), 2500);
    });
  }, [navigation, successScale, successOpacity]);

  // ── Submit ──
  const handleConfirm = async () => {
    if (!activePatientId) {
      Alert.alert('Error', 'No patient profile selected.');
      return;
    }
    if (!selectedDoctor) return;
    setSubmitting(true);
    try {
      const scheduledAt = selectedSlot?.startTime || '';
      if (!scheduledAt) {
        Alert.alert('Error', 'Selected slot is missing time information. Please select a different slot.');
        setSubmitting(false);
        return;
      }
      const fee = selectedDoctor.consultationFee;
      const payload: BookAppointmentPayload = {
        doctor: selectedDoctor._id,
        scheduledAt,
        duration: doctorPolicy?.slotDuration || 30,
        type: consultType,
        reason: reason.trim() || undefined,
        branch: selectedDoctor.branch?._id,
        source: 'portal',
        consultationFee: fee && fee > 0 ? fee : undefined,
      };
      const bookRes = await portalApi.bookAppointment(activePatientId, payload);
      const appointment = bookRes?.data;
      const paymentOrder = appointment?.paymentOrder;

      if (paymentOrder?.orderId) {
        try {
          const { openPaymentCheckout } = require('../../services/razorpay.service');
          const rzResult = await openPaymentCheckout({
            orderId: paymentOrder.orderId,
            amount: paymentOrder.amount,
            currency: paymentOrder.currency || 'INR',
            description: `Appointment - ${consultType}`,
            prefill: {
              name: activePatient?.name || '',
              email: activePatient?.email || '',
              contact: activePatient?.phone || '',
            },
          });
          await portalApi.verifyAppointmentPayment({
            razorpay_order_id: rzResult.razorpay_order_id,
            razorpay_payment_id: rzResult.razorpay_payment_id,
            razorpay_signature: rzResult.razorpay_signature,
            appointmentId: appointment._id || appointment.id,
            patientId: activePatientId,
          });
          showSuccessAnimation('Appointment booked and payment completed.');
        } catch (payErr: any) {
          // Booking succeeded but payment was cancelled/failed — inform user
          const wasCancelled = payErr?.code === 2;
          showSuccessAnimation(
            wasCancelled
              ? 'Appointment booked. You can pay later from Payments.'
              : 'Appointment booked but payment failed. You can pay later from Payments.',
          );
        }
      } else {
        showSuccessAnimation();
      }
    } catch (err: any) {
      Alert.alert('Booking Failed', err.message || 'Could not book appointment. Please try a different time.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Step Indicator ──
  const StepIndicator = () => (
    <View style={[styles.stepRow, { backgroundColor: colors.surface }]}>
      {STEPS.map((s, i) => {
        const isActive = i === step;
        const isCompleted = i < step;
        const bg = isCompleted ? colors.success : isActive ? colors.primary : colors.backgroundTertiary;
        const iconColor = isCompleted || isActive ? '#ffffff' : colors.textTertiary;
        return (
          <React.Fragment key={s.key}>
            {i > 0 && (
              <View style={[styles.stepLine, { backgroundColor: i <= step ? colors.primary : colors.border }]} />
            )}
            <View style={{ alignItems: 'center' }}>
              <View style={[styles.stepCircle, { backgroundColor: bg }]}>
                <MaterialCommunityIcons name={isCompleted ? 'check' : s.icon} size={16} color={iconColor} />
              </View>
              <Text variant="caption" color={isActive ? colors.primary : colors.textTertiary} style={{ marginTop: 4 }}>
                {s.label}
              </Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );

  // ── Step 1: Department ──
  const renderDepartmentStep = () => {
    if (deptLoading) return <ListSkeleton count={6} showFilters={false} />;
    if (deptError) return (
      <ErrorState error={deptError} onRetry={() => {
        setDeptError('');
        setDeptLoading(true);
        clinicApi.listDepartments().then(res => setDepartments(res.data)).catch(e => setDeptError(e.message)).finally(() => setDeptLoading(false));
      }} />
    );
    if (departments.length === 0) return <EmptyState title="No Departments" description="No departments available at this time." />;

    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <AnimatedSection delay={0}>
          <Text variant="h3" style={styles.stepTitle}>Select Department</Text>
          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 20, paddingHorizontal: 20 }}>
            Choose the department for your appointment
          </Text>
        </AnimatedSection>
        <AnimatedSection delay={100}>
          <View style={styles.gridContainer}>
            {departments.map((dept, idx) => {
              const scheme = DEPT_COLORS[idx % DEPT_COLORS.length];
              return (
                <Card
                  key={dept._id}
                  variant="elevated"
                  onPress={() => handleSelectDept(dept)}
                  style={{ ...styles.deptCard, width: (SCREEN_W - 60) / 2 }}
                >
                  <IconContainer icon={getDeptIcon(dept.name)} color={scheme.color} bgColor={scheme.bg} size="lg" />
                  <Text variant="label" style={{ marginTop: 12, textAlign: 'center' }} numberOfLines={2}>
                    {dept.name}
                  </Text>
                  {dept.description && (
                    <Text variant="caption" color={colors.textTertiary} numberOfLines={2} style={{ marginTop: 4, textAlign: 'center' }}>
                      {dept.description}
                    </Text>
                  )}
                </Card>
              );
            })}
          </View>
        </AnimatedSection>
      </ScrollView>
    );
  };

  // ── Step 2: Doctor ──
  const renderDoctorStep = () => {
    if (docLoading) return <ListSkeleton count={5} showFilters />;
    if (docError) return <ErrorState error={docError} onRetry={() => selectedDept && fetchDoctors(selectedDept._id)} />;

    return (
      <View style={{ flex: 1 }}>
        <AnimatedSection delay={0}>
          <Text variant="h3" style={styles.stepTitle}>Select Doctor</Text>
          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 16, paddingHorizontal: 20 }}>
            {selectedDept?.name} doctors available
          </Text>
          <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
            <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search doctors..." />
          </View>
        </AnimatedSection>

        <FlatList
          data={filteredDoctors}
          keyExtractor={(item) => item._id}
          contentContainerStyle={filteredDoctors.length === 0 ? { flex: 1 } : { paddingHorizontal: 20, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: doc }) => (
            <Card variant="elevated" onPress={() => handleSelectDoctor(doc)} style={styles.doctorCard}>
              <View style={styles.doctorRow}>
                <Avatar name={doc.name} source={doc.avatar} size="lg" />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text variant="h4" numberOfLines={1}>{doc.name}</Text>
                  {doc.specialization && (
                    <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 2 }}>
                      {doc.specialization}
                    </Text>
                  )}
                  {doc.department && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      {doc.department.name}
                    </Text>
                  )}
                </View>
                {doc.consultationFee != null && (
                  <View style={[styles.feeBadge, { backgroundColor: colors.successLight, borderRadius: r.full }]}>
                    <Text variant="labelSmall" color={colors.success}>Rs. {doc.consultationFee}</Text>
                  </View>
                )}
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No Doctors Found"
              description={searchQuery ? 'Try a different search term' : 'No doctors available in this department'}
            />
          }
        />
      </View>
    );
  };

  // ── Step 3: Schedule ──
  const renderScheduleStep = () => {
    const p = doctorPolicy || { slotDuration: 30, bufferMinutes: 0, minNoticeMinutes: 15, maxAdvanceDays: 60 };
    const noticeLabel = p.minNoticeMinutes >= 1440
      ? `${Math.round(p.minNoticeMinutes / 1440)}d advance notice`
      : p.minNoticeMinutes >= 60
        ? `${Math.round(p.minNoticeMinutes / 60)}h advance notice`
        : `${p.minNoticeMinutes}m advance notice`;

    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <AnimatedSection delay={0}>
          <Text variant="h3" style={styles.stepTitle}>Schedule</Text>
          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 16, paddingHorizontal: 20 }}>
            Pick a date, time, and consultation type
          </Text>
        </AnimatedSection>

        {/* Booking Policy */}
        <AnimatedSection delay={100}>
          <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
            <View style={[styles.policyBox, { backgroundColor: colors.infoLight, borderColor: colors.info, borderRadius: r.lg }]}>
              <View style={styles.policyHeader}>
                <MaterialCommunityIcons name="information-outline" size={16} color={colors.info} />
                <Text variant="labelSmall" color={colors.info} style={{ marginLeft: 6 }}>Booking Policy</Text>
              </View>
              <View style={styles.policyGrid}>
                <View style={styles.policyItem}>
                  <MaterialCommunityIcons name="timer-outline" size={14} color={colors.info} />
                  <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>{p.slotDuration} min per slot</Text>
                </View>
                <View style={styles.policyItem}>
                  <MaterialCommunityIcons name="clock-alert-outline" size={14} color={colors.info} />
                  <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>{noticeLabel}</Text>
                </View>
                {p.bufferMinutes > 0 && (
                  <View style={styles.policyItem}>
                    <MaterialCommunityIcons name="timer-sand" size={14} color={colors.info} />
                    <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>{p.bufferMinutes} min gap</Text>
                  </View>
                )}
                <View style={styles.policyItem}>
                  <MaterialCommunityIcons name="calendar-range" size={14} color={colors.info} />
                  <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 6 }}>Book up to {p.maxAdvanceDays}d ahead</Text>
                </View>
              </View>
              <View style={[styles.policyFooter, { borderTopColor: colors.info + '30' }]}>
                <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10 }}>
                  Grayed-out dates or slots are outside the booking window.
                </Text>
              </View>
            </View>
          </View>
        </AnimatedSection>

        {/* Availability Calendar */}
        <AnimatedSection delay={200}>
          <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
            <AvailabilityCalendar
              fetchSummary={fetchSummary}
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
              compact
            />
          </View>
        </AnimatedSection>

        {/* Time Slots */}
        {selectedDate ? (
          <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
            <Text variant="label" style={{ marginBottom: 10 }}>Time Slot</Text>
            {slotsError ? (
              <ErrorState error={slotsError} onRetry={() => {
                setSlotsError('');
                setSlotsLoading(true);
                setSelectedSlot(null);
                portalApi.getDoctorAvailability(selectedDoctor!._id, selectedDate, selectedDoctor!.branch?._id)
                  .then((res) => {
                    const d = res.data || res;
                    setSlots((d as any).slots || []);
                  })
                  .catch((err: any) => setSlotsError(err?.message || 'Failed to load slots'))
                  .finally(() => setSlotsLoading(false));
              }} />
            ) : (
              <TimeSlotPicker
                slots={slots}
                selectedSlot={selectedSlot}
                onSlotSelect={setSelectedSlot}
                loading={slotsLoading}
                isOnLeave={slotsOnLeave}
                isOffDay={slotsOffDay}
                leaveReason={slotLeaveReason}
                compact
              />
            )}
          </View>
        ) : null}

        {/* Consultation Type */}
        <AnimatedSection delay={300}>
          <Text variant="label" style={{ paddingHorizontal: 20, marginBottom: 10, marginTop: 8 }}>
            Consultation Type
          </Text>
          <View style={styles.chipRow}>
            {APPOINTMENT_TYPES.map((at) => (
              <Chip key={at.value} label={at.label} selected={consultType === at.value} onPress={() => setConsultType(at.value)} />
            ))}
          </View>
        </AnimatedSection>

        {/* Reason */}
        <AnimatedSection delay={400}>
          <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
            <TextInput
              label="Reason (Optional)"
              placeholder="Describe your reason for visiting..."
              value={reason}
              onChangeText={setReason}
              multiline
              numberOfLines={3}
              style={{ height: 90 }}
            />
          </View>
        </AnimatedSection>

        {/* Continue */}
        <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
          <Button
            title="Continue"
            onPress={handleContinueToConfirm}
            disabled={!selectedDate || !selectedSlot}
            fullWidth
            style={{ borderRadius: r.full }}
            leftIcon={<MaterialCommunityIcons name="arrow-right" size={18} color="#fff" />}
          />
        </View>
      </ScrollView>
    );
  };

  // ── Step 4: Confirm ──
  const renderConfirmStep = () => {
    let formattedDate = selectedDate;
    if (selectedDate) {
      try {
        const d = new Date(selectedDate + 'T00:00:00');
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        formattedDate = `${dayNames[d.getDay()]}, ${d.getDate()} ${monthNames[d.getMonth()]}`;
      } catch { /* fallback to raw date */ }
    }
    let displayTime = selectedSlot?.display || selectedSlot?.time || '';
    if (!displayTime && selectedSlot?.startTime) {
      // Fallback: extract HH:mm from ISO startTime
      const d = new Date(selectedSlot.startTime);
      if (!isNaN(d.getTime())) {
        const h = d.getHours();
        const m = String(d.getMinutes()).padStart(2, '0');
        const ampm = h >= 12 ? 'PM' : 'AM';
        const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
        displayTime = `${h12}:${m} ${ampm}`;
      }
    }

    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <AnimatedSection delay={0}>
          <Text variant="h3" style={{ marginBottom: 4, marginTop: 8 }}>Review & Confirm</Text>
          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginBottom: 20 }}>
            Please review your appointment details
          </Text>
        </AnimatedSection>

        <AnimatedSection delay={100}>
          <Card variant="elevated" style={{ borderRadius: r.xl, marginBottom: 16 }}>
            <ConfirmRow icon="hospital-building" label="Department" value={selectedDept?.name || '-'} iconColor={colors.primary} iconBg={colors.primaryLight} />

            <View style={styles.confirmDoctorRow}>
              <IconContainer icon="doctor" color={colors.info} bgColor={colors.infoLight} size="sm" />
              <Text variant="bodySmall" color={colors.textTertiary} style={{ marginLeft: 12, flex: 1 }}>Doctor</Text>
            </View>
            <View style={styles.doctorSummary}>
              <Avatar name={selectedDoctor?.name || ''} source={selectedDoctor?.avatar} size="md" />
              <View style={{ marginLeft: 12 }}>
                <Text variant="label">{selectedDoctor?.name}</Text>
                {selectedDoctor?.specialization && (
                  <Text variant="caption" color={colors.textSecondary}>{selectedDoctor.specialization}</Text>
                )}
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <ConfirmRow icon="calendar" label="Date" value={formattedDate} iconColor={colors.success} iconBg={colors.successLight} />
            <ConfirmRow icon="clock-outline" label="Time" value={displayTime} iconColor={colors.warning} iconBg={colors.warningLight} />

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <ConfirmRow
              icon="stethoscope"
              label="Type"
              value={APPOINTMENT_TYPES.find((t) => t.value === consultType)?.label || consultType}
              iconColor={colors.info}
              iconBg={colors.infoLight}
            />

            {reason.trim() && (
              <ConfirmRow icon="text-box-outline" label="Reason" value={reason.trim()} iconColor={colors.textSecondary} iconBg={colors.backgroundTertiary} />
            )}

            {selectedDoctor?.consultationFee != null && (
              <>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <ConfirmRow icon="cash" label="Consultation Fee" value={`Rs. ${selectedDoctor.consultationFee}`} iconColor={colors.success} iconBg={colors.successLight} />
              </>
            )}
          </Card>
        </AnimatedSection>

        <AnimatedSection delay={200}>
          <Button
            title="Confirm Booking"
            onPress={handleConfirm}
            loading={submitting}
            disabled={submitting}
            fullWidth
            style={{ borderRadius: r.full, marginTop: 8 }}
            leftIcon={!submitting ? <MaterialCommunityIcons name="check-circle-outline" size={20} color="#fff" /> : undefined}
          />
        </AnimatedSection>
      </ScrollView>
    );
  };

  const stepContent = [renderDepartmentStep, renderDoctorStep, renderScheduleStep, renderConfirmStep];

  // ── Success Overlay ──
  if (bookingSuccess) {
    return (
      <SafeScreen noPadding>
        <View style={styles.successOverlay}>
          <Animated.View style={[styles.successCircle, { backgroundColor: colors.success, transform: [{ scale: successScale }], opacity: successOpacity }]}>
            <MaterialCommunityIcons name="check" size={56} color="#fff" />
          </Animated.View>
          <Animated.View style={{ opacity: successOpacity, alignItems: 'center', marginTop: 24 }}>
            <Text variant="h2">Booked!</Text>
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center', paddingHorizontal: 40 }}>
              {successSubtitleRef.current}
            </Text>
          </Animated.View>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Book Appointment</Text>
        </View>
      </GradientHeader>

      <StepIndicator />

      <Animated.View style={{ flex: 1, opacity: stepFade, transform: [{ translateX: stepSlide }] }}>
        {stepContent[step]()}
      </Animated.View>
    </SafeScreen>
  );
}

/* ── Helper ── */

function ConfirmRow({ icon, label, value, iconColor, iconBg }: {
  icon: string; label: string; value: string; iconColor: string; iconBg: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.confirmRow}>
      <IconContainer icon={icon} color={iconColor} bgColor={iconBg} size="sm" />
      <Text variant="bodySmall" color={colors.textTertiary} style={{ marginLeft: 12, width: 100 }}>{label}</Text>
      <Text variant="label" style={{ flex: 1, textAlign: 'right' }} numberOfLines={2}>{value}</Text>
    </View>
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
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    height: 2,
    flex: 1,
    marginHorizontal: 4,
    marginBottom: 18,
  },
  stepTitle: {
    paddingHorizontal: 20,
    marginBottom: 4,
    marginTop: 8,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  deptCard: {
    alignItems: 'center',
    marginBottom: 16,
    borderRadius: 20,
  },
  doctorCard: {
    marginBottom: 12,
    borderRadius: 20,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 8,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  confirmDoctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  doctorSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 48,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  successOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  policyBox: {
    borderWidth: 1,
    padding: 14,
  },
  policyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  policyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  policyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 6,
  },
  policyFooter: {
    borderTopWidth: 1,
    marginTop: 8,
    paddingTop: 8,
  },
});
