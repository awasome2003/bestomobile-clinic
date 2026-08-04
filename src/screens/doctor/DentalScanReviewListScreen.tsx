import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import {
  Text, Card, StatusBadge, Spinner, EmptyState, ErrorState,
  IconContainer, TabBar,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { dentalScanApi } from '../../api/dentalScan.api';
import type { DentalScan } from '../../types/models';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';

type Nav = NativeStackNavigationProp<DoctorScheduleStackParamList, 'DentalScanReviewList'>;

const TAB_KEYS = ['pending', 'all', 'reviewed'] as const;
const TAB_LABELS = ['Pending Review', 'All Scans', 'Reviewed'];

const STATUS_LABELS: Record<string, { label: string; colorKey: string }> = {
  capturing:  { label: 'Capturing',  colorKey: 'default' },
  processing: { label: 'Analyzing',  colorKey: 'info' },
  completed:  { label: 'Completed',  colorKey: 'success' },
  failed:     { label: 'Failed',     colorKey: 'error' },
};

export function DentalScanReviewListScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, spacing: s } = useTheme();

  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const activeTab = TAB_KEYS[activeTabIndex];
  const [scans, setScans] = useState<DentalScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchScans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { sort: '-createdAt' };
      if (activeTab === 'pending') params.pendingReview = 'true';
      else if (activeTab === 'reviewed') params.hasReview = 'true';

      const res = await dentalScanApi.list(params);
      setScans(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load scans');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchScans(true);
  };

  const renderItem = ({ item }: { item: DentalScan }) => {
    const statusCfg = STATUS_LABELS[item.status] || STATUS_LABELS.capturing;
    const imageCount = item.images?.length || 0;
    const patientName = typeof item.patient === 'object' ? item.patient.name : 'Patient';
    const patientId = typeof item.patient === 'object' ? item.patient.patientId : null;
    const scanTypeLabel = item.scanType
      ? item.scanType.charAt(0).toUpperCase() + item.scanType.slice(1)
      : 'General';

    return (
      <Card
        variant="outlined"
        style={{ marginBottom: s.sm }}
        onPress={() => navigation.navigate('DentalScanReviewDetail', { scanId: item._id })}
      >
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <IconContainer
              icon="tooth-outline"
              color={colors.primary}
              bgColor={colors.primaryLight}
              size="sm"
            />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">
                {patientName}
              </Text>
              <Text variant="caption" color={colors.textTertiary}>
                {patientId ? `ID: ${patientId} — ` : ''}
                {formatDate(item.createdAt)}
              </Text>
            </View>
          </View>
          <StatusBadge status={statusCfg.label} colorKey={statusCfg.colorKey} />
        </View>

        <View style={[styles.cardFooter, { marginTop: s.sm }]}>
          <Text variant="caption" color={colors.textTertiary}>
            {scanTypeLabel} scan
          </Text>
          <Text variant="caption" color={colors.textTertiary}>
            {imageCount} image{imageCount !== 1 ? 's' : ''}
          </Text>
        </View>
      </Card>
    );
  };

  return (
    <SafeScreen>
      <Header title="Scan Reviews" />

      <TabBar
        tabs={TAB_LABELS}
        activeIndex={activeTabIndex}
        onChange={setActiveTabIndex}
        variant="pill"
      />

      {loading ? (
        <Spinner fullScreen />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchScans()} />
      ) : (
        <FlatList
          data={scans}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: s.md, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title={activeTab === 'pending' ? 'No pending reviews' : 'No scans found'}
              description={
                activeTab === 'pending'
                  ? 'All dental scans have been reviewed.'
                  : 'Dental scan submissions will appear here.'
              }
            />
          }
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
