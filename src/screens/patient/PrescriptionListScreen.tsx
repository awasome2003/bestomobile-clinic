import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, FlatList, StyleSheet, RefreshControl,
  Animated, TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, StatusBadge, Chip, EmptyState,
  ErrorState, IconContainer, GradientHeader,
} from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { Prescription } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { getPrescriptionStatusColor } from '../../utils/status-colors';
import { stripDrPrefix } from '../../utils/doctorName';

type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'PrescriptionList'>;

const FILTERS = ['All', 'Active', 'Completed', 'Cancelled'] as const;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function PrescriptionListScreen() {
  const { colors, spacing: s, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('All');

  const fetchPrescriptions = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.listPrescriptions(activePatientId);
      setPrescriptions(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load prescriptions');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchPrescriptions(); }, [fetchPrescriptions]);

  const onRefresh = () => { setRefreshing(true); fetchPrescriptions(true); };

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: prescriptions.length, Active: 0, Completed: 0, Cancelled: 0 };
    for (const p of prescriptions) {
      if (p.status === 'active') c.Active++;
      else if (p.status === 'completed') c.Completed++;
      else if (p.status === 'cancelled') c.Cancelled++;
    }
    return c;
  }, [prescriptions]);

  const filtered = useMemo(() => {
    if (filter === 'All') return prescriptions;
    return prescriptions.filter(p => p.status === filter.toLowerCase());
  }, [prescriptions, filter]);

  const getRxAccent = (status: string) => {
    if (status === 'active') return colors.success;
    if (status === 'cancelled') return colors.error;
    return colors.textTertiary;
  };

  const getRxIconBg = (status: string) => {
    if (status === 'active') return colors.successLight;
    if (status === 'cancelled') return colors.errorLight;
    return colors.backgroundSecondary;
  };

  const renderItem = ({ item }: { item: Prescription }) => {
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
        variant="elevated"
        style={{ ...styles.rxCard, borderLeftWidth: 4, borderLeftColor: accent }}
        onPress={() => navigation.navigate('PrescriptionDetail', { prescriptionId: item._id })}
      >
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <IconContainer icon="prescription" color={accent} bgColor={iconBg} size="md" />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">{item.diagnosis}</Text>
              <Text variant="caption" color={colors.textTertiary}>
                Dr. {stripDrPrefix(item.doctor.name)}
                {item.doctor.specialization ? ` · ${item.doctor.specialization}` : ''}
              </Text>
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

        <View style={styles.footer}>
          <View style={[styles.badge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
            <MaterialCommunityIcons name="pill" size={14} color={colors.primary} />
            <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>
              {item.medications.length} med{item.medications.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {item.followUpRemindersEnabled && (
            <View style={[styles.badge, { backgroundColor: colors.successLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="bell-ring" size={12} color={colors.success} />
              <Text variant="caption" color={colors.success} style={{ marginLeft: 4 }}>Reminders</Text>
            </View>
          )}

          {validDaysLeft !== null && (
            <View style={[styles.badge, { backgroundColor: validDaysLeft <= 7 ? colors.warningLight : colors.backgroundSecondary, borderRadius: r.full }]}>
              <Text variant="caption" color={validDaysLeft <= 7 ? colors.warning : colors.textTertiary}>
                {validDaysLeft}d left
              </Text>
            </View>
          )}

          <View style={{ flex: 1 }} />
          <Text variant="caption" color={colors.textTertiary}>{formatDate(item.createdAt)}</Text>
        </View>
      </Card>
    );
  };

  if (loading) {
    return <SafeScreen noPadding><ListSkeleton count={5} /></SafeScreen>;
  }

  if (error) {
    return (
      <SafeScreen noPadding>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Prescriptions</Text>
          </View>
        </GradientHeader>
        <ErrorState error={error} onRetry={() => fetchPrescriptions()} />
      </SafeScreen>
    );
  }

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Prescriptions</Text>
          <Text variant="bodySmall" color="rgba(255,255,255,0.7)">
            {prescriptions.length} total · {counts.Active} active
          </Text>
        </View>
      </GradientHeader>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={filtered.length === 0 ? { flex: 1 } : { paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <AnimatedSection delay={100}>
            <View style={styles.filterRow}>
              {FILTERS.map(f => (
                <Chip
                  key={f}
                  label={`${f} (${counts[f] || 0})`}
                  selected={filter === f}
                  onPress={() => setFilter(f)}
                />
              ))}
            </View>
          </AnimatedSection>
        }
        ListEmptyComponent={
          <EmptyState
            title="No prescriptions"
            description={filter !== 'All' ? `No ${filter.toLowerCase()} prescriptions found.` : 'Your prescriptions will appear here.'}
          />
        }
      />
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
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 6,
    marginBottom: 8,
  },
  rxCard: {
    marginBottom: 14,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  medPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginTop: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
