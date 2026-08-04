import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, RefreshControl,
  Animated, TouchableOpacity, Image,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Card, Avatar, StatusBadge, ErrorState,
  IconContainer, SectionCard, InfoRow,
} from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { usePatientStore } from '../../store/patient.store';
import { portalApi } from '../../api/portal.api';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { stripDrPrefix } from '../../utils/doctorName';

type RouteType = RouteProp<PatientHealthStackParamList, 'ConsultationDetail'>;
type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'ConsultationDetail'>;

/* ── Helpers ── */

function formatTime(d: string | undefined): string {
  if (!d) return '';
  return new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

const SEVERITY_COLORS: Record<string, { bg: string; text: string }> = {
  mild: { bg: '#dcfce7', text: '#166534' },
  moderate: { bg: '#fef9c3', text: '#854d0e' },
  severe: { bg: '#fee2e2', text: '#991b1b' },
};

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── VitalItem ── */

function VitalItem({ icon, label, value, color, colors: themeColors }: {
  icon: string; label: string; value: string; color: string; colors: any;
}) {
  return (
    <View style={[s.vitalItem, { backgroundColor: themeColors.backgroundSecondary, borderRadius: 12 }]}>
      <MaterialCommunityIcons name={icon} size={18} color={color} />
      <Text variant="caption" color={themeColors.textTertiary} style={{ marginTop: 2 }}>{label}</Text>
      <Text variant="label" style={{ marginTop: 2 }}>{value}</Text>
    </View>
  );
}

/* ── Main Screen ── */

export function ConsultationDetailScreen() {
  const { colors, radius: r, spacing } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const appointmentId = route.params?.appointmentId;
  const activePatientId = usePatientStore(st => st.activePatientId);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  /* ── Data Fetching ── */

  const fetchData = useCallback(async (silent = false) => {
    if (!appointmentId || !activePatientId) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.getConsultationDetail(appointmentId, activePatientId);
      setData(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load consultation details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [appointmentId, activePatientId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = () => { setRefreshing(true); fetchData(true); };

  if (!appointmentId) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error="Missing appointment ID. Please navigate from your medical history." onRetry={() => navigation.goBack()} />
      </SafeScreen>
    );
  }

  if (loading) {
    return <SafeScreen noPadding><DetailSkeleton showHeader sections={5} /></SafeScreen>;
  }

  if (error || !data) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error={error || 'Consultation not found'} onRetry={fetchData} />
      </SafeScreen>
    );
  }

  /* ── Derived Data ── */

  const { appointment, consultation, prescription, careTasks } = data;
  const doctor = consultation?.doctor || appointment?.doctor || {};
  const vitals = consultation?.vitals || {};
  const hasVitals = vitals.bp || vitals.temperature || vitals.pulse || vitals.spo2 || vitals.painScale;
  const teeth = consultation?.teeth || [];
  const meds = prescription?.medications || consultation?.prescription || [];

  const statusKey = consultation?.status === 'completed' ? 'success'
    : consultation?.status === 'in_progress' ? 'warning' : 'default';

  /* ── Render ── */

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={s.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Consultation Details</Text>
        </View>
      </GradientHeader>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={s.content}>

          {/* ── Doctor Info Card ── */}
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={s.heroCard}>
              <View style={s.heroRow}>
                <Avatar name={doctor?.name || 'Doctor'} size="lg" />
                <View style={{ marginLeft: 16, flex: 1 }}>
                  <Text variant="h3">Dr. {stripDrPrefix(doctor?.name) || 'Doctor'}</Text>
                  {doctor?.specialization && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      {doctor.specialization}
                    </Text>
                  )}
                  <View style={[s.metaRow, { marginTop: 6 }]}>
                    <StatusBadge status={consultation?.status || 'completed'} colorKey={statusKey} />
                  </View>
                </View>
              </View>
              <View style={[s.dateRow, { borderTopColor: colors.borderLight }]}>
                <View style={s.dateItem}>
                  <MaterialCommunityIcons name="calendar" size={14} color={colors.textTertiary} />
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                    {formatDate(appointment?.scheduledAt)}
                  </Text>
                </View>
                <View style={s.dateItem}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color={colors.textTertiary} />
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                    {formatTime(appointment?.scheduledAt)}
                  </Text>
                </View>
              </View>
            </Card>
          </AnimatedSection>

          {/* ── Vitals ── */}
          {hasVitals && (
            <AnimatedSection delay={100}>
              <SectionCard title="Vitals" icon="heart-pulse" iconColor={colors.error}>
                <View style={s.vitalsGrid}>
                  {vitals.bp && <VitalItem icon="blood-bag" label="BP" value={vitals.bp} color="#ef4444" colors={colors} />}
                  {vitals.temperature && <VitalItem icon="thermometer" label="Temp" value={`${vitals.temperature}°F`} color="#f97316" colors={colors} />}
                  {vitals.pulse && <VitalItem icon="heart" label="Pulse" value={`${vitals.pulse} bpm`} color="#3b82f6" colors={colors} />}
                  {vitals.spo2 && <VitalItem icon="water" label="SpO2" value={`${vitals.spo2}%`} color="#06b6d4" colors={colors} />}
                  {vitals.painScale && <VitalItem icon="gauge" label="Pain" value={`${vitals.painScale}/10`} color="#f59e0b" colors={colors} />}
                </View>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Clinical Details ── */}
          <AnimatedSection delay={200}>
            <SectionCard title="Clinical Details" icon="stethoscope" iconColor={colors.info}>
              {consultation?.chiefComplaint && (
                <InfoRow label="Chief Complaint" value={consultation.chiefComplaint} />
              )}
              {consultation?.oralFindings && (
                <InfoRow label="Oral Findings" value={consultation.oralFindings} />
              )}
              {consultation?.examination && (
                <InfoRow label="Examination" value={consultation.examination} />
              )}
              {consultation?.diagnosis && (
                <View>
                  <InfoRow label="Diagnosis" value={consultation.diagnosis} />
                  {consultation.severity && (
                    <View style={[s.severityBadge, {
                      backgroundColor: SEVERITY_COLORS[consultation.severity]?.bg || colors.backgroundSecondary,
                      borderRadius: r.full,
                    }]}>
                      <Text variant="caption" style={{
                        color: SEVERITY_COLORS[consultation.severity]?.text || colors.textSecondary,
                        fontWeight: '600',
                        textTransform: 'capitalize',
                      }}>
                        {consultation.severity}
                      </Text>
                    </View>
                  )}
                </View>
              )}
              {consultation?.assessmentNotes && (
                <InfoRow label="Assessment Notes" value={consultation.assessmentNotes} />
              )}
            </SectionCard>
          </AnimatedSection>

          {/* ── Treatment Plan ── */}
          {(consultation?.treatmentPlan || consultation?.treatment || consultation?.procedure || consultation?.followUpInstructions) && (
            <AnimatedSection delay={300}>
              <SectionCard title="Treatment Plan" icon="file-document-edit-outline" iconColor={colors.success}>
                {(consultation.treatmentPlan || consultation.treatment) && (
                  <InfoRow label="Treatment" value={consultation.treatmentPlan || consultation.treatment} />
                )}
                {consultation.procedure && (
                  <InfoRow label="Procedure" value={consultation.procedure} />
                )}
                {consultation.estimatedCost != null && consultation.estimatedCost !== '' && (
                  <InfoRow label="Estimated Cost" value={`₹${Number(consultation.estimatedCost).toLocaleString('en-IN')}`} />
                )}
                {consultation.followUpInstructions && (
                  <InfoRow label="Follow-Up Instructions" value={consultation.followUpInstructions} />
                )}
                {consultation.followUpDate && (
                  <View style={[s.followUpRow, { backgroundColor: colors.primaryLight, borderRadius: r.md }]}>
                    <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.primary} />
                    <Text variant="bodySmall" color={colors.primary} style={{ marginLeft: 8, fontWeight: '600' }}>
                      Next Visit: {formatDate(consultation.followUpDate)}
                    </Text>
                  </View>
                )}
                {consultation.notes && (
                  <InfoRow label="Notes" value={consultation.notes} />
                )}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Prescription ── */}
          {meds.length > 0 && (
            <AnimatedSection delay={400}>
              <SectionCard title="Prescription" icon="pill" iconColor="#8b5cf6">
                {meds.map((med: any, idx: number) => (
                  <View key={idx} style={[s.medRow, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                    <View style={[s.medNumber, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
                      <Text variant="caption" color={colors.textTertiary} style={{ fontWeight: '700' }}>{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text variant="label">{med.name || med.medication}</Text>
                      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                        {[med.dosage, med.frequency, med.duration].filter(Boolean).join(' • ')}
                      </Text>
                      {(med.instructions || med.notes) && (
                        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2, fontStyle: 'italic' }}>
                          {med.instructions || med.notes}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Dental Chart ── */}
          {teeth.length > 0 && (
            <AnimatedSection delay={450}>
              <SectionCard title="Dental Chart" icon="tooth-outline" iconColor={colors.error}>
                <View style={s.teethGrid}>
                  {teeth.map((t: any, i: number) => (
                    <View key={i} style={[s.toothChip, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                      <Text variant="label" style={{ fontSize: 12 }}>#{t.tooth || t.toothNumber}</Text>
                      <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, marginLeft: 4 }}>
                        {(t.conditions || []).join(', ')}
                      </Text>
                    </View>
                  ))}
                </View>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Care Tasks ── */}
          {careTasks?.length > 0 && (
            <AnimatedSection delay={500}>
              <SectionCard title="Care Tasks" icon="clipboard-check-outline" iconColor={colors.success}>
                {careTasks.map((task: any, idx: number) => (
                  <View key={idx} style={[s.taskRow, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                    <MaterialCommunityIcons
                      name={task.isActive ? 'check-circle' : 'circle-outline'}
                      size={18}
                      color={task.isActive ? colors.success : colors.textTertiary}
                    />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text variant="label">{task.title}</Text>
                      {task.instructions && (
                        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                          {task.instructions}
                        </Text>
                      )}
                      <View style={[s.metaRow, { marginTop: 4 }]}>
                        <View style={[s.taskBadge, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
                          <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, textTransform: 'capitalize' }}>
                            {(task.frequency || 'once').replace(/_/g, ' ')}
                          </Text>
                        </View>
                        {task.completionRate !== undefined && (
                          <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, marginLeft: 8 }}>
                            {task.completionRate}% ({task.completedCount}/{task.totalReminders})
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Signature ── */}
          {consultation?.doctorSignature?.signed && (
            <AnimatedSection delay={550}>
              <Card variant="elevated" style={{ padding: 16 }}>
                <View style={{ alignItems: 'flex-end' }}>
                  {consultation.doctorSignature.dataUrl ? (
                    <>
                      <Image
                        source={{ uri: consultation.doctorSignature.dataUrl }}
                        style={{ width: 160, height: 60, resizeMode: 'contain' }}
                      />
                      {consultation.doctorSignature.signedAt && (
                        <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, marginTop: 4 }}>
                          Signed: {new Date(consultation.doctorSignature.signedAt).toLocaleString('en-IN')}
                        </Text>
                      )}
                    </>
                  ) : (
                    <View style={[s.signedBadge, { backgroundColor: colors.successLight, borderRadius: r.md }]}>
                      <MaterialCommunityIcons name="check-decagram" size={14} color={colors.success} />
                      <Text variant="caption" color={colors.success} style={{ marginLeft: 6 }}>
                        Digitally signed on {formatDate(consultation.doctorSignature.signedAt)}
                      </Text>
                    </View>
                  )}
                  <Text variant="label" style={{ marginTop: 4 }}>Dr. {stripDrPrefix(doctor?.name)}</Text>
                  {doctor?.specialization && (
                    <Text variant="caption" color={colors.textTertiary}>{doctor.specialization}</Text>
                  )}
                </View>
              </Card>
            </AnimatedSection>
          )}

        </View>
      </ScrollView>
    </SafeScreen>
  );
}

/* ── Styles ── */

const s = StyleSheet.create({
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 48,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  heroCard: {
    padding: 16,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vitalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  vitalItem: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 70,
    flex: 1,
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
    marginLeft: 0,
  },
  followUpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginTop: 8,
  },
  medRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  medNumber: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  teethGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toothChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  taskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  signedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
