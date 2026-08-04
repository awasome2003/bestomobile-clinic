import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Animated, TouchableOpacity, Image,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import {
  Text, Card, Avatar, ErrorState,
  SectionCard, InfoRow,
} from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import type { RootStackParamList } from '../../types/navigation';
import { formatDate, formatTime } from '../../utils/date';
import { stripDrPrefix } from '../../utils/doctorName';

type RouteType = RouteProp<RootStackParamList, 'SharedRecordView'>;
type Nav = NativeStackNavigationProp<RootStackParamList, 'SharedRecordView'>;

/* ── Constants ── */

const TASK_TYPES: Record<string, { label: string; color: string }> = {
  medication: { label: 'Medication', color: '#7c3aed' },
  hygiene: { label: 'Hygiene', color: '#0284c7' },
  post_care: { label: 'Post Care', color: '#d97706' },
  follow_up: { label: 'Follow Up', color: '#059669' },
  dietary: { label: 'Dietary', color: '#ea580c' },
  custom: { label: 'Custom', color: '#6b7280' },
};

const CONDITION_CONFIG: Record<string, { label: string; colorKey: 'info' | 'success' | 'error' | 'textDisabled' }> = {
  cavity: { label: 'Cavity', colorKey: 'info' },
  filling: { label: 'Filling', colorKey: 'success' },
  pain: { label: 'Pain', colorKey: 'error' },
  missing: { label: 'Missing', colorKey: 'textDisabled' },
};

const SEVERITY_COLORS: Record<string, { bg: string; text: string }> = {
  mild: { bg: '#dcfce7', text: '#166534' },
  moderate: { bg: '#fef9c3', text: '#854d0e' },
  severe: { bg: '#fee2e2', text: '#991b1b' },
};

const PRIORITY_COLORS: Record<string, { bg: string; text: string }> = {
  immediate: { bg: '#fee2e2', text: '#991b1b' },
  urgent: { bg: '#fef9c3', text: '#854d0e' },
  routine: { bg: '#dcfce7', text: '#166534' },
};

/* ── Helpers ── */

function calculateAge(dob: string | undefined): string {
  if (!dob) return '';
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return `${age} yrs`;
}

/* ── Reusable Sub-components ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

function VitalItem({ icon, label, value, color, colors: c }: {
  icon: string; label: string; value: string; color: string; colors: any;
}) {
  return (
    <View style={[st.vitalItem, { backgroundColor: c.backgroundSecondary, borderRadius: 12 }]}>
      <MaterialCommunityIcons name={icon} size={18} color={color} />
      <Text variant="caption" color={c.textTertiary} style={{ marginTop: 2 }}>{label}</Text>
      <Text variant="label" style={{ marginTop: 2 }}>{value}</Text>
    </View>
  );
}

function LabelBadge({ label, bg, text }: { label: string; bg: string; text: string }) {
  return (
    <View style={[st.labelBadge, { backgroundColor: bg }]}>
      <Text variant="caption" style={{ color: text, fontWeight: '600', textTransform: 'capitalize', fontSize: 11 }}>
        {label}
      </Text>
    </View>
  );
}

function ExpiryBanner({ expiresAt, colors, r }: { expiresAt: string; colors: any; r: any }) {
  return (
    <View style={[st.expiryBanner, { backgroundColor: '#fffbeb', borderColor: '#fbbf24', borderRadius: r.md }]}>
      <MaterialCommunityIcons name="clock-alert-outline" size={16} color="#d97706" />
      <Text variant="caption" color="#92400e" style={{ marginLeft: 8, flex: 1 }}>
        This link expires on{' '}
        <Text variant="caption" style={{ fontWeight: '700', color: '#92400e' }}>
          {new Date(expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
        </Text>
      </Text>
    </View>
  );
}

function SharedFooter({ colors }: { colors: any }) {
  return (
    <View style={st.footer}>
      <Text variant="caption" color={colors.textTertiary} style={{ textAlign: 'center', fontSize: 10 }}>
        Shared via BestoClinic {'\u2022'} For authorized viewing only
      </Text>
      <Text variant="caption" color={colors.textTertiary} style={{ textAlign: 'center', fontSize: 10, marginTop: 2 }}>
        Access logged {'\u2022'} IP recorded for security
      </Text>
    </View>
  );
}

/* ══════════════════════════════════════════
   Main Screen
   ══════════════════════════════════════════ */

