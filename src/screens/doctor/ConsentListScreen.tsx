import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorPatientsStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import {
  Text,
  Card,
  Chip,
  Spinner,
  EmptyState,
  ErrorState,
  IconContainer,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { consentApi, Consent } from '../../api/consent.api';
import { formatDate } from '../../utils/date';

type Props = NativeStackScreenProps<DoctorPatientsStackParamList, 'ConsentList'>;

const STATUS_FILTERS = [
  { key: '', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'revoked', label: 'Revoked' },
  { key: 'expired', label: 'Expired' },
];

const TYPE_LABELS: Record<string, string> = {
  data_sharing: 'Data Sharing',
  treatment: 'Treatment',
  research: 'Research',
  marketing: 'Marketing',
};

const TYPE_ICONS: Record<string, string> = {
  data_sharing: 'share-variant',
  treatment: 'medical-bag',
  research: 'flask-outline',
  marketing: 'bullhorn-outline',
};

export function ConsentListScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const { patientId } = route.params;

  const [filter, setFilter] = useState('');
  const [consents, setConsents] = useState<Consent[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchConsents = useCallback(
    async (pageNum: number, statusFilter: string, append = false) => {
      try {
        setError('');
        const params: any = { page: pageNum, limit: 20, patient: patientId };
        if (statusFilter) params.status = statusFilter;
        const res = await consentApi.list(params);
        if (append) {
          setConsents((prev) => [...prev, ...res.data]);
        } else {
          setConsents(res.data);
        }
        setHasMore(res.meta.hasNextPage);
      } catch (err: any) {
        setError(err.message || 'Failed to load consents');
      }
    },
    [patientId],
  );

  useEffect(() => {
    setPage(1);
    setLoading(true);
    fetchConsents(1, filter).finally(() => setLoading(false));
  }, [filter, fetchConsents]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await fetchConsents(1, filter);
    setRefreshing(false);
  }, [filter, fetchConsents]);

  const onEndReached = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    setPage(nextPage);
    await fetchConsents(nextPage, filter, true);
    setLoadingMore(false);
  }, [hasMore, loadingMore, loading, page, filter, fetchConsents]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return { color: colors.success, bg: colors.successLight };
      case 'revoked': return { color: colors.error, bg: colors.errorLight };
      case 'expired': return { color: colors.warning, bg: colors.warningLight };
      default: return { color: colors.textTertiary, bg: colors.backgroundSecondary };
    }
  };

  const renderItem = ({ item }: { item: Consent }) => {
    const statusColor = getStatusColor(item.status);
    return (
      <Card
        style={{ marginBottom: s.sm, marginHorizontal: s.md }}
        onPress={() => navigation.navigate('ConsentDetail', { consentId: item._id })}
      >
        <View style={styles.itemRow}>
          <IconContainer
            icon={TYPE_ICONS[item.consentType] || 'file-document-outline'}
            color={colors.primary}
            bgColor={colors.primaryLight}
            size="md"
          />
          <View style={[styles.info, { marginLeft: 12 }]}>
            <Text variant="label" numberOfLines={1}>
              {TYPE_LABELS[item.consentType] || item.consentType}
            </Text>
            {item.purpose ? (
              <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {item.purpose}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Text variant="caption" color={colors.textTertiary}>
                {item.scope === 'read_write' ? 'Read & Write' : 'Read Only'}
              </Text>
              {item.grantedAt ? (
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8 }}>
                  {formatDate(item.grantedAt)}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={[styles.statusChip, { backgroundColor: statusColor.bg }]}>
            <Text variant="caption" color={statusColor.color}>
              {item.status}
            </Text>
          </View>
        </View>
      </Card>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={{ paddingVertical: 16 }}>
        <Spinner size="small" />
      </View>
    );
  };

  const renderHeader = () => (
    <View style={{ paddingHorizontal: s.md, paddingBottom: s.sm }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 0 }}>
        {STATUS_FILTERS.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            selected={filter === f.key}
            onPress={() => setFilter(f.key)}
          />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeScreen>
      <Header title="Patient Consents" />

      {loading ? (
        <Spinner fullScreen />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchConsents(1, filter)} />
      ) : (
        <FlatList
          data={consents}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          contentContainerStyle={
            consents.length === 0 ? styles.emptyContainer : { paddingBottom: 24 }
          }
          ListEmptyComponent={
            <EmptyState
              title="No Consents Found"
              description={
                filter
                  ? `No ${filter} consents for this patient`
                  : 'No consent records for this patient'
              }
            />
          }
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  emptyContainer: {
    flex: 1,
  },
});
