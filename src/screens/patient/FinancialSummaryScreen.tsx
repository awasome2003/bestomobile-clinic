import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl, Animated } from 'react-native';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, ErrorState, StatCard, ProgressBar, SectionCard, InfoRow } from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import { formatINR } from '../../utils/currency';

interface FinancialData {
  totalBilled: number;
  totalPaid: number;
  totalPending: number;
  totalOverdue: number;
  totalOutstanding: number;
  invoiceCount: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  availableCredit: number;
  ledgerBalance: number;
}

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function FinancialSummaryScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [data, setData] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchSummary = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.getFinancialSummary(activePatientId);
      // Defensive unwrap: res is { success, data } after interceptor; fallback if data is missing
      const raw = res.data ?? res;
      setData({
        totalBilled: raw.totalBilled ?? 0,
        totalPaid: raw.totalPaid ?? 0,
        totalPending: raw.totalPending ?? 0,
        totalOverdue: raw.totalOverdue ?? 0,
        totalOutstanding: raw.totalOutstanding ?? 0,
        invoiceCount: raw.invoiceCount ?? 0,
        paidCount: raw.paidCount ?? 0,
        pendingCount: raw.pendingCount ?? 0,
        overdueCount: raw.overdueCount ?? 0,
        availableCredit: raw.availableCredit ?? 0,
        ledgerBalance: raw.ledgerBalance ?? 0,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load financial summary');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  const onRefresh = () => { setRefreshing(true); fetchSummary(true); };

  if (loading) return <SafeScreen noPadding><DetailSkeleton showHeader sections={3} /></SafeScreen>;
  if (error || !data) {
    return <SafeScreen><ErrorState error={error || 'No data'} onRetry={() => fetchSummary()} /></SafeScreen>;
  }

  const collectionRate = (data.totalBilled || 0) > 0 ? Math.round(((data.totalPaid || 0) / data.totalBilled) * 100) : 0;
  const outstanding = (data.totalPending || 0) + (data.totalOverdue || 0);

  return (
    <SafeScreen noPadding>
      {/* Gradient Header with total billed hero */}
      <GradientHeader height={170}>
        <View style={styles.headerContent}>
          <Text variant="caption" color="rgba(255,255,255,0.7)">Total Billed</Text>
          <Text variant="h1" color="#fff" style={{ marginTop: 4 }}>{formatINR(data.totalBilled)}</Text>
          <View style={{ marginTop: 10 }}>
            <View style={styles.headerProgressLabel}>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Collection Rate</Text>
              <Text variant="label" color="#fff">{collectionRate}%</Text>
            </View>
            <View style={[styles.headerTrack, { borderRadius: r.full }]}>
              <View style={[styles.headerFill, { width: `${collectionRate}%`, borderRadius: r.full }]} />
            </View>
          </View>
        </View>
      </GradientHeader>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Stats Grid */}
        <AnimatedSection delay={0}>
          <View style={styles.grid}>
            <StatCard
              icon="file-document-outline"
              value={formatINR(data.totalBilled)}
              label="Total Billed"
              color={colors.primary}
              bgColor={colors.primaryLight}
              style={styles.statItem}
            />
            <StatCard
              icon="check-circle-outline"
              value={formatINR(data.totalPaid)}
              label="Total Paid"
              color={colors.success}
              bgColor={colors.successLight}
              style={styles.statItem}
            />
            <StatCard
              icon="clock-outline"
              value={formatINR(data.totalPending)}
              label="Pending"
              color={colors.warning}
              bgColor={colors.warningLight}
              style={styles.statItem}
            />
            <StatCard
              icon="alert-circle-outline"
              value={formatINR(data.totalOverdue)}
              label="Overdue"
              color={colors.error}
              bgColor={colors.errorLight}
              style={styles.statItem}
            />
          </View>
        </AnimatedSection>

        {/* Payment Breakdown */}
        <AnimatedSection delay={200}>
          <SectionCard
            icon="chart-pie"
            iconColor={colors.info}
            iconBg={colors.infoLight}
            title="Payment Breakdown"
            style={{ marginBottom: s.md }}
          >
            <InfoRow icon="percent" iconColor={colors.success} label="Collection Rate" value={`${collectionRate}%`} variant="highlighted" />
            <InfoRow icon="cash-minus" iconColor={colors.warning} label="Outstanding" value={formatINR(outstanding)} />
            <InfoRow icon="file-document-multiple-outline" iconColor={colors.primary} label="Total Invoices" value={`${data.invoiceCount ?? 0}`} variant="highlighted" />
            <InfoRow icon="check-all" iconColor={colors.success} label="Paid Invoices" value={`${data.paidCount ?? 0}`} />
            <InfoRow icon="clock-alert-outline" iconColor={colors.error} label="Overdue Invoices" value={`${data.overdueCount ?? 0}`} variant="highlighted" />

            {data.totalBilled > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>Payment Progress</Text>
                <ProgressBar
                  value={data.totalPaid}
                  max={data.totalBilled}
                  color={colors.success}
                  height={10}
                  showLabel
                  animated
                />
              </View>
            )}
          </SectionCard>
        </AnimatedSection>
      </ScrollView>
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
  headerProgressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerFill: {
    height: 8,
    backgroundColor: '#fff',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    width: '48%',
    marginBottom: 12,
  },
});
