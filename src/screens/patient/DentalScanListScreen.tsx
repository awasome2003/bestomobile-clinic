import React, { useCallback, useEffect, useState } from 'react';
import {
  View, FlatList, StyleSheet, RefreshControl,
  Animated, TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, StatusBadge, EmptyState, ErrorState,
  FloatingActionButton, IconContainer,
} from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { dentalScanApi } from '../../api/dentalScan.api';
import { usePatientStore } from '../../store/patient.store';
import type { DentalScan } from '../../types/models';
import type { PatientHealthStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';

type Nav = NativeStackNavigationProp<PatientHealthStackParamList, 'DentalScanList'>;

const STATUS_LABELS: Record<string, { label: string; colorKey: string }> = {
  capturing: { label: 'Capturing', colorKey: 'default' },
  processing: { label: 'Analyzing', colorKey: 'info' },
  completed: { label: 'Completed', colorKey: 'success' },
  failed: { label: 'Failed', colorKey: 'error' },
};

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function DentalScanListScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, spacing: s, radius: r } = useTheme();

  const [scans, setScans] = useState<DentalScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const fetchScans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      // Scope to the active profile so a guardian sees the selected
      // dependent's scans rather than every family member's at once.
      const res = await dentalScanApi.list({
        sort: '-createdAt',
        ...(activePatientId ? { patientId: activePatientId } : {}),
      });
      setScans(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dental scans');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // Refetches when the guardian switches profile.
  }, [activePatientId]);

  useEffect(() => { fetchScans(); }, [fetchScans]);

  const onRefresh = () => { setRefreshing(true); fetchScans(true); };

  const navigateToResult = (scanId: string) => {
    (navigation as any).navigate('Modal', { screen: 'DentalScanResult', params: { scanId } });
  };

  const navigateToCamera = () => {
    (navigation as any).navigate('Modal', { screen: 'DentalScanCamera' });
  };

  const getTotalAngles = (scan: DentalScan) =>
    (scan as any).scanMode === 'classic_5angle' ? 5 : 3;

  /* ── Latest Scan Hero Card ── */
  const renderHeroScan = (scan: DentalScan) => {
    const statusCfg = STATUS_LABELS[scan.status] || STATUS_LABELS.capturing;
    const imageCount = scan.images?.length || 0;
    const totalAngles = getTotalAngles(scan);
    const hasReview = !!scan.doctorReview?.verdict;

    return (
      <AnimatedSection delay={100}>
        <Card
          variant="elevated"
          style={styles.heroCard}
          onPress={() => navigateToResult(scan._id)}
        >
          <View style={styles.heroHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <IconContainer icon="tooth-outline" color={colors.primary} bgColor={colors.primaryLight} size="lg" />
              <View style={{ marginLeft: 14, flex: 1 }}>
                <Text variant="label">Latest Scan</Text>
                <Text variant="caption" color={colors.textTertiary}>{formatDate(scan.createdAt)}</Text>
              </View>
            </View>
            <StatusBadge status={statusCfg.label} colorKey={statusCfg.colorKey} />
          </View>

          {/* Info badges */}
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="camera" size={13} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                {imageCount}/{totalAngles} images
              </Text>
            </View>

            {scan.status === 'completed' && (
              <View style={[styles.badge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                <MaterialCommunityIcons name="clipboard-check-outline" size={13} color={colors.primary} />
                <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>View Results</Text>
              </View>
            )}

            {hasReview && (
              <View style={[styles.badge, { backgroundColor: colors.infoLight, borderRadius: r.full }]}>
                <MaterialCommunityIcons name="doctor" size={13} color={colors.info} />
                <Text variant="caption" color={colors.info} style={{ marginLeft: 4 }}>
                  {scan.doctorReview!.verdict}
                </Text>
              </View>
            )}
          </View>
        </Card>
      </AnimatedSection>
    );
  };

  /* ── Compact Scan Card ── */
  const renderScanItem = ({ item }: { item: DentalScan }) => {
    const statusCfg = STATUS_LABELS[item.status] || STATUS_LABELS.capturing;
    const imageCount = item.images?.length || 0;
    const totalAngles = getTotalAngles(item);
    const hasReview = !!item.doctorReview?.verdict;

    return (
      <Card
        variant="elevated"
        style={styles.scanCard}
        onPress={() => navigateToResult(item._id)}
      >
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <IconContainer icon="tooth-outline" color={colors.primary} bgColor={colors.primaryLight} size="md" />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">Dental Scan</Text>
              <Text variant="caption" color={colors.textTertiary}>{formatDate(item.createdAt)}</Text>
            </View>
          </View>
          <StatusBadge status={statusCfg.label} colorKey={statusCfg.colorKey} />
        </View>

        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
            <MaterialCommunityIcons name="camera" size={13} color={colors.textTertiary} />
            <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
              {imageCount}/{totalAngles}
            </Text>
          </View>

          {item.status === 'completed' && (
            <View style={[styles.badge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="clipboard-check-outline" size={13} color={colors.primary} />
              <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>View Results</Text>
            </View>
          )}

          {hasReview && (
            <View style={[styles.badge, { backgroundColor: colors.infoLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="doctor" size={13} color={colors.info} />
              <Text variant="caption" color={colors.info} style={{ marginLeft: 4 }}>{item.doctorReview!.verdict}</Text>
            </View>
          )}
        </View>
      </Card>
    );
  };

  if (loading) {
    return <SafeScreen noPadding><ListSkeleton count={4} /></SafeScreen>;
  }

  if (error) {
    return (
      <SafeScreen noPadding>
        <View style={styles.headerSection}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h1">Dental Scans</Text>
        </View>
        <ErrorState error={error} onRetry={() => fetchScans()} />
      </SafeScreen>
    );
  }

  const latestScan = scans.length > 0 ? scans[0] : null;
  const previousScans = scans.slice(1);

  return (
    <SafeScreen noPadding>
      <FlatList
        data={previousScans}
        keyExtractor={item => item._id}
        renderItem={renderScanItem}
        contentContainerStyle={scans.length === 0 ? { flex: 1, padding: 20 } : { paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            {/* Header */}
            <AnimatedSection delay={0}>
              <View style={styles.headerSection}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                  <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text variant="h1">Dental Scans</Text>
                  <Text variant="bodySmall" color={colors.textSecondary}>
                    {scans.length} scan{scans.length !== 1 ? 's' : ''} recorded
                  </Text>
                </View>
              </View>
            </AnimatedSection>

            {/* Latest Scan Hero */}
            {latestScan && renderHeroScan(latestScan)}

            {/* Previous scans title */}
            {previousScans.length > 0 && (
              <AnimatedSection delay={200}>
                <View style={styles.sectionHeader}>
                  <Text variant="h3" color={colors.textSecondary}>Previous Scans</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {previousScans.length} scan{previousScans.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              </AnimatedSection>
            )}
          </View>
        }
        ListEmptyComponent={
          scans.length === 0 ? (
            <EmptyState
              title="No dental scans yet"
              description="Use the camera to scan your teeth and get AI-powered dental analysis."
            />
          ) : null
        }
      />
      <FloatingActionButton icon="camera" onPress={navigateToCamera} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 8,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  heroCard: {
    marginBottom: 20,
    borderRadius: 20,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  scanCard: {
    marginBottom: 12,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
