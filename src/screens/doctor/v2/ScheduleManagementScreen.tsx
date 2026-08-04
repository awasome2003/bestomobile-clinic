import React, { useState, useEffect, useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity,
  TextInput as RNTextInput, Switch, Linking, Platform,
} from 'react-native';
import ReAnimated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import DatePicker from 'react-native-date-picker';
import Clipboard from '@react-native-clipboard/clipboard';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format, parse } from 'date-fns';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Button, Card, TabBar, Spinner, EmptyState, Chip } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { useAuthStore } from '../../../store/auth.store';
import { doctorApi } from '../../../api/doctor.api';
import { clinicApi } from '../../../api/clinic.api';
import type { DaySchedule, DoctorSchedule, ScheduleOverride, DoctorLeave, Branch } from '../../../types/models';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};
const DAY_FULL_LABELS: Record<string, string> = {
  monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday',
  friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday',
};
const LEAVE_TYPES = ['planned', 'sick', 'personal', 'conference', 'other'] as const;
const OVERRIDE_TYPES = ['day_off', 'custom_hours', 'extra_day'] as const;
const OVERRIDE_LABELS: Record<string, string> = {
  day_off: 'Day Off', custom_hours: 'Custom Hours', extra_day: 'Extra Day',
};

function deriveSlotsFromLegacy(day: DaySchedule): { startTime: string; endTime: string; label?: string }[] {
  if (!day.isWorking) return [];
  if (day.breakStart && day.breakEnd) {
    return [
      { startTime: day.startTime, endTime: day.breakStart, label: 'Morning' },
      { startTime: day.breakEnd, endTime: day.endTime, label: 'Afternoon' },
    ];
  }
  return [{ startTime: day.startTime, endTime: day.endTime }];
}

function getSlotsForDay(day: DaySchedule): { startTime: string; endTime: string; label?: string }[] {
  if (!day.isWorking) return [];
  const slots = (day as any).slots;
  if (Array.isArray(slots) && slots.length > 0) return slots;
  return deriveSlotsFromLegacy(day);
}

