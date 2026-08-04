import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Spinner, ErrorState, IconContainer, Avatar } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { withOpacity } from '../../../utils/color';

export function ComplianceSummaryScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<DoctorMoreStackParamList>>();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetchSummary = useCallback(async () => {
    try {
      setError('');
      const res = await doctorApi.getComplianceSummary();
      setData(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load compliance summary');
    }
  }, []);

  useEffect(() => { setLoading(true); fetchSummary().finally(() => setLoading(false)); }, [fetchSummary]);
  const onRefresh = useCallback(async () => { setRefreshing(true); await fetchSummary(); setRefreshing(false); }, [fetchSummary]);

  if (loading) return <SafeScreen noPadding><CollapsibleHeader scrollY={scrollY} title="Compliance" showBack /><Spinner fullScreen /></SafeScreen>;
  if (error && !data) return <SafeScreen noPadding><CollapsibleHeader scrollY={scrollY} title="Compliance" showBack /><ErrorState error={error} onRetry={fetchSummary} /></SafeScreen>;

  const overallRate = data?.overallComplianceRate ?? data?.complianceRate ?? 0;
  const totalPatients = data?.totalPatients ?? 0;
  const taskBreakdown = data?.taskBreakdown ?? data?.breakdown ?? {};
  const lowCompliancePatients = data?.lowCompliancePatients ?? data?.atRiskPatients ?? [];
  const rateColor = overallRate >= 80 ? colors.success : overallRate >= 50 ? colors.warning : colors.error;

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Compliance" showBack />
      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      >
        {/* Overall Rate */}
        <Card style={{ marginBottom: 16, alignItems: 'center', paddingVertical: 24 }}>
          <View style={[styles.rateCircle, { borderColor: rateColor }]}>
            <Text variant="h1" color={rateColor}>{Math.round(overallRate)}%</Text>
          </View>
          <Text variant="h4" style={{ marginTop: 12 }}>Overall Compliance Rate</Text>
          <Text variant="caption" color={colors.textTertiary}>
            Across {totalPatients} patient{totalPatients !== 1 ? 's' : ''}
          </Text>
        </Card>

        {/* Task Breakdown */}
        <Text variant="h4" style={{ marginBottom: 8 }}>Task Breakdown</Text>
        <View style={styles.breakdownRow}>
          <Card style={styles.breakdownCard}>
            <IconContainer icon="check-circle" color={colors.success} bgColor={colors.successLight} size="md" />
            <Text variant="h3" color={colors.success} style={{ marginTop: 8 }}>{taskBreakdown.completed ?? 0}</Text>
            <Text variant="caption" color={colors.textTertiary}>Completed</Text>
          </Card>
          <Card style={styles.breakdownCard}>
            <IconContainer icon="clock-outline" color={colors.warning} bgColor={colors.warningLight} size="md" />
            <Text variant="h3" color={colors.warning} style={{ marginTop: 8 }}>{taskBreakdown.pending ?? 0}</Text>
            <Text variant="caption" color={colors.textTertiary}>Pending</Text>
          </Card>
          <Card style={styles.breakdownCard}>
            <IconContainer icon="alert-circle" color={colors.error} bgColor={colors.errorLight} size="md" />
            <Text variant="h3" color={colors.error} style={{ marginTop: 8 }}>{taskBreakdown.overdue ?? 0}</Text>
            <Text variant="caption" color={colors.textTertiary}>Overdue</Text>
          </Card>
        </View>

        {/* Low Compliance Patients */}
        {lowCompliancePatients.length > 0 && (
          <>
            <Text variant="h4" style={{ marginTop: 8, marginBottom: 8 }}>Needs Attention</Text>
            {lowCompliancePatients.map((p: any) => {
              const pRate = p.complianceRate ?? 0;
              const pColor = pRate >= 50 ? colors.warning : colors.error;
              return (
                <Card key={p._id || p.patient?._id} variant="outlined" style={{ marginBottom: 8 }}
                  onPress={() => {
                    const patientId = p.patient?._id || p._id;
                    if (patientId) {
                      const parent = (navigation as any).getParent?.();
                      if (parent) parent.navigate('PatientsTab', { screen: 'PatientCompliance', params: { patientId } });
                    }
                  }}
                >
                  <View style={styles.patientRow}>
                    <Avatar name={p.patient?.name || p.name || 'Patient'} size={36} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="body" style={{ fontWeight: '600' }}>{p.patient?.name || p.name || 'Unknown'}</Text>
                      <Text variant="caption" color={colors.textTertiary}>
                        {p.pendingTasks ?? 0} pending, {p.overdueTasks ?? 0} overdue
                      </Text>
                    </View>
                    <View style={[styles.rateBadge, { backgroundColor: withOpacity(pColor, 0.12), borderRadius: r.sm }]}>
                      <Text variant="label" color={pColor}>{Math.round(pRate)}%</Text>
                    </View>
                  </View>
                </Card>
              );
            })}
          </>
        )}
      </Animated.ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  rateCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
  breakdownRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  breakdownCard: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  patientRow: { flexDirection: 'row', alignItems: 'center' },
  rateBadge: { paddingHorizontal: 10, paddingVertical: 4 },
});