export function SharedRecordViewScreen() {
  const { colors, radius: r } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const { token, tenant } = route.params || {};

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    if (!token || !tenant) {
      setError('Invalid share link. Missing token or clinic information.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await portalApi.viewSharedRecord(token, tenant);
      setData(res.data);
    } catch (err: any) {
      setError(err.message || 'This share link is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  }, [token, tenant]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleClose = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };

  /* ── Error / Loading ── */

  if (!token || !tenant) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={handleClose} style={st.backBtn}>
            <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error="Invalid share link. The link may be incomplete." />
      </SafeScreen>
    );
  }

  if (loading) {
    return <SafeScreen noPadding><DetailSkeleton showHeader sections={6} /></SafeScreen>;
  }

  if (error || !data) {
    return (
      <SafeScreen noPadding>
        <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
          <TouchableOpacity onPress={handleClose} style={st.backBtn}>
            <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ErrorState error={error || 'Record not found.'} onRetry={fetchData} />
      </SafeScreen>
    );
  }

  /* ── Route to correct renderer ── */

  if (data.type === 'treatment' && data.record) {
    return <TreatmentView data={data} colors={colors} r={r} onClose={handleClose} />;
  }

  if (data.type === 'prescription') {
    return <PrescriptionView data={data} colors={colors} r={r} onClose={handleClose} />;
  }

  if (data.type === 'invoice') {
    return <InvoiceView data={data} colors={colors} r={r} onClose={handleClose} />;
  }

  if ((data.record || data).diagnosis) {
    return (
      <TreatmentView
        data={{ ...data, type: 'treatment', record: data.record || data }}
        colors={colors} r={r} onClose={handleClose}
      />
    );
  }

  return (
    <SafeScreen noPadding>
      <View style={{ paddingHorizontal: 20, paddingTop: 48 }}>
        <TouchableOpacity onPress={handleClose} style={st.backBtn}>
          <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <ErrorState error="No viewable record data." />
    </SafeScreen>
  );
}

/* ══════════════════════════════════════════
   TREATMENT VIEW — Full Consultation Letterhead
   Mirrors doctor's ConsultationScreen sections:
   1. Clinic Header
   2. Doctor Info + Appointment
   3. Patient Banner
   4. Clinical Examination
   5. Assessment & Diagnosis
   6. Treatment Plan
   7. FDI Dental Chart
   8. Rx Pad
   9. Attachments
   10. Post-Care Protocols
   11. Authorization (Signature + Consent)
   ══════════════════════════════════════════ */

function TreatmentView({ data, colors, r, onClose }: { data: any; colors: any; r: any; onClose: () => void }) {
  const record = data.record;
  const clinic = data.clinic;
  const doctor = data.doctor || record?.doctor || {};
  const patient = data.patient;
  const appointment = data.appointment || record?.appointment;
  const vitals = record?.vitals || {};
  const hasVitals = vitals.bp || vitals.temperature || vitals.pulse || vitals.spo2 || vitals.painScale
    || vitals.weight || vitals.height || vitals.respiratoryRate;
  const teeth = record?.teeth || [];
  const meds = record?.prescription || [];
  const careTasks = record?.careTasks || [];
  const attachments = record?.attachments || [];

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={st.headerContent}>
          <TouchableOpacity onPress={onClose} style={st.backBtn}>
            <MaterialCommunityIcons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Consultation Record</Text>
        </View>
      </GradientHeader>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={st.content}>

          {/* ── Expiry Banner ── */}
          {data.expiresAt && <ExpiryBanner expiresAt={data.expiresAt} colors={colors} r={r} />}

          {/* ── 1. Clinic Letterhead ── */}
          {clinic && (
            <AnimatedSection delay={0}>
              <Card variant="elevated" style={st.clinicCard}>
                <View style={st.clinicRow}>
                  {clinic.logo ? (
                    <Image source={{ uri: clinic.logo }} style={st.clinicLogo} />
                  ) : (
                    <View style={[st.clinicLogoPlaceholder, { backgroundColor: colors.primaryLight }]}>
                      <MaterialCommunityIcons name="hospital-building" size={24} color={colors.primary} />
                    </View>
                  )}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="h3">{clinic.name}</Text>
                    {clinic.address && (
                      <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                        {typeof clinic.address === 'string' ? clinic.address
                          : [clinic.address.street, clinic.address.city, clinic.address.state, clinic.address.pincode].filter(Boolean).join(', ')}
                      </Text>
                    )}
                    <View style={[st.contactRow, { marginTop: 4 }]}>
                      {clinic.phone && (
                        <View style={st.contactItem}>
                          <MaterialCommunityIcons name="phone" size={12} color={colors.textTertiary} />
                          <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>{clinic.phone}</Text>
                        </View>
                      )}
                      {clinic.email && (
                        <View style={st.contactItem}>
                          <MaterialCommunityIcons name="email-outline" size={12} color={colors.textTertiary} />
                          <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>{clinic.email}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </Card>
            </AnimatedSection>
          )}

          {/* ── 2. Doctor Info + Appointment ── */}
          <AnimatedSection delay={50}>
            <Card variant="elevated" style={st.heroCard}>
              <View style={st.heroRow}>
                <Avatar name={doctor?.name || 'Doctor'} size="lg" />
                <View style={{ marginLeft: 16, flex: 1 }}>
                  <Text variant="h3">Dr. {stripDrPrefix(doctor?.name) || 'Doctor'}</Text>
                  {doctor?.specialization && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>{doctor.specialization}</Text>
                  )}
                  {doctor?.licenseNumber && (
                    <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, marginTop: 1 }}>
                      Reg. No: {doctor.licenseNumber}
                    </Text>
                  )}
                </View>
              </View>
              {appointment?.scheduledAt && (
                <View style={[st.dateRow, { borderTopColor: colors.borderLight }]}>
                  <View style={st.dateItem}>
                    <MaterialCommunityIcons name="calendar" size={14} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>{formatDate(appointment.scheduledAt)}</Text>
                  </View>
                  <View style={st.dateItem}>
                    <MaterialCommunityIcons name="clock-outline" size={14} color={colors.textTertiary} />
                    <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>{formatTime(appointment.scheduledAt)}</Text>
                  </View>
                </View>
              )}
            </Card>
          </AnimatedSection>

          {/* ── 3. Patient Banner ── */}
          {patient && (
            <AnimatedSection delay={80}>
              <Card variant="elevated" style={{ padding: 14 }}>
                <View style={st.heroRow}>
                  <Avatar name={patient.name || 'Patient'} size="md" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text variant="label">{patient.name}</Text>
                    <Text variant="caption" color={colors.textTertiary}>
                      {[
                        patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : null,
                        patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : null,
                      ].filter(Boolean).join(' \u2022 ')}
                    </Text>
                    {patient.allergies && patient.allergies.length > 0 && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        <MaterialCommunityIcons name="alert-circle-outline" size={12} color={colors.error} />
                        <Text variant="caption" color={colors.error} style={{ fontSize: 10 }}>
                          Allergies: {patient.allergies.join(', ')}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </Card>
            </AnimatedSection>
          )}

          {/* ── 4. Clinical Examination ── */}
          {(record?.chiefComplaint || record?.oralFindings || record?.examination) && (
            <AnimatedSection delay={100}>
              <SectionCard title="Clinical Examination" icon="stethoscope" iconColor={colors.primary} iconBg={colors.primaryLight}>
                {record.chiefComplaint && <InfoRow label="Chief Complaint" value={record.chiefComplaint} />}
                {record.oralFindings && <InfoRow label="Intraoral Findings" value={record.oralFindings} />}
                {record.examination && <InfoRow label="Extraoral / Exam Notes" value={record.examination} />}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 5. Assessment & Diagnosis ── */}
          {(record?.diagnosis || record?.assessmentNotes) && (
            <AnimatedSection delay={150}>
              <SectionCard title="Assessment & Diagnosis" icon="clipboard-pulse-outline" iconColor={colors.info} iconBg={colors.infoLight}>
                {record.diagnosis && <InfoRow label="Primary Diagnosis" value={record.diagnosis} />}
                {record.severity && (
                  <View style={{ marginTop: 4, marginBottom: 4 }}>
                    <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 4 }}>Severity Grade</Text>
                    <LabelBadge
                      label={record.severity}
                      bg={SEVERITY_COLORS[record.severity]?.bg || colors.backgroundSecondary}
                      text={SEVERITY_COLORS[record.severity]?.text || colors.textSecondary}
                    />
                  </View>
                )}
                {record.assessmentNotes && <InfoRow label="Assessment Notes" value={record.assessmentNotes} />}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 6. Vitals ── */}
          {hasVitals && (
            <AnimatedSection delay={180}>
              <SectionCard title="Vitals" icon="heart-pulse" iconColor={colors.error} iconBg={colors.errorLight}>
                <View style={st.vitalsGrid}>
                  {vitals.bp && <VitalItem icon="blood-bag" label="BP" value={vitals.bp} color="#ef4444" colors={colors} />}
                  {vitals.temperature && <VitalItem icon="thermometer" label="Temp" value={`${vitals.temperature}\u00B0F`} color="#f97316" colors={colors} />}
                  {vitals.pulse && <VitalItem icon="heart" label="Pulse" value={`${vitals.pulse} bpm`} color="#3b82f6" colors={colors} />}
                  {vitals.spo2 && <VitalItem icon="water" label="SpO2" value={`${vitals.spo2}%`} color="#06b6d4" colors={colors} />}
                  {vitals.painScale && <VitalItem icon="gauge" label="Pain" value={`${vitals.painScale}/10`} color="#f59e0b" colors={colors} />}
                  {vitals.weight && <VitalItem icon="scale-bathroom" label="Weight" value={`${vitals.weight} kg`} color="#8b5cf6" colors={colors} />}
                  {vitals.height && <VitalItem icon="human-male-height" label="Height" value={`${vitals.height} cm`} color="#8b5cf6" colors={colors} />}
                  {vitals.respiratoryRate && <VitalItem icon="lungs" label="RR" value={`${vitals.respiratoryRate}/min`} color="#10b981" colors={colors} />}
                </View>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 7. Treatment Plan ── */}
          {(record?.treatmentPlan || record?.treatment || record?.procedure || record?.followUpInstructions) && (
            <AnimatedSection delay={220}>
              <SectionCard title="Treatment Plan" icon="file-document-edit-outline" iconColor={colors.success} iconBg={colors.successLight}>
                {(record.treatmentPlan || record.treatment) && (
                  <InfoRow label="Proposed Intervention" value={record.treatmentPlan || record.treatment} />
                )}
                {record.procedure && <InfoRow label="Primary Procedure" value={record.procedure} />}
                {record.estimatedCost != null && record.estimatedCost !== '' && (
                  <InfoRow label="Cost Estimate" value={`\u20B9${Number(record.estimatedCost).toLocaleString('en-IN')}`} />
                )}
                {record.followUpInstructions && (
                  <InfoRow label="Follow-up Instructions" value={record.followUpInstructions} />
                )}
                {record.followUpDate && (
                  <View style={[st.followUpRow, { backgroundColor: colors.primaryLight, borderRadius: r.md }]}>
                    <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.primary} />
                    <Text variant="bodySmall" color={colors.primary} style={{ marginLeft: 8, fontWeight: '600' }}>
                      Next Visit: {formatDate(record.followUpDate)}
                    </Text>
                  </View>
                )}
                {/* Visit Type & Priority — from doctor's form */}
                {(record.visitType || record.priority) && (
                  <View style={[st.chipRow, { marginTop: 8 }]}>
                    {record.visitType && (
                      <LabelBadge
                        label={record.visitType.replace(/_/g, ' ')}
                        bg={colors.primaryLight}
                        text={colors.primary}
                      />
                    )}
                    {record.priority && (
                      <LabelBadge
                        label={record.priority}
                        bg={PRIORITY_COLORS[record.priority]?.bg || colors.backgroundSecondary}
                        text={PRIORITY_COLORS[record.priority]?.text || colors.textSecondary}
                      />
                    )}
                  </View>
                )}
                {record.notes && <InfoRow label="Notes" value={record.notes} />}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 8. FDI Dental Chart ── */}
          {teeth.length > 0 && (
            <AnimatedSection delay={280}>
              <SectionCard title="FDI Dental Chart" icon="tooth-outline" iconColor={colors.primary} iconBg={colors.primaryLight}>
                {/* Legend */}
                <View style={st.chartLegend}>
                  {Object.entries(CONDITION_CONFIG).map(([key, cfg]) => (
                    <View key={key} style={st.legendItem}>
                      <View style={[st.legendDot, { backgroundColor: colors[cfg.colorKey] }]} />
                      <Text variant="caption" color={colors.textSecondary} style={{ fontSize: 10 }}>{cfg.label}</Text>
                    </View>
                  ))}
                </View>
                {/* Tooth chips with color-coded conditions */}
                <View style={st.teethGrid}>
                  {teeth.map((t: any, i: number) => {
                    const cond = (t.conditions?.[0] || '').toLowerCase();
                    const cfg = CONDITION_CONFIG[cond];
                    const condColor = cfg ? colors[cfg.colorKey] : colors.textTertiary;
                    return (
                      <View
                        key={i}
                        style={[
                          st.toothChip,
                          {
                            backgroundColor: cfg ? `${condColor}15` : colors.backgroundSecondary,
                            borderColor: cfg ? condColor : colors.border,
                            borderWidth: 1,
                            borderRadius: r.full,
                          },
                        ]}
                      >
                        <Text variant="label" style={{ fontSize: 11, color: condColor }}>
                          #{t.tooth || t.toothNumber}
                        </Text>
                        {cfg && (
                          <Text variant="caption" style={{ fontSize: 9, color: condColor, marginLeft: 3, fontWeight: '600' }}>
                            {cfg.label}
                          </Text>
                        )}
                        {!cfg && t.conditions?.length > 0 && (
                          <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 9, marginLeft: 3 }}>
                            {t.conditions.join(', ')}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 9. Rx Pad ── */}
          {meds.length > 0 && (
            <AnimatedSection delay={340}>
              <SectionCard title="Rx Pad" icon="pill" iconColor="#7c3aed" iconBg="#f5f3ff">
                {/* Rx Symbol */}
                <Text style={{ fontFamily: 'serif', fontSize: 28, color: colors.primary, fontWeight: '700', marginBottom: 8 }}>
                  {'\u211E'}
                </Text>
                {meds.map((med: any, idx: number) => (
                  <View key={idx} style={[st.rxItem, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                    <View style={[st.rxNumber, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                      <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>{idx + 1}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text variant="label" style={{ fontSize: 14 }}>{med.name || med.medication}</Text>
                      <View style={[st.rxDetailGrid, { marginTop: 4 }]}>
                        {med.dosage && (
                          <View style={st.rxDetail}>
                            <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 9 }}>DOSAGE</Text>
                            <Text variant="bodySmall">{med.dosage}</Text>
                          </View>
                        )}
                        {med.frequency && (
                          <View style={st.rxDetail}>
                            <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 9 }}>FREQUENCY</Text>
                            <Text variant="bodySmall">{med.frequency}</Text>
                          </View>
                        )}
                        {med.duration && (
                          <View style={st.rxDetail}>
                            <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 9 }}>DURATION</Text>
                            <Text variant="bodySmall">{med.duration}</Text>
                          </View>
                        )}
                      </View>
                      {(med.instructions || med.notes) && (
                        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4, fontStyle: 'italic' }}>
                          {med.instructions || med.notes}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 10. Attachments ── */}
          {attachments.length > 0 && (
            <AnimatedSection delay={380}>
              <SectionCard title="Attachments" icon="paperclip" iconColor={colors.info} iconBg={colors.infoLight}>
                {attachments.map((att: any, idx: number) => {
                  const isPdf = att.fileType?.includes('pdf');
                  return (
                    <View key={idx} style={[st.attachRow, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                      <View style={[st.attachIcon, { backgroundColor: isPdf ? '#fef2f2' : '#eff6ff' }]}>
                        <MaterialCommunityIcons
                          name={isPdf ? 'file-pdf-box' : 'file-image'}
                          size={20}
                          color={isPdf ? '#ef4444' : '#3b82f6'}
                        />
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text variant="bodySmall" numberOfLines={1}>{att.fileName || 'Attachment'}</Text>
                        {att.uploadedAt && (
                          <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10 }}>
                            Uploaded: {formatDate(att.uploadedAt)}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 11. Post-Care Protocols ── */}
          {careTasks.length > 0 && (
            <AnimatedSection delay={420}>
              <SectionCard title="Post-Care Protocols" icon="clipboard-check-outline" iconColor={colors.success} iconBg={colors.successLight}>
                {careTasks.map((task: any, idx: number) => {
                  const typeCfg = TASK_TYPES[task.taskType] || TASK_TYPES.custom;
                  return (
                    <View key={idx} style={[st.taskCard, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                      <View style={st.taskHeader}>
                        <MaterialCommunityIcons
                          name={task.isActive !== false ? 'check-circle' : 'circle-outline'}
                          size={18}
                          color={task.isActive !== false ? colors.success : colors.textTertiary}
                        />
                        <Text variant="label" style={{ flex: 1, marginLeft: 8 }}>{task.title}</Text>
                        <View style={[st.labelBadge, { backgroundColor: `${typeCfg.color}15` }]}>
                          <Text variant="caption" style={{ color: typeCfg.color, fontWeight: '600', fontSize: 10 }}>
                            {typeCfg.label}
                          </Text>
                        </View>
                      </View>
                      {task.instructions && (
                        <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4, marginLeft: 26 }}>
                          {task.instructions}
                        </Text>
                      )}
                      <View style={[st.chipRow, { marginTop: 6, marginLeft: 26 }]}>
                        {task.frequency && (
                          <View style={[st.labelBadge, { backgroundColor: colors.backgroundSecondary }]}>
                            <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, textTransform: 'capitalize' }}>
                              {task.frequency.replace(/_/g, ' ')}
                            </Text>
                          </View>
                        )}
                        {task.completionRate !== undefined && (
                          <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10 }}>
                            {task.completionRate}% completed
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── 12. Authorization ── */}
          {(record?.doctorSignature?.signed || record?.patientConsent) && (
            <AnimatedSection delay={480}>
              <SectionCard title="Authorization" icon="shield-check-outline" iconColor={colors.primary} iconBg={colors.primaryLight}>
                {/* Doctor Signature */}
                {record.doctorSignature?.signed && (
                  <View style={{ alignItems: 'flex-end', marginBottom: record.patientConsent ? 12 : 0 }}>
                    {record.doctorSignature.dataUrl ? (
                      <>
                        <Image
                          source={{ uri: record.doctorSignature.dataUrl }}
                          style={{ width: 160, height: 60, resizeMode: 'contain' }}
                        />
                        {record.doctorSignature.signedAt && (
                          <Text variant="caption" color={colors.textTertiary} style={{ fontSize: 10, marginTop: 4 }}>
                            Signed: {new Date(record.doctorSignature.signedAt).toLocaleString('en-IN')}
                          </Text>
                        )}
                      </>
                    ) : (
                      <View style={[st.signedBadge, { backgroundColor: colors.successLight, borderRadius: r.md }]}>
                        <MaterialCommunityIcons name="check-decagram" size={14} color={colors.success} />
                        <Text variant="caption" color={colors.success} style={{ marginLeft: 6 }}>
                          Digitally signed on {formatDate(record.doctorSignature.signedAt)}
                        </Text>
                      </View>
                    )}
                    <View style={[st.signatureLine, { borderTopColor: colors.borderLight }]} />
                    <Text variant="label" style={{ marginTop: 4 }}>Dr. {stripDrPrefix(doctor?.name)}</Text>
                    {doctor?.specialization && (
                      <Text variant="caption" color={colors.textTertiary}>{doctor.specialization}</Text>
                    )}
                    <Text variant="caption" color={colors.textTertiary} style={{ fontStyle: 'italic', fontSize: 10, marginTop: 2 }}>
                      Authorized Signatory
                    </Text>
                  </View>
                )}
                {/* Patient Consent */}
                {record.patientConsent && (
                  <View style={{ marginTop: record.doctorSignature?.signed ? 8 : 0 }}>
                    <InfoRow label="Patient Consent" value={record.patientConsent.replace(/_/g, ' ')} />
                  </View>
                )}
              </SectionCard>
            </AnimatedSection>
          )}

          {/* ── Footer ── */}
          <SharedFooter colors={colors} />

        </View>
      </ScrollView>
    </SafeScreen>
  );
}

/* ══════════════════════════════════════════
   Prescription View
   ══════════════════════════════════════════ */

function PrescriptionView({ data, colors, r, onClose }: { data: any; colors: any; r: any; onClose: () => void }) {
  const record = data.record || data;
  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={st.headerContent}>
          <TouchableOpacity onPress={onClose} style={st.backBtn}>
            <MaterialCommunityIcons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Shared Prescription</Text>
        </View>
      </GradientHeader>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={st.content}>
          {data.expiresAt && <ExpiryBanner expiresAt={data.expiresAt} colors={colors} r={r} />}
          <AnimatedSection delay={0}>
            <SectionCard title="Rx Pad" icon="pill" iconColor="#7c3aed" iconBg="#f5f3ff">
              <Text style={{ fontFamily: 'serif', fontSize: 28, color: colors.primary, fontWeight: '700', marginBottom: 8 }}>
                {'\u211E'}
              </Text>
              {(record.medications || []).map((med: any, idx: number) => (
                <View key={idx} style={[st.rxItem, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                  <View style={[st.rxNumber, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                    <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>{idx + 1}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text variant="label" style={{ fontSize: 14 }}>{med.name || med.medication}</Text>
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      {[med.dosage, med.frequency, med.duration].filter(Boolean).join(' \u2022 ')}
                    </Text>
                  </View>
                </View>
              ))}
              {(!record.medications || record.medications.length === 0) && (
                <Text variant="caption" color={colors.textTertiary}>No medications listed.</Text>
              )}
            </SectionCard>
          </AnimatedSection>
          <SharedFooter colors={colors} />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

/* ══════════════════════════════════════════
   Invoice View
   ══════════════════════════════════════════ */

function InvoiceView({ data, colors, r, onClose }: { data: any; colors: any; r: any; onClose: () => void }) {
  const record = data.record || data;
  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={st.headerContent}>
          <TouchableOpacity onPress={onClose} style={st.backBtn}>
            <MaterialCommunityIcons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Shared Invoice</Text>
        </View>
      </GradientHeader>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={st.content}>
          {data.expiresAt && <ExpiryBanner expiresAt={data.expiresAt} colors={colors} r={r} />}
          <AnimatedSection delay={0}>
            <SectionCard title="Invoice" icon="receipt" iconColor={colors.primary} iconBg={colors.primaryLight}>
              {(record.items || []).map((item: any, idx: number) => (
                <View key={idx} style={[st.rxItem, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                  <View style={{ flex: 1 }}>
                    <Text variant="label">{item.description || item.name}</Text>
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      Qty: {item.quantity ?? 1} {'\u2022'} Amount: {'\u20B9'}{item.amount}
                    </Text>
                  </View>
                </View>
              ))}
              {record.total != null && (
                <View style={[st.totalRow, { borderTopWidth: 1, borderTopColor: colors.borderLight }]}>
                  <Text variant="label">Total</Text>
                  <Text variant="h3">{'\u20B9'}{record.total}</Text>
                </View>
              )}
            </SectionCard>
          </AnimatedSection>
          <SharedFooter colors={colors} />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}

/* ── Styles ── */

const st = StyleSheet.create({
  headerContent: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 48 },
  backBtn: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },

  // Clinic
  clinicCard: { padding: 16 },
  clinicRow: { flexDirection: 'row', alignItems: 'center' },
  clinicLogo: { width: 48, height: 48, borderRadius: 12, resizeMode: 'contain' },
  clinicLogoPlaceholder: { width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  contactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  contactItem: { flexDirection: 'row', alignItems: 'center' },

  // Hero
  heroCard: { padding: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  dateItem: { flexDirection: 'row', alignItems: 'center' },

  // Expiry
  expiryBanner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1 },

  // Vitals
  vitalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vitalItem: { alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, minWidth: 70, flex: 1 },

  // Badges
  labelBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 100 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },

  // Follow-up
  followUpRow: { flexDirection: 'row', alignItems: 'center', padding: 12, marginTop: 8 },

  // Dental chart
  chartLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  teethGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  toothChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5 },

  // Rx Pad
  rxItem: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12 },
  rxNumber: { width: 26, height: 26, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  rxDetailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  rxDetail: { minWidth: 60 },

  // Attachments
  attachRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  attachIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },

  // Tasks
  taskCard: { paddingVertical: 10 },
  taskHeader: { flexDirection: 'row', alignItems: 'center' },

  // Signature
  signedBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  signatureLine: { width: 160, borderTopWidth: 1, marginTop: 6 },

  // Invoice
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, marginTop: 8 },

  // Footer
  footer: { paddingVertical: 16, paddingHorizontal: 8 },
});
