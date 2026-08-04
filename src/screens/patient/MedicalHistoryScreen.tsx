import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Animated, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, StatusBadge, TabBar, EmptyState, ErrorState, IconContainer } from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { TreatmentRecord, Prescription } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { getPrescriptionStatusColor } from '../../utils/status-colors';
import { stripDrPrefix } from '../../utils/doctorName';

type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'MedicalHistory'>;
type RouteType = RouteProp<PatientHealthStackParamList, 'MedicalHistory'>;

const TABS = ['History', 'Prescriptions'];

export function MedicalHistoryScreen() {
  const { colors, radius: r, shadows: sh } = useTheme();
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteType>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const initialTab = route.params?.tab === 'prescriptions' ? 1 : 0;
  const [activeTab, setActiveTab] = useState(initialTab);

  const [records, setRecords] = useState<TreatmentRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const fetchData = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError("No patient profile selected");
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const [historyRes, rxRes] = await Promise.all([
        portalApi.getMedicalHistory(activePatientId),
        portalApi.listPrescriptions(activePatientId),
      ]);
      setRecords(historyRes.data);
      setPrescriptions(rxRes.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load medical records');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!loading) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]).start();
    }
  }, [loading, fadeAnim, slideAnim]);

  const onRefresh = () => { setRefreshing(true); fetchData(true); };

  const activeRx = useMemo(() => prescriptions.filter(p => p.status === 'active').length, [prescriptions]);

  const getRxAccent = (status: string) => {
    if (status === 'active') return colors.success;
    if (status === 'cancelled') return colors.error;
    return colors.textTertiary;
  };

  const getRxIconBg = (status: string) => {
    if (status === 'active') return colors.successLight;
    if (status === 'cancelled') return colors.errorLight;
    return colors.backgroundTertiary;
  };

  const renderHistoryItem = ({ item, index }: { item: TreatmentRecord; index: number }) => (
    <View style={styles.timelineRow}>
      <View style={styles.timelineColumn}>
        <View style={[styles.timelineDot, { backgroundColor: colors.primaryLight }, sh.sm]}>
          <MaterialCommunityIcons name="stethoscope" size={18} color={colors.primary} />
        </View>
        {index < records.length - 1 && (
          <View style={[styles.timelineLine, { backgroundColor: colors.primaryLight }]} />
        )}
      </View>

      <Card
        style={styles.historyCard}
        onPress={() => {
          const appointmentId = typeof item.appointment === 'string' ? item.appointment : (item as any).appointment?._id || (item as any).appointmentId;
          if (appointmentId) {
            navigation.navigate('ConsultationDetail', { appointmentId });
          }
        }}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text variant="label">{item.diagnosis || 'No diagnosis'}</Text>
            <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2 }}>
              Dr. {stripDrPrefix(item.doctor?.name) || 'Unknown'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.dateBadge, { backgroundColor: colors.backgroundTertiary, borderRadius: r.full }]}>
              <Text variant="caption" color={colors.textTertiary}>{formatDate(item.createdAt)}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
          </View>
        </View>
        {item.treatment && (
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="medical-bag" size={14} color={colors.textTertiary} style={{ marginTop: 2 }} />
            <Text variant="bodySmall" color={colors.textSecondary} numberOfLines={2} style={{ marginLeft: 6, flex: 1 }}>
              {item.treatment}
            </Text>
          </View>
        )}

        {/* Teeth numbers */}
        {(item as any).teeth && (item as any).teeth.length > 0 && (
          <View style={[styles.infoRow, { marginTop: 4 }]}>
            <MaterialCommunityIcons name="tooth-outline" size={14} color={colors.info} style={{ marginTop: 2 }} />
            <Text variant="caption" color={colors.info} style={{ marginLeft: 6 }}>
              Teeth: {(item as any).teeth.join(', ')}
            </Text>
          </View>
        )}

        {item.notes && (
          <View style={[styles.infoRow, { marginTop: 4 }]}>
            <MaterialCommunityIcons name="note-text-outline" size={14} color={colors.textTertiary} style={{ marginTop: 2 }} />
            <Text variant="caption" color={colors.textTertiary} numberOfLines={1} style={{ marginLeft: 6, flex: 1 }}>
              {item.notes}
            </Text>
          </View>
        )}
        {item.attachments && item.attachments.length > 0 && (
          <View style={[styles.attachmentRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
            <MaterialCommunityIcons name="paperclip" size={14} color={colors.primary} />
            <Text variant="caption" color={colors.primary} style={{ marginLeft: 6 }}>
              {item.attachments.length} attachment{item.attachments.length !== 1 ? 's' : ''}
            </Text>
          </View>
        )}
      </Card>
    </View>
  );

  const renderPrescriptionItem = ({ item }: { item: Prescription }) => {
    const accent = getRxAccent(item.status);
    const iconBg = getRxIconBg(item.status);
    const medPreview = item.medications.slice(0, 2).map(m => m.name).join(', ');
    const moreCount = Math.max(0, item.medications.length - 2);

    let validDaysLeft: number | null = null;
    if (item.validUntil && item.status === 'active') {
      const diff = new Date(item.validUntil).getTime() - Date.now();
      if (diff > 0) validDaysLeft = Math.ceil(diff / (24 * 60 * 60 * 1000));
    }

    return (
      <Card
        style={{ ...styles.rxCard, borderLeftWidth: 4, borderLeftColor: accent }}
        onPress={() => navigation.navigate('PrescriptionDetail', { prescriptionId: item._id })}
      >
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <IconContainer icon="prescription" color={accent} bgColor={iconBg} size="md" />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">{item.diagnosis}</Text>
              <Text variant="caption" color={colors.textTertiary}>Dr. {stripDrPrefix(item.doctor?.name) || 'Unknown'}</Text>
            </View>
          </View>
          <StatusBadge status={item.status} colorKey={getPrescriptionStatusColor(item.status)} />
        </View>

        {medPreview && (
          <View style={[styles.medPreview, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
            <MaterialCommunityIcons name="pill" size={14} color={colors.primary} />
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginLeft: 6, flex: 1 }}>
              {medPreview}{moreCount > 0 ? ` +${moreCount} more` : ''}
            </Text>
          </View>
        )}

        <View style={styles.rxFooter}>
          <View style={[styles.pillBadge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
            <MaterialCommunityIcons name="pill" size={14} color={colors.primaryText} />
            <Text variant="bodySmall" color={colors.primaryText} style={{ marginLeft: 4 }}>
              {item.medications.length} med{item.medications.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {item.followUpRemindersEnabled && (
            <View style={[styles.pillBadge, { backgroundColor: colors.successLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="bell-ring" size={12} color={colors.success} />
              <Text variant="caption" color={colors.success} style={{ marginLeft: 4 }}>Reminders</Text>
            </View>
          )}

          {validDaysLeft !== null && (
            <View style={[styles.pillBadge, { backgroundColor: validDaysLeft <= 7 ? colors.warningLight : colors.backgroundTertiary, borderRadius: r.full }]}>
              <Text variant="caption" color={validDaysLeft <= 7 ? colors.warning : colors.textTertiary}>
                {validDaysLeft}d left
              </Text>
            </View>
          )}

          {!item.followUpRemindersEnabled && validDaysLeft === null && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name="calendar-outline" size={14} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                {formatDate(item.createdAt)}
              </Text>
            </View>
          )}
        </View>
      </Card>
    );
  };

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Health Records</Text>
          <View style={styles.headerStats}>
            <View style={styles.headerStatItem}>
              <Text variant="h4" color="#fff">{records.length}</Text>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Records</Text>
            </View>
            <View style={[styles.headerStatDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.headerStatItem}>
              <Text variant="h4" color="#fff">{prescriptions.length}</Text>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Prescriptions</Text>
            </View>
            <View style={[styles.headerStatDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.headerStatItem}>
              <Text variant="h4" color="#fff">{activeRx}</Text>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Active</Text>
            </View>
          </View>
        </View>
      </GradientHeader>

      <View style={styles.quickAccess}>
        <TouchableOpacity
          style={[styles.quickChip, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}
          onPress={() => navigation.navigate('CareTaskList')}
        >
          <MaterialCommunityIcons name="clipboard-check-outline" size={16} color={colors.primary} />
          <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>Care Tasks</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickChip, { backgroundColor: colors.infoLight, borderRadius: r.full }]}
          onPress={() => navigation.navigate('PrescriptionList')}
        >
          <MaterialCommunityIcons name="pill" size={16} color={colors.info} />
          <Text variant="caption" color={colors.info} style={{ marginLeft: 4 }}>Prescriptions</Text>
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
        <TabBar tabs={TABS} activeIndex={activeTab} onChange={setActiveTab} variant="pill" />
      </View>

      {loading ? (
        <ListSkeleton count={5} showFilters={false} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchData()} />
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {activeTab === 0 ? (
            <FlatList
              data={records}
              keyExtractor={(item) => item._id}
              renderItem={renderHistoryItem}
              contentContainerStyle={records.length === 0 ? { flex: 1 } : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 }}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
              ListEmptyComponent={
                <EmptyState
                  title="No medical history"
                  description="Your treatment records will appear here after your appointments."
                />
              }
            />
          ) : (
            <FlatList
              data={prescriptions}
              keyExtractor={(item) => item._id}
              renderItem={renderPrescriptionItem}
              contentContainerStyle={prescriptions.length === 0 ? { flex: 1 } : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 }}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
              ListEmptyComponent={
                <EmptyState
                  title="No prescriptions"
                  description="Your prescriptions will appear here."
                />
              }
            />
          )}
        </Animated.View>
      )}
    </SafeScreen>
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
  headerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  headerStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  headerStatDivider: {
    width: 1,
    height: 28,
  },
  quickAccess: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  timelineColumn: {
    alignItems: 'center',
    marginRight: 12,
    width: 40,
  },
  timelineDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    flex: 1,
    width: 2,
    marginTop: 4,
  },
  historyCard: {
    flex: 1,
    padding: 18,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  dateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginTop: 8,
  },
  rxCard: {
    marginBottom: 14,
    padding: 20,
    borderRadius: 20,
  },
  medPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginTop: 10,
  },
  rxFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
