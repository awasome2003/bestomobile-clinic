import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, FlatList, StyleSheet, RefreshControl,
  Animated, TouchableOpacity,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, Chip, EmptyState, ErrorState, IconContainer, GradientHeader,
} from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { AccessLogEntry } from '../../types/models';
import type { PatientProfileStackParamList } from '../../types/navigation';
import { formatDateTime } from '../../utils/date';
import { formatStatus } from '../../utils/status-colors';
import { stripDrPrefix } from '../../utils/doctorName';

const ACCESS_TYPE_CONFIG: Record<string, { icon: string; colorKey: string; bgKey: string }> = {
  view: { icon: 'eye-outline', colorKey: 'info', bgKey: 'infoLight' },
  download: { icon: 'download-outline', colorKey: 'primary', bgKey: 'primaryLight' },
  share: { icon: 'share-variant-outline', colorKey: 'warning', bgKey: 'warningLight' },
  export: { icon: 'export-variant', colorKey: 'success', bgKey: 'successLight' },
};

const DATE_FILTERS = ['All', 'Last 7 days', 'Last 30 days'] as const;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function AccessLogScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<PatientProfileStackParamList>>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [entries, setEntries] = useState<AccessLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('All');

  const fetchLog = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.getAccessLog(activePatientId);
      setEntries(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load access log');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchLog(); }, [fetchLog]);

  const onRefresh = () => { setRefreshing(true); fetchLog(true); };

  const filtered = useMemo(() => {
    if (dateFilter === 'All') return entries;
    const days = dateFilter === 'Last 7 days' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return entries.filter(e => new Date(e.createdAt).getTime() >= cutoff);
  }, [entries, dateFilter]);

  const getAccessorName = (entry: AccessLogEntry): string => {
    if (entry.accessedBy) return `Dr. ${stripDrPrefix(entry.accessedBy.name)}`;
    if (entry.shareToken) return 'Share link';
    return 'Unknown';
  };

  const getConfig = (type: string) => {
    const cfg = ACCESS_TYPE_CONFIG[type] || { icon: 'circle-outline', colorKey: 'textTertiary', bgKey: 'backgroundSecondary' };
    return {
      icon: cfg.icon,
      color: (colors as any)[cfg.colorKey] || colors.textTertiary,
      bg: (colors as any)[cfg.bgKey] || colors.backgroundSecondary,
    };
  };

  // Group entries by date
  const flatData = useMemo(() => {
    const dateMap = new Map<string, AccessLogEntry[]>();

    for (const entry of filtered) {
      const d = new Date(entry.createdAt);
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      let key: string;
      if (d.toDateString() === today.toDateString()) key = 'Today';
      else if (d.toDateString() === yesterday.toDateString()) key = 'Yesterday';
      else key = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

      if (!dateMap.has(key)) dateMap.set(key, []);
      dateMap.get(key)!.push(entry);
    }

    const result: Array<{ type: 'header'; title: string } | { type: 'item'; data: AccessLogEntry }> = [];
    for (const [title, data] of dateMap) {
      result.push({ type: 'header', title });
      for (const entry of data) {
        result.push({ type: 'item', data: entry });
      }
    }
    return result;
  }, [filtered]);

  const renderFlatItem = ({ item }: { item: typeof flatData[number] }) => {
    if (item.type === 'header') {
      return (
        <View style={styles.dateHeader}>
          <Text variant="labelSmall" color={colors.textTertiary}>{item.title}</Text>
        </View>
      );
    }

    const entry = item.data;
    const cfg = getConfig(entry.accessType);

    return (
      <Card
        variant="elevated"
        style={styles.card}
        onPress={() => navigation.navigate('AccessLogDetail', { entry })}
      >
        <View style={styles.cardRow}>
          <View style={styles.timelineCol}>
            <View style={[styles.timelineDot, { backgroundColor: cfg.bg, borderColor: cfg.color }]}>
              <MaterialCommunityIcons name={cfg.icon} size={16} color={cfg.color} />
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="label">{getAccessorName(entry)}</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  {formatDateTime(entry.createdAt)}
                </Text>
              </View>
              <View style={[styles.typeBadge, { backgroundColor: cfg.bg, borderRadius: r.full }]}>
                <Text variant="caption" color={cfg.color}>{formatStatus(entry.accessType)}</Text>
              </View>
            </View>

            <View style={[styles.resourceRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <MaterialCommunityIcons name="folder-outline" size={14} color={colors.textTertiary} />
                <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: 6 }}>
                  {formatStatus(entry.resource)}
                </Text>
              </View>
              {entry.ipAddress && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="web" size={13} color={colors.textTertiary} />
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                    {entry.ipAddress}
                  </Text>
                </View>
              )}
            </View>

            {entry.shareToken && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <MaterialCommunityIcons name="link-variant" size={14} color={colors.warning} />
                <Text variant="caption" color={colors.warning} style={{ marginLeft: 4 }}>
                  Via share link
                </Text>
              </View>
            )}
          </View>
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
            <Text variant="h2" color="#fff">Access Log</Text>
          </View>
        </GradientHeader>
        <ErrorState error={error} onRetry={() => fetchLog()} />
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
          <Text variant="h2" color="#fff">Access Log</Text>
          <Text variant="bodySmall" color="rgba(255,255,255,0.7)">
            {entries.length} record{entries.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </GradientHeader>
      <FlatList
        data={flatData}
        keyExtractor={(item, idx) => item.type === 'header' ? `h-${item.title}` : `i-${(item as any).data._id}`}
        renderItem={renderFlatItem}
        contentContainerStyle={filtered.length === 0 ? { flex: 1, paddingHorizontal: 20 } : { paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <AnimatedSection delay={100}>
            <View style={styles.filterRow}>
              {DATE_FILTERS.map(f => (
                <Chip
                  key={f}
                  label={f}
                  selected={dateFilter === f}
                  onPress={() => setDateFilter(f)}
                />
              ))}
            </View>
          </AnimatedSection>
        }
        ListEmptyComponent={
          <EmptyState title="No access logs" description="Records of who accessed your data will appear here." />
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
  dateHeader: {
    paddingVertical: 8,
    paddingTop: 16,
  },
  card: {
    marginBottom: 10,
    borderRadius: 20,
  },
  cardRow: {
    flexDirection: 'row',
  },
  timelineCol: {
    width: 40,
    alignItems: 'center',
    marginRight: 8,
  },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 8,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    marginTop: 10,
  },
});