function computeDuration(start: string, end: string): string {
  try {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const totalMin = (eh * 60 + em) - (sh * 60 + sm);
    if (totalMin <= 0) return '';
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h`;
    return `${mins}m`;
  } catch { return ''; }
}

function formatDateRange(start: string, end: string): string {
  try {
    const s = new Date(start);
    const e = new Date(end);
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    return `${s.toLocaleDateString('en-US', opts)} - ${e.toLocaleDateString('en-US', opts)}`;
  } catch { return `${start} - ${end}`; }
}

function formatDateShort(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch { return dateStr; }
}

function getCurrentDay(): string {
  const dayIndex = new Date().getDay();
  const mapped = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  return mapped[dayIndex];
}

function getDefaultWeekly(): DaySchedule[] {
  return DAYS.map((day) => ({
    day,
    isWorking: !['saturday', 'sunday'].includes(day),
    startTime: '09:00',
    endTime: '17:00',
    breakStart: '13:00',
    breakEnd: '14:00',
  }));
}

export function ScheduleManagementScreen() {
  const { colors, spacing: s, radius: r } = useTheme();
  const user = useAuthStore((st) => st.user);
  const doctorId = user?._id || '';
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const [activeTab, setActiveTab] = useState(0);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');

  // Schedule
  const [schedule, setSchedule] = useState<DoctorSchedule | null>(null);
  const [weeklySchedule, setWeeklySchedule] = useState<DaySchedule[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string>(getCurrentDay());

  // Overrides
  const [overrides, setOverrides] = useState<ScheduleOverride[]>([]);
  const [overridesLoading, setOverridesLoading] = useState(true);
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideType, setOverrideType] = useState<typeof OVERRIDE_TYPES[number]>('day_off');
  const [overrideStartTime, setOverrideStartTime] = useState('');
  const [overrideEndTime, setOverrideEndTime] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideSubmitting, setOverrideSubmitting] = useState(false);

  // Holidays
  const [holidays, setHolidays] = useState<any[]>([]);
  const [holidaysLoading, setHolidaysLoading] = useState(true);

  // Leaves
  const [leaves, setLeaves] = useState<DoctorLeave[]>([]);
  const [leavesLoading, setLeavesLoading] = useState(true);
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveType, setLeaveType] = useState<typeof LEAVE_TYPES[number]>('planned');
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<string>('');

  // Date/Time Picker visibility
  const [showOverrideDatePicker, setShowOverrideDatePicker] = useState(false);
  const [showOverrideStartPicker, setShowOverrideStartPicker] = useState(false);
  const [showOverrideEndPicker, setShowOverrideEndPicker] = useState(false);
  const [showLeaveStartPicker, setShowLeaveStartPicker] = useState(false);
  const [showLeaveEndPicker, setShowLeaveEndPicker] = useState(false);

  // Calendar Feed
  const [feed, setFeed] = useState<any>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedAction, setFeedAction] = useState('');
  const [showPatientNames, setShowPatientNames] = useState(false);

  // Init
  useEffect(() => {
    clinicApi.listBranches().then((res) => {
      const b = res.data || [];
      setBranches(b);
      if (b.length > 0) {
        const userBranch = user?.branch;
        const defaultBranch = userBranch ? String(userBranch) : b[0]._id;
        setSelectedBranch(defaultBranch);
      }
    }).catch(() => {});
  }, [user?.branch]);

  const fetchSchedule = useCallback(async () => {
    if (!doctorId) return;
    setScheduleLoading(true);
    try {
      const res = await doctorApi.getSchedule(doctorId, selectedBranch || undefined);
      const schedules = res.data || [];
      const sched = schedules.length > 0 ? schedules[0] : null;
      setSchedule(sched);
      setWeeklySchedule(sched ? sched.weeklySchedule || getDefaultWeekly() : getDefaultWeekly());
    } catch { setWeeklySchedule(getDefaultWeekly()); }
    finally { setScheduleLoading(false); }
  }, [doctorId, selectedBranch]);

  useEffect(() => { if (selectedBranch || branches.length === 0) fetchSchedule(); }, [fetchSchedule, selectedBranch, branches.length]);

  const fetchOverrides = useCallback(async () => {
    setOverridesLoading(true);
    try {
      const res = await doctorApi.getOwnOverrides({ limit: 50 });
      const items = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
      setOverrides(items);
    } catch { setOverrides([]); }
    finally { setOverridesLoading(false); }
  }, []);
  useEffect(() => { fetchOverrides(); }, [fetchOverrides]);

  const fetchHolidays = useCallback(async () => {
    setHolidaysLoading(true);
    try {
      const res = await doctorApi.getHolidays({ limit: 100 });
      const items = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
      setHolidays(items);
    } catch { setHolidays([]); }
    finally { setHolidaysLoading(false); }
  }, []);
  useEffect(() => { fetchHolidays(); }, [fetchHolidays]);

  const fetchLeaves = useCallback(async () => {
    if (!doctorId) return;
    setLeavesLoading(true);
    try { const res = await doctorApi.getLeaves(doctorId); setLeaves(res.data || []); }
    catch { setLeaves([]); }
    finally { setLeavesLoading(false); }
  }, [doctorId]);
  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const fetchFeed = useCallback(async () => {
    setFeedLoading(true);
    try {
      const res = await doctorApi.listCalendarFeeds();
      const feeds = res.data || [];
      const arr = Array.isArray(feeds) ? feeds : [];
      if (arr.length > 0) { setFeed(arr[0]); setShowPatientNames(!!arr[0].showPatientNames); }
      else { setFeed(null); }
    } catch { setFeed(null); }
    finally { setFeedLoading(false); }
  }, []);
  useEffect(() => { fetchFeed(); }, [fetchFeed]);

  // Override handlers
  const handleAddOverride = async () => {
    if (!overrideDate) { Alert.alert('Date Required', 'Please pick a date for this change.'); return; }
    if (overrideType !== 'day_off' && (!overrideStartTime || !overrideEndTime)) { Alert.alert('Times Required', 'Please pick a start and end time.'); return; }
    if (!selectedBranch) { Alert.alert('Branch Required', 'No branch is assigned. Please contact your clinic admin.'); return; }
    setOverrideSubmitting(true);
    try {
      const body: any = { date: overrideDate, type: overrideType, branch: selectedBranch, reason: overrideReason.trim() || undefined };
      if (overrideType !== 'day_off') body.slots = [{ startTime: overrideStartTime, endTime: overrideEndTime }];
      await doctorApi.createOwnOverride(body);
      setOverrideDate(''); setOverrideStartTime(''); setOverrideEndTime(''); setOverrideReason('');
      fetchOverrides();
    } catch (err: any) { Alert.alert('Error', err.message || 'Could not save this change.'); }
    finally { setOverrideSubmitting(false); }
  };

  const handleDeleteOverride = (overrideId: string) => {
    Alert.alert('Remove Schedule Change', 'This will remove your schedule change and the regular schedule will apply.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try { await doctorApi.deleteOwnOverride(overrideId); fetchOverrides(); }
        catch (err: any) { Alert.alert('Error', err.message || 'Could not remove this change.'); }
      }},
    ]);
  };

  // Leave handlers
  const handleAddLeave = async () => {
    if (!leaveStart || !leaveEnd) { Alert.alert('Dates Required', 'Please pick a start and end date for your leave.'); return; }
    setLeaveSubmitting(true);
    try {
      await doctorApi.createLeave(doctorId, { startDate: leaveStart, endDate: leaveEnd, reason: leaveReason.trim() || undefined, leaveType });
      setLeaveStart(''); setLeaveEnd(''); setLeaveReason('');
      fetchLeaves();
    } catch (err: any) { Alert.alert('Error', err.message || 'Could not submit your leave request.'); }
    finally { setLeaveSubmitting(false); }
  };

  const handleDeleteLeave = (leaveId: string) => {
    Alert.alert('Cancel Leave', 'Are you sure you want to cancel this leave request?', [
      { text: 'No', style: 'cancel' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: async () => {
        try { await doctorApi.deleteLeave(doctorId, leaveId); fetchLeaves(); }
        catch (err: any) { Alert.alert('Error', err.message || 'Could not cancel this leave.'); }
      }},
    ]);
  };

  // Calendar feed handlers
  const handleGenerateFeed = async () => {
    setFeedAction('generating');
    try { const res = await doctorApi.generateCalendarFeed({ showPatientNames }); setFeed(res.data || res); }
    catch (err: any) { Alert.alert('Error', err.message || 'Failed to generate feed.'); }
    finally { setFeedAction(''); }
  };

  const handleCopyFeedUrl = () => {
    if (!feed?.feedUrl) return;
    Clipboard.setString(feed.feedUrl);
    Alert.alert('Copied', 'Feed URL copied to clipboard.');
  };

  const handleOpenInCalendar = () => {
    if (!feed?.feedUrl) return;
    const webcalUrl = feed.feedUrl.replace(/^https?:\/\//, 'webcal://');
    Linking.openURL(webcalUrl).catch(() => {
      Linking.openURL(feed.feedUrl).catch(() => { Alert.alert('Error', 'Could not open calendar app.'); });
    });
  };

  const handleToggleFeedEnabled = async () => {
    if (!feed) return;
    try { const res = await doctorApi.updateCalendarFeed(feed._id || feed.id, { isEnabled: !feed.isEnabled }); setFeed(res.data || res); }
    catch (err: any) { Alert.alert('Error', err.message || 'Failed to update feed.'); }
  };

  const handleTogglePatientNames = async (value: boolean) => {
    if (!feed) return;
    setShowPatientNames(value);
    try { const res = await doctorApi.updateCalendarFeed(feed._id || feed.id, { showPatientNames: value }); setFeed(res.data || res); }
    catch (err: any) { setShowPatientNames(!value); Alert.alert('Error', err.message || 'Failed to update feed.'); }
  };

  const handleRegenerateFeed = () => {
    Alert.alert('Generate New Link', 'This will create a new sharing link. Anyone using the old link will no longer see your schedule.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', onPress: async () => {
        setFeedAction('regenerating');
        try { const res = await doctorApi.regenerateCalendarFeed(feed._id || feed.id); setFeed(res.data || res); }
        catch (err: any) { Alert.alert('Error', err.message || 'Could not generate a new link.'); }
        finally { setFeedAction(''); }
      }},
    ]);
  };

  const handleRevokeFeed = () => {
    Alert.alert('Stop Sharing', 'This will permanently stop sharing your schedule. Anyone with the link will no longer see your calendar.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Stop Sharing', style: 'destructive', onPress: async () => {
        setFeedAction('revoking');
        try { await doctorApi.revokeCalendarFeed(feed._id || feed.id); setFeed(null); }
        catch (err: any) { Alert.alert('Error', err.message || 'Could not stop sharing.'); }
        finally { setFeedAction(''); }
      }},
    ]);
  };

  // ========================
  // Schedule Tab
  // ========================
  const renderScheduleTab = () => {
    if (scheduleLoading) return <View style={{ paddingTop: 40 }}><Spinner /></View>;

    const selectedDayData = weeklySchedule.find((d) => d.day === selectedDay);
    const slots = selectedDayData ? getSlotsForDay(selectedDayData) : [];
    const todayStr = new Date().toISOString().slice(0, 10);

    return (
      <ReAnimated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {branches.length > 0 && (
          <View style={[styles.branchInfo, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginBottom: s.md }]}>
            <MaterialCommunityIcons name="hospital-building" size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <View style={{ flex: 1 }}>
              <Text variant="caption" color={colors.textTertiary}>Your Branch</Text>
              <Text variant="label" color={colors.textPrimary}>
                {branches.find((br) => br._id === selectedBranch)?.name || 'Not assigned'}
              </Text>
            </View>
            {branches.length > 1 && (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {branches.filter((br) => br._id !== selectedBranch).map((br) => (
                  <TouchableOpacity key={br._id} onPress={() => setSelectedBranch(br._id)} style={[styles.branchChip, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: r.sm }]}>
                    <Text variant="caption" color={colors.textSecondary}>{br.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        <Text variant="label" style={{ marginBottom: 8 }}>Weekly Schedule</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: s.md }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {DAYS.map((day) => {
              const dayData = weeklySchedule.find((d) => d.day === day);
              const isOff = !dayData?.isWorking;
              return (
                <Chip key={day} label={DAY_LABELS[day]} selected={selectedDay === day} onPress={() => setSelectedDay(day)}
                  style={isOff && selectedDay !== day ? { opacity: 0.5 } : undefined} />
              );
            })}
          </View>
        </ScrollView>

        {/* Selected day detail */}
        <Card style={{ padding: 16, marginBottom: s.md }}>
          <View style={styles.detailHeader}>
            <MaterialCommunityIcons name={selectedDayData?.isWorking ? 'calendar-check' : 'calendar-remove'} size={22}
              color={selectedDayData?.isWorking ? colors.success : colors.textDisabled} />
            <Text variant="label" style={{ marginLeft: 8, flex: 1 }}>{DAY_FULL_LABELS[selectedDay] || selectedDay}</Text>
            <View style={[styles.statusBadge, { backgroundColor: selectedDayData?.isWorking ? colors.successLight : colors.backgroundTertiary, borderRadius: r.full }]}>
              <Text variant="caption" color={selectedDayData?.isWorking ? colors.success : colors.textTertiary}>
                {selectedDayData?.isWorking ? 'Working' : 'Day Off'}
              </Text>
            </View>
          </View>
          {selectedDayData?.isWorking && slots.length > 0 ? (
            <View style={{ marginTop: 12 }}>
              {slots.map((slot, idx) => (
                <View key={idx} style={[styles.slotRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginBottom: idx < slots.length - 1 ? 8 : 0 }]}>
                  <MaterialCommunityIcons name="clock-outline" size={18} color={colors.primary} style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    {slot.label && <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>{slot.label}</Text>}
                    <Text variant="label">{slot.startTime} - {slot.endTime}</Text>
                  </View>
                  <Text variant="caption" color={colors.textTertiary}>{computeDuration(slot.startTime, slot.endTime)}</Text>
                </View>
              ))}
            </View>
          ) : !selectedDayData?.isWorking ? (
            <View style={[styles.dayOffBox, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <MaterialCommunityIcons name="beach" size={28} color={colors.textDisabled} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>No consultations scheduled</Text>
            </View>
          ) : null}
        </Card>

        {/* Week overview */}
        <Card style={{ padding: 16, marginBottom: s.md }}>
          <Text variant="label" style={{ marginBottom: 10 }}>Week Overview</Text>
          {weeklySchedule.map((day) => {
            const daySlots = getSlotsForDay(day);
            return (
              <View key={day.day} style={styles.weekRow}>
                <Text variant="caption" color={day.isWorking ? colors.textPrimary : colors.textDisabled} style={{ width: 40 }}>{DAY_LABELS[day.day]}</Text>
                {day.isWorking ? (
                  <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {daySlots.map((slot, idx) => (
                      <View key={idx} style={[styles.miniSlot, { backgroundColor: colors.primaryLight, borderRadius: r.sm }]}>
                        <Text variant="caption" color={colors.primary}>{slot.startTime}-{slot.endTime}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text variant="caption" color={colors.textDisabled} style={{ flex: 1 }}>Day Off</Text>
                )}
              </View>
            );
          })}
        </Card>

        {/* Booking Policies */}
        {schedule && (
          <Card style={{ padding: 16, marginBottom: s.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.primary} />
              <Text variant="label" style={{ marginLeft: 8 }}>Appointment Settings</Text>
            </View>
            <PolicyRow icon="timer-sand" label="Gap between appointments" value={`${schedule.bufferMinutes ?? 5} min`} />
            <PolicyRow icon="clock-alert-outline" label="Minimum notice required" value={`${schedule.minNoticeMinutes ?? 60} min`} />
            <PolicyRow icon="calendar-range" label="Max advance booking" value={`${schedule.maxAdvanceDays ?? 30} days`} />
            <PolicyRow icon="clock-fast" label="Appointment length" value={`${schedule.slotDuration ?? 30} min`} />
          </Card>
        )}

        <View style={[styles.adminNote, { backgroundColor: colors.infoLight, borderRadius: r.md }]}>
          <MaterialCommunityIcons name="information-outline" size={18} color={colors.info} />
          <Text variant="caption" color={colors.info} style={{ marginLeft: 8, flex: 1 }}>
            Schedule is managed by the clinic admin. Contact your administrator to request changes.
          </Text>
        </View>

        {/* Overrides */}
        <Card style={{ padding: 16, marginTop: s.md, marginBottom: s.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.warning} />
            <Text variant="label" style={{ marginLeft: 8, flex: 1 }}>Schedule Changes</Text>
          </View>
          {overridesLoading ? <Spinner /> : overrides.length === 0 ? (
            <View style={[styles.dayOffBox, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={24} color={colors.textDisabled} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>No changes — your regular schedule applies</Text>
            </View>
          ) : (
            overrides.map((ov) => {
              const isFuture = (ov.date || '').slice(0, 10) >= todayStr;
              const ovSlots = (ov as any).slots || [];
              return (
                <View key={ov._id} style={[styles.listItem, { borderRadius: r.lg, marginBottom: 8, borderWidth: 1, borderColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text variant="label">{formatDateShort(ov.date)}</Text>
                      <View style={[styles.typeBadge, { backgroundColor: ov.type === 'day_off' ? colors.warningLight : ov.type === 'custom_hours' ? colors.primaryLight : colors.successLight, borderRadius: r.sm }]}>
                        <Text variant="caption" color={ov.type === 'day_off' ? colors.warning : ov.type === 'custom_hours' ? colors.primary : colors.success}>
                          {OVERRIDE_LABELS[ov.type] || ov.type}
                        </Text>
                      </View>
                    </View>
                    {ovSlots.length > 0 && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        {ovSlots.map((sl: any, si: number) => (
                          <View key={si} style={[styles.miniSlot, { backgroundColor: colors.backgroundSecondary, borderRadius: r.sm }]}>
                            <Text variant="caption" color={colors.textSecondary}>{sl.startTime}-{sl.endTime}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    {(ov as any).reason && <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }} numberOfLines={1}>{(ov as any).reason}</Text>}
                  </View>
                  {isFuture && (
                    <TouchableOpacity onPress={() => handleDeleteOverride(ov._id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </Card>

        {/* Add Schedule Change Form */}
        <Card style={{ padding: 16, marginBottom: s.md }}>
          <Text variant="label" style={{ marginBottom: 8 }}>Add a Schedule Change</Text>
          <DatePickerButton
            label="Date"
            value={overrideDate}
            placeholder="Pick a date"
            onPress={() => setShowOverrideDatePicker(true)}
          />
          <DatePicker
            modal
            open={showOverrideDatePicker}
            date={overrideDate ? new Date(overrideDate + 'T00:00:00') : new Date()}
            mode="date"
            minimumDate={new Date()}
            onConfirm={(d) => { setShowOverrideDatePicker(false); setOverrideDate(format(d, 'yyyy-MM-dd')); }}
            onCancel={() => setShowOverrideDatePicker(false)}
          />
          <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 8, marginBottom: 4 }}>What do you want to change?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {OVERRIDE_TYPES.map((ot) => (
              <Chip key={ot} label={OVERRIDE_LABELS[ot]} selected={overrideType === ot} onPress={() => setOverrideType(ot)} />
            ))}
          </View>
          {overrideType !== 'day_off' && (
            <View style={[styles.formRow, { marginTop: 8 }]}>
              <TimePickerButton
                label="Start Time"
                value={overrideStartTime}
                placeholder="Pick time"
                onPress={() => setShowOverrideStartPicker(true)}
                flex={1}
              />
              <View style={{ width: 10 }} />
              <TimePickerButton
                label="End Time"
                value={overrideEndTime}
                placeholder="Pick time"
                onPress={() => setShowOverrideEndPicker(true)}
                flex={1}
              />
              <DatePicker
                modal
                open={showOverrideStartPicker}
                date={overrideStartTime ? parse(overrideStartTime, 'HH:mm', new Date()) : new Date()}
                mode="time"
                is24hourSource="locale"
                onConfirm={(d) => { setShowOverrideStartPicker(false); setOverrideStartTime(format(d, 'HH:mm')); }}
                onCancel={() => setShowOverrideStartPicker(false)}
              />
              <DatePicker
                modal
                open={showOverrideEndPicker}
                date={overrideEndTime ? parse(overrideEndTime, 'HH:mm', new Date()) : new Date()}
                mode="time"
                is24hourSource="locale"
                onConfirm={(d) => { setShowOverrideEndPicker(false); setOverrideEndTime(format(d, 'HH:mm')); }}
                onCancel={() => setShowOverrideEndPicker(false)}
              />
            </View>
          )}
          <FormInput label="Reason (optional)" value={overrideReason} onChange={setOverrideReason} style={{ marginTop: 8 }} />
          <Button title="Save" onPress={handleAddOverride} loading={overrideSubmitting} size="sm" style={{ marginTop: 12, borderRadius: r.full }} />
        </Card>
      </ReAnimated.ScrollView>
    );
  };

  // ========================
  // Holidays Tab
  // ========================
  const renderHolidaysTab = () => {
    if (holidaysLoading) return <View style={{ paddingTop: 40 }}><Spinner /></View>;
    return (
      <ReAnimated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.adminNote, { backgroundColor: colors.infoLight, borderRadius: r.md, marginBottom: s.md }]}>
          <MaterialCommunityIcons name="information-outline" size={18} color={colors.info} />
          <Text variant="caption" color={colors.info} style={{ marginLeft: 8, flex: 1 }}>
            Holidays are managed by clinic administration.
          </Text>
        </View>
        {holidays.length === 0 ? (
          <EmptyState title="No Holidays" description="Clinic holidays will appear here when configured." />
        ) : (
          <Card style={{ padding: 16 }}>
            {holidays.map((hol, idx) => {
              const branchNames = hol.branches?.length
                ? hol.branches.map((b: any) => typeof b === 'object' ? b.name : b).join(', ')
                : 'All branches';
              return (
                <View key={hol._id || idx} style={[styles.holidayItem, idx < holidays.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : {}]}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                    <View style={{ width: 36, height: 36, borderRadius: r.md, backgroundColor: colors.warningLight, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                      <MaterialCommunityIcons name="calendar-star" size={20} color={colors.warning} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="label">{hol.name}</Text>
                      <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 2 }}>
                        {formatDateShort(hol.startDate)}{hol.endDate && hol.endDate !== hol.startDate ? ` – ${formatDateShort(hol.endDate)}` : ''}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap', gap: 6 }}>
                        <Text variant="caption" color={colors.textTertiary}>{branchNames}</Text>
                        {hol.isRecurring && (
                          <View style={[styles.miniSlot, { backgroundColor: colors.primaryLight, borderRadius: r.sm }]}>
                            <Text variant="caption" color={colors.primary}>Recurring</Text>
                          </View>
                        )}
                      </View>
                      {hol.notes && <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }} numberOfLines={2}>{hol.notes}</Text>}
                    </View>
                  </View>
                </View>
              );
            })}
          </Card>
        )}
      </ReAnimated.ScrollView>
    );
  };

  // ========================
  // Leaves Tab
  // ========================
  const renderLeavesTab = () => (
    <ReAnimated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <Card style={{ padding: 16, marginBottom: s.md }}>
        <Text variant="label" style={{ marginBottom: 8 }}>Request Leave</Text>
        <View style={styles.formRow}>
          <DatePickerButton
            label="Start Date"
            value={leaveStart}
            placeholder="Pick start date"
            onPress={() => setShowLeaveStartPicker(true)}
            flex={1}
          />
          <View style={{ width: 10 }} />
          <DatePickerButton
            label="End Date"
            value={leaveEnd}
            placeholder="Pick end date"
            onPress={() => setShowLeaveEndPicker(true)}
            flex={1}
          />
          <DatePicker
            modal
            open={showLeaveStartPicker}
            date={leaveStart ? new Date(leaveStart + 'T00:00:00') : new Date()}
            mode="date"
            minimumDate={new Date()}
            onConfirm={(d) => { setShowLeaveStartPicker(false); setLeaveStart(format(d, 'yyyy-MM-dd')); }}
            onCancel={() => setShowLeaveStartPicker(false)}
          />
          <DatePicker
            modal
            open={showLeaveEndPicker}
            date={leaveEnd ? new Date(leaveEnd + 'T00:00:00') : (leaveStart ? new Date(leaveStart + 'T00:00:00') : new Date())}
            mode="date"
            minimumDate={leaveStart ? new Date(leaveStart + 'T00:00:00') : new Date()}
            onConfirm={(d) => { setShowLeaveEndPicker(false); setLeaveEnd(format(d, 'yyyy-MM-dd')); }}
            onCancel={() => setShowLeaveEndPicker(false)}
          />
        </View>
        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 8, marginBottom: 4 }}>Type</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {LEAVE_TYPES.map((lt) => (
            <Chip key={lt} label={lt.charAt(0).toUpperCase() + lt.slice(1)} selected={leaveType === lt} onPress={() => setLeaveType(lt)} />
          ))}
        </View>
        <FormInput label="Reason (optional)" value={leaveReason} onChange={setLeaveReason} style={{ marginTop: 8 }} />
        <Button title="Submit Leave Request" onPress={handleAddLeave} loading={leaveSubmitting} size="sm" style={{ marginTop: 12, borderRadius: r.full }} />
      </Card>

      <Text variant="label" style={{ marginBottom: 8 }}>Upcoming Leaves</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {[{ key: '', label: 'All' }, { key: 'pending', label: 'Pending' }, { key: 'approved', label: 'Approved' }, { key: 'rejected', label: 'Rejected' }].map((f) => (
          <Chip key={f.key} label={f.label} selected={leaveStatusFilter === f.key} onPress={() => setLeaveStatusFilter(f.key)} />
        ))}
      </View>
      {leavesLoading ? <Spinner /> : leaves.length === 0 ? (
        <EmptyState title="No Leaves" description="No upcoming leaves scheduled." />
      ) : (
        leaves.filter((lv) => !leaveStatusFilter || (lv as any).status === leaveStatusFilter).map((lv) => {
          const status = (lv as any).status || 'pending';
          const sc: Record<string, { bg: string; fg: string }> = {
            pending: { bg: colors.warningLight, fg: colors.warning },
            approved: { bg: colors.successLight, fg: colors.success },
            rejected: { bg: colors.errorLight, fg: colors.error },
            cancelled: { bg: colors.backgroundTertiary, fg: colors.textTertiary },
          };
          const c = sc[status] || sc.pending;
          return (
            <Card key={lv._id} style={[styles.listItem, { marginBottom: 8 }]}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text variant="label">{formatDateRange(lv.startDate, lv.endDate)}</Text>
                  <View style={[styles.typeBadge, { backgroundColor: c.bg, borderRadius: r.sm }]}>
                    <Text variant="caption" color={c.fg}>{status.charAt(0).toUpperCase() + status.slice(1)}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <View style={[styles.typeBadge, { backgroundColor: colors.warningLight, borderRadius: r.sm }]}>
                    <Text variant="caption" color={colors.warning}>{lv.leaveType.charAt(0).toUpperCase() + lv.leaveType.slice(1)}</Text>
                  </View>
                  {lv.reason && <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8 }} numberOfLines={1}>{lv.reason}</Text>}
                </View>
              </View>
              <TouchableOpacity onPress={() => handleDeleteLeave(lv._id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </Card>
          );
        })
      )}
    </ReAnimated.ScrollView>
  );

  // ========================
  // Calendar Feed Tab
  // ========================
  const renderCalendarFeedTab = () => {
    if (feedLoading) return <View style={{ paddingTop: 40 }}><Spinner /></View>;
    if (!feed) {
      return (
        <ReAnimated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
          <Card style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: s.md }}>
              <View style={{ width: 40, height: 40, borderRadius: r.lg, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons name="calendar-export" size={22} color={colors.primary} />
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text variant="label">Share Your Schedule</Text>
                <Text variant="caption" color={colors.textTertiary}>Share your schedule with external apps</Text>
              </View>
            </View>
            <Text variant="caption" color={colors.textSecondary} style={{ marginBottom: s.md }}>
              Others can view your schedule in Google Calendar, Outlook, Apple Calendar, or any calendar app.
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: s.md }}>
              <Switch value={showPatientNames} onValueChange={setShowPatientNames} trackColor={{ true: colors.primaryLight, false: colors.backgroundTertiary }} thumbColor={showPatientNames ? colors.primary : colors.textDisabled} />
              <Text variant="caption" style={{ marginLeft: 8 }}>Include patient names</Text>
            </View>
            <Button title={feedAction === 'generating' ? 'Creating...' : 'Create Sharing Link'} onPress={handleGenerateFeed} loading={feedAction === 'generating'} fullWidth style={{ borderRadius: r.full }} />
          </Card>
        </ReAnimated.ScrollView>
      );
    }

    return (
      <ReAnimated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <Card style={{ padding: 16, marginBottom: s.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: s.sm }}>
            <View style={{ width: 40, height: 40, borderRadius: r.lg, backgroundColor: '#ECFDF5', alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name="calendar-check" size={22} color="#059669" />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">Your Sharing Link</Text>
              <Text variant="caption" color={colors.textTertiary}>Share this link to let others see your schedule</Text>
            </View>
          </View>
          <View style={{ backgroundColor: colors.backgroundSecondary, borderRadius: r.sm, padding: 10, marginBottom: 12 }}>
            <Text variant="caption" style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }} numberOfLines={2}>{feed.feedUrl}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Copy URL" onPress={handleCopyFeedUrl} variant="outline" size="sm" style={{ flex: 1, borderRadius: r.full }} />
            <Button title="Open in Calendar" onPress={handleOpenInCalendar} size="sm" style={{ flex: 1, borderRadius: r.full }} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <Chip label={feed.isEnabled ? 'Active' : 'Turned Off'} selected={feed.isEnabled} />
            {feed.accessCount > 0 && <Chip label={`Viewed ${feed.accessCount} time${feed.accessCount !== 1 ? 's' : ''}`} />}
          </View>
        </Card>

        <Card style={{ padding: 16, marginBottom: s.md }}>
          <Text variant="label" style={{ marginBottom: 12 }}>Sharing Settings</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text variant="caption">Sharing Active</Text>
            <Switch value={feed.isEnabled} onValueChange={handleToggleFeedEnabled} trackColor={{ true: colors.primaryLight, false: colors.backgroundTertiary }} thumbColor={feed.isEnabled ? colors.primary : colors.textDisabled} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="caption">Show Patient Names</Text>
            <Switch value={showPatientNames} onValueChange={handleTogglePatientNames} trackColor={{ true: colors.primaryLight, false: colors.backgroundTertiary }} thumbColor={showPatientNames ? colors.primary : colors.textDisabled} />
          </View>
        </Card>

        <Card style={{ padding: 16 }}>
          <Text variant="label" style={{ marginBottom: 12 }}>Manage</Text>
          <Button title={feedAction === 'regenerating' ? 'Generating...' : 'Generate New Link'} onPress={handleRegenerateFeed} variant="outline" loading={feedAction === 'regenerating'} fullWidth style={{ borderRadius: r.full, marginBottom: 8 }} />
          <Button title={feedAction === 'revoking' ? 'Removing...' : 'Stop Sharing'} onPress={handleRevokeFeed} variant="outline" loading={feedAction === 'revoking'} fullWidth style={{ borderRadius: r.full, borderColor: colors.error }} />
        </Card>
      </ReAnimated.ScrollView>
    );
  };

  const tabContent = [renderScheduleTab, renderHolidaysTab, renderLeavesTab, renderCalendarFeedTab];

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="My Schedule" showBack />
      <View style={{ paddingHorizontal: s.md }}>
        <TabBar tabs={['Schedule', 'Holidays', 'Leaves', 'Calendar']} activeIndex={activeTab} onChange={setActiveTab} variant="pill" />
      </View>
      <View style={{ flex: 1, paddingHorizontal: s.md }}>
        {tabContent[activeTab]()}
      </View>
    </SafeScreen>
  );
}

// Sub-components
function PolicyRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  const { colors, radius: r } = useTheme();
  return (
    <View style={[styles.policyRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.sm }]}>
      <MaterialCommunityIcons name={icon} size={16} color={colors.textTertiary} style={{ marginRight: 8 }} />
      <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>{label}</Text>
      <Text variant="label" color={colors.textPrimary}>{value}</Text>
    </View>
  );
}

function FormInput({ label, value, onChange, flex, style }: {
  label: string; value: string; onChange: (v: string) => void; flex?: number; style?: any;
}) {
  const { colors, radius: r } = useTheme();
  return (
    <View style={[{ flex }, style]}>
      <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>{label}</Text>
      <RNTextInput value={value} onChangeText={onChange} placeholderTextColor={colors.textDisabled}
        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, borderRadius: r.sm, backgroundColor: colors.surface }]} />
    </View>
  );
}

function DatePickerButton({ label, value, placeholder, onPress, flex }: {
  label: string; value: string; placeholder: string; onPress: () => void; flex?: number;
}) {
  const { colors, radius: r } = useTheme();
  const displayValue = value
    ? new Date(value + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
  return (
    <View style={{ flex }}>
      <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>{label}</Text>
      <TouchableOpacity
        onPress={onPress}
        style={[styles.pickerBtn, { borderColor: colors.border, borderRadius: r.sm, backgroundColor: colors.surface }]}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons name="calendar" size={16} color={value ? colors.primary : colors.textDisabled} style={{ marginRight: 6 }} />
        <Text variant="bodySmall" color={value ? colors.textPrimary : colors.textDisabled} style={{ flex: 1 }}>
          {displayValue || placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={16} color={colors.textTertiary} />
      </TouchableOpacity>
    </View>
  );
}

function TimePickerButton({ label, value, placeholder, onPress, flex }: {
  label: string; value: string; placeholder: string; onPress: () => void; flex?: number;
}) {
  const { colors, radius: r } = useTheme();
  const displayValue = value || '';
  return (
    <View style={{ flex }}>
      <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>{label}</Text>
      <TouchableOpacity
        onPress={onPress}
        style={[styles.pickerBtn, { borderColor: colors.border, borderRadius: r.sm, backgroundColor: colors.surface }]}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons name="clock-outline" size={16} color={value ? colors.primary : colors.textDisabled} style={{ marginRight: 6 }} />
        <Text variant="bodySmall" color={value ? colors.textPrimary : colors.textDisabled} style={{ flex: 1 }}>
          {displayValue || placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={16} color={colors.textTertiary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  detailHeader: { flexDirection: 'row', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4 },
  slotRow: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  dayOffBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24, marginTop: 12 },
  weekRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  miniSlot: { paddingHorizontal: 8, paddingVertical: 3 },
  adminNote: { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 16 },
  formRow: { flexDirection: 'row' },
  input: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 6, fontSize: 13 },
  listItem: { padding: 14, flexDirection: 'row', alignItems: 'center' },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2 },
  holidayItem: { paddingVertical: 14, paddingHorizontal: 4 },
  policyRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, marginBottom: 6 },
  branchInfo: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  branchChip: { paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
});
