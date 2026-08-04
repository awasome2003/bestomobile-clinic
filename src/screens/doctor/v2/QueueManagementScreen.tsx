import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useFocusEffect } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Avatar, Button, Spinner, EmptyState, ErrorState, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { queueApi } from '../../../api/queue.api';
import { getSocket } from '../../../api/socket';

function getWaitTime(checkInTime: string): string {
  const diff = Math.floor((Date.now() - new Date(checkInTime).getTime()) / 60000);
  if (diff < 1) return 'Just now';
  if (diff < 60) return `${diff}m`;
  return `${Math.floor(diff / 60)}h ${diff % 60}m`;
}

export function QueueManagementScreen() {
  const { colors, radius: r } = useTheme();

  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async () => {
    try { setError(''); const res = await queueApi.getCurrent(); setEntries(res.data); }
    catch (err: any) { setError(err.message || 'Failed to load'); }
  }, []);

  useEffect(() => { setLoading(true); fetch().finally(() => setLoading(false)); }, [fetch]);

  useFocusEffect(useCallback(() => {
    const sock = getSocket();
    const handler = () => fetch();
    sock?.on('queue:updated', handler);
    return () => { sock?.off('queue:updated', handler); };
  }, [fetch]));

  const onRefresh = useCallback(async () => { setRefreshing(true); await fetch(); setRefreshing(false); }, [fetch]);

  const handleAction = async (id: string, action: 'call' | 'complete' | 'cancel') => {
    setActionLoading(id);
    try {
      if (action === 'call') await queueApi.callPatient(id);
      else if (action === 'complete') await queueApi.completeEntry(id);
      else await queueApi.cancelEntry(id);
      fetch();
    } catch (err: any) { /* silent */ }
    finally { setActionLoading(null); }
  };

  const waiting = entries.filter((e) => e.status === 'waiting').length;
  const active = entries.filter((e) => e.status === 'serving').length;
  const done = entries.filter((e) => e.status === 'completed').length;

  const renderItem = ({ item }: { item: any }) => {
    const isServing = item.status === 'serving';
    const isCompleted = item.status === 'completed';
    return (
      <Card style={[{ marginBottom: 8, marginHorizontal: 16 }, isServing && { borderLeftWidth: 4, borderLeftColor: colors.success }]}>
        <View style={styles.row}>
          <View style={[styles.token, { backgroundColor: isServing ? colors.success : isCompleted ? colors.textDisabled : colors.primary }]}>
            <Text variant="label" color="#fff" style={{ fontSize: 12 }}>{item.tokenNumber || '#'}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="body" style={{ fontWeight: '600' }}>{item.patient?.name || 'Patient'}</Text>
            <Text variant="caption" color={colors.textTertiary}>Wait: {getWaitTime(item.checkInTime || item.createdAt)}</Text>
            {item.priority && item.priority !== 'normal' && (
              <View style={[styles.priorityBadge, { backgroundColor: item.priority === 'emergency' ? colors.errorLight : colors.warningLight }]}>
                <Text variant="caption" color={item.priority === 'emergency' ? colors.error : colors.warning} style={{ fontSize: 10, fontWeight: '600' }}>{item.priority}</Text>
              </View>
            )}
          </View>
          {!isCompleted && (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {!isServing && (
                <TouchableOpacity onPress={() => handleAction(item._id, 'call')} disabled={actionLoading === item._id} style={[styles.actionBtn, { backgroundColor: colors.primaryLight }]}>
                  <MaterialCommunityIcons name="phone" size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
              {isServing && (
                <TouchableOpacity onPress={() => handleAction(item._id, 'complete')} disabled={actionLoading === item._id} style={[styles.actionBtn, { backgroundColor: colors.successLight }]}>
                  <MaterialCommunityIcons name="check" size={16} color={colors.success} />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => handleAction(item._id, 'cancel')} disabled={actionLoading === item._id} style={[styles.actionBtn, { backgroundColor: colors.errorLight }]}>
                <MaterialCommunityIcons name="close" size={16} color={colors.error} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Card>
    );
  };

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Queue" showBack />
      {/* Summary bar */}
      <View style={[styles.summaryBar, { borderBottomColor: colors.border }]}>
        {[
          { label: 'Waiting', value: waiting, color: colors.warning },
          { label: 'Active', value: active, color: colors.success },
          { label: 'Done', value: done, color: colors.textSecondary },
        ].map((s) => (
          <View key={s.label} style={styles.summaryItem}>
            <Text variant="h3" color={s.color}>{s.value}</Text>
            <Text variant="caption" color={colors.textTertiary}>{s.label}</Text>
          </View>
        ))}
      </View>
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={fetch} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={entries} keyExtractor={(i) => i._id} renderItem={renderItem}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={entries.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="Queue Empty" description="No patients in the queue" />}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  token: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  priorityBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 4 },
  actionBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  summaryBar: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  summaryItem: { alignItems: 'center' },
});
