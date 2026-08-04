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
import { invoiceApi, Invoice } from '../../api/invoice.api';
import { formatDate } from '../../utils/date';
import { formatINR } from '../../utils/currency';

type Props = NativeStackScreenProps<DoctorPatientsStackParamList, 'InvoiceList'>;

const STATUS_FILTERS = [
  { key: '', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'sent', label: 'Sent' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'partially_paid', label: 'Partial' },
  { key: 'draft', label: 'Draft' },
];

const STATUS_COLOR_MAP: Record<string, { colorKey: string }> = {
  paid: { colorKey: 'success' },
  sent: { colorKey: 'info' },
  overdue: { colorKey: 'error' },
  partially_paid: { colorKey: 'warning' },
  draft: { colorKey: 'textTertiary' },
  cancelled: { colorKey: 'error' },
  refunded: { colorKey: 'warning' },
};

const STATUS_ICONS: Record<string, string> = {
  paid: 'check-circle',
  sent: 'send',
  overdue: 'alert-circle',
  partially_paid: 'progress-clock',
  draft: 'file-document-edit-outline',
  cancelled: 'close-circle',
  refunded: 'cash-refund',
};

export function InvoiceListScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();
  const { patientId } = route.params;

  const [filter, setFilter] = useState('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchInvoices = useCallback(
    async (pageNum: number, statusFilter: string, append = false) => {
      try {
        setError('');
        const params: any = { page: pageNum, limit: 20, patient: patientId };
        if (statusFilter) params.status = statusFilter;
        const res = await invoiceApi.list(params);
        if (append) {
          setInvoices((prev) => [...prev, ...res.data]);
        } else {
          setInvoices(res.data);
        }
        setHasMore(res.meta.hasNextPage);
      } catch (err: any) {
        setError(err.message || 'Failed to load invoices');
      }
    },
    [patientId],
  );

  useEffect(() => {
    setPage(1);
    setLoading(true);
    fetchInvoices(1, filter).finally(() => setLoading(false));
  }, [filter, fetchInvoices]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await fetchInvoices(1, filter);
    setRefreshing(false);
  }, [filter, fetchInvoices]);

  const onEndReached = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    setPage(nextPage);
    await fetchInvoices(nextPage, filter, true);
    setLoadingMore(false);
  }, [hasMore, loadingMore, loading, page, filter, fetchInvoices]);

  const getStatusStyle = (status: string) => {
    const key = STATUS_COLOR_MAP[status]?.colorKey || 'textTertiary';
    return { color: (colors as any)[key], bg: (colors as any)[`${key}Light`] || colors.backgroundSecondary };
  };

  const renderItem = ({ item }: { item: Invoice }) => {
    const statusStyle = getStatusStyle(item.status);
    return (
      <Card
        style={{ marginBottom: s.sm, marginHorizontal: s.md }}
        onPress={() => navigation.navigate('InvoiceDetail', { invoiceId: item._id })}
      >
        <View style={styles.itemRow}>
          <IconContainer
            icon={STATUS_ICONS[item.status] || 'receipt'}
            color={statusStyle.color}
            bgColor={statusStyle.bg}
            size="md"
          />
          <View style={[styles.info, { marginLeft: 12 }]}>
            <Text variant="label" numberOfLines={1}>
              #{item.invoiceNumber}
            </Text>
            <Text variant="bodySmall" color={colors.textPrimary} style={{ marginTop: 2 }}>
              {formatINR(item.totalAmount)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <MaterialCommunityIcons name="calendar" size={12} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                {item.createdAt ? formatDate(item.createdAt) : '--'}
              </Text>
              {item.dueDate ? (
                <>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8 }}>
                    Due: {formatDate(item.dueDate)}
                  </Text>
                </>
              ) : null}
            </View>
          </View>
          <View style={[styles.statusChip, { backgroundColor: statusStyle.bg }]}>
            <Text variant="caption" color={statusStyle.color} style={{ textTransform: 'capitalize' }}>
              {item.status.replace('_', ' ')}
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
      <Header title="Invoices" />

      {loading ? (
        <Spinner fullScreen />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchInvoices(1, filter)} />
      ) : (
        <FlatList
          data={invoices}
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
            invoices.length === 0 ? styles.emptyContainer : { paddingBottom: 24 }
          }
          ListEmptyComponent={
            <EmptyState
              title="No Invoices Found"
              description={
                filter
                  ? `No ${filter.replace('_', ' ')} invoices for this patient`
                  : 'No invoices for this patient'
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
