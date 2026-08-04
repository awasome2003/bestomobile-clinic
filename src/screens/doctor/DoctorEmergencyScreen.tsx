/**
 * DoctorEmergencyScreen
 * ─────────────────────────────────────────────────────────────────
 * Live, socket-driven queue of pending emergency requests for on-call
 * doctors. Each card carries the patient's triage snippet and lets the
 * doctor Accept (auto-creates a paired VideoSession then routes to
 * VideoCall / SessionChat) or Decline (passes the request to other
 * on-duty doctors).
 *
 * Realtime contract:
 *   - Initial REST hydrate  via emergencyApi.list({ status: 'requested' })
 *   - emergency:new         → prepend to queue (animated insertion)
 *   - emergency:accepted    → remove (already handled by another doctor)
 *   - emergency:cancelled   → remove (patient cancelled)
 *   - emergency:ended       → remove
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Animated,
  Easing,
  RefreshControl,
  Alert,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Spinner,
  Avatar,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { emergencyApi } from '../../api/emergency.api';
import {
  onEmergencyLifecycle,
  offEmergencyLifecycle,
  type EmergencyLifecycleType,
  type EmergencyLifecyclePayload,
} from '../../api/socket';
import type { EmergencySession } from '../../types/models';
import type {
  DoctorTelemedicineStackParamList,
  ModalParamList,
  RootStackParamList,
} from '../../types/navigation';

type Nav = NativeStackNavigationProp<
  RootStackParamList & DoctorTelemedicineStackParamList & ModalParamList
>;

function timeAgo(iso?: string): string {
  if (!iso) return 'just now';
  const ms = Date.now() - new Date(iso).getTime();
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 60) return `${sec}s ago`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

/* ──────────────────────────────────────────────────────────── */

export function DoctorEmergencyScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const navigation = useNavigation<Nav>();

  const [sessions, setSessions] = useState<EmergencySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  // ── Pulse animation for the "LIVE" pip ───────────────────────
  const livePulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, {
          toValue: 0.35,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(livePulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [livePulse]);

  // Force re-render every 30s so "X min ago" stays accurate
  const [, forceTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // ── Initial hydrate ─────────────────────────────────────────
  const fetchPending = useCallback(async () => {
    try {
      setError('');
      const res = await emergencyApi.list({ status: 'requested', limit: 50 });
      const list = (res as any)?.data ?? [];
      // Newest first
      list.sort(
        (a: EmergencySession, b: EmergencySession) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      setSessions(list);
    } catch (err: any) {
      setError(err?.message || 'Could not load emergency queue');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchPending().finally(() => setLoading(false));
  }, [fetchPending]);

  // ── Realtime ────────────────────────────────────────────────
  useEffect(() => {
    const handler = (event: EmergencyLifecycleType, payload: EmergencyLifecyclePayload) => {
      if (event === 'emergency:new' && payload.session) {
        setSessions((prev) => {
          if (prev.some((s) => s._id === payload.sessionId)) return prev;
          return [payload.session as EmergencySession, ...prev];
        });
      } else if (
        event === 'emergency:accepted' ||
        event === 'emergency:cancelled' ||
        event === 'emergency:ended'
      ) {
        setSessions((prev) => prev.filter((s) => s._id !== payload.sessionId));
      }
    };
    onEmergencyLifecycle(handler);
    return () => offEmergencyLifecycle(handler);
  }, []);

  // ── Actions ─────────────────────────────────────────────────
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPending();
    setRefreshing(false);
  }, [fetchPending]);

  const handleAccept = useCallback(
    async (item: EmergencySession) => {
      setAcceptingId(item._id);
      try {
        const res = await emergencyApi.accept(item._id);
        const payload: any = (res as any)?.data ?? {};
        const videoSessionId = payload.videoSession || payload.videoSessionId;
        // Optimistically drop from the queue (the socket event will dedup)
        setSessions((prev) => prev.filter((s) => s._id !== item._id));
        if (item.type === 'video' && videoSessionId) {
          navigation.navigate('Modal', {
            screen: 'VideoCall',
            params: { sessionId: videoSessionId },
          } as any);
        } else if (item.type === 'chat') {
          navigation.navigate('Modal', {
            screen: 'SessionChat',
            params: {
              sessionId: videoSessionId ?? item._id,
              title: item.patient?.name ?? 'Emergency chat',
              subtitle: 'Emergency · live',
              role: 'doctor',
            },
          } as any);
        } else if (videoSessionId) {
          navigation.navigate('Modal', {
            screen: 'VideoCall',
            params: { sessionId: videoSessionId },
          } as any);
        }
      } catch (err: any) {
        Alert.alert('Could not accept', err?.message || 'The patient may have cancelled.');
      } finally {
        setAcceptingId(null);
      }
    },
    [navigation],
  );

  const handleDecline = useCallback((item: EmergencySession) => {
    Alert.alert(
      'Pass on this request?',
      'It stays in the queue for another doctor to pick up.',
      [
        { text: 'Stay here', style: 'cancel' },
        {
          text: 'Pass on',
          style: 'destructive',
          onPress: async () => {
            try {
              await emergencyApi.decline(item._id);
              setSessions((prev) => prev.filter((s) => s._id !== item._id));
            } catch (err: any) {
              Alert.alert('Could not pass on', err?.message || 'Please try again.');
            }
          },
        },
      ],
    );
  }, []);

  // ── Render ──────────────────────────────────────────────────
  const renderHeader = () => (
    <LinearGradient
      colors={['#7F1D1D', '#B91C1C', '#DC2626']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.header}
    >
      <View style={styles.headerTop}>
        <View>
          <View style={styles.liveRow}>
            <Animated.View style={[styles.livePip, { opacity: livePulse }]} />
            <Text variant="caption" color="#FCA5A5" style={styles.liveLabel}>
              LIVE QUEUE
            </Text>
          </View>
          <Text variant="h2" color="#fff" style={{ marginTop: 4 }}>
            Emergency requests
          </Text>
          <Text variant="caption" color="#FECACA" style={{ marginTop: 4 }}>
            {sessions.length === 0
              ? 'No one is waiting right now'
              : `${sessions.length} patient${sessions.length === 1 ? '' : 's'} waiting`}
          </Text>
        </View>
        <View style={styles.countBubble}>
          <Text variant="h2" color="#fff" style={{ fontWeight: '800' }}>
            {sessions.length}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );

  const renderItem = ({ item }: { item: EmergencySession }) => {
    const isAccepting = acceptingId === item._id;
    const typeIcon = item.type === 'video' ? 'video' : 'message-text';
    const typeLabel = item.type === 'video' ? 'Video call' : 'Secure chat';
    return (
      <Card style={{ ...styles.itemCard, padding: 0 }}>
        {/* Top strip with priority + waiting time */}
        <LinearGradient
          colors={['rgba(239,68,68,0.10)', 'rgba(239,68,68,0)']}
          style={styles.itemStrip}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={[styles.priorityPill, { backgroundColor: colors.error }]}>
            <MaterialCommunityIcons name="lightning-bolt" size={12} color="#fff" />
            <Text variant="caption" color="#fff" style={styles.priorityText}>
              URGENT
            </Text>
          </View>
          <Text variant="caption" color={colors.error} style={{ fontWeight: '700' }}>
            {timeAgo(item.createdAt)}
          </Text>
        </LinearGradient>

        <View style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          {/* Patient row */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar
              size="md"
              name={item.patient?.name || 'Patient'}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text variant="label" color={colors.textPrimary} style={{ fontWeight: '700' }}>
                {item.patient?.name || 'Patient'}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <MaterialCommunityIcons
                  name={typeIcon}
                  size={12}
                  color={colors.textTertiary}
                />
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                  Wants {typeLabel.toLowerCase()}
                </Text>
              </View>
            </View>
          </View>

          {/* Reason */}
          {item.reason ? (
            <View
              style={[
                styles.reasonBox,
                { backgroundColor: colors.backgroundTertiary, borderRadius: r.md },
              ]}
            >
              <MaterialCommunityIcons
                name="format-quote-open"
                size={16}
                color={colors.textTertiary}
              />
              <Text
                variant="caption"
                color={colors.textPrimary}
                style={{ flex: 1, marginLeft: 8, lineHeight: 18 }}
                numberOfLines={4}
              >
                {item.reason}
              </Text>
            </View>
          ) : null}

          {/* Actions */}
          <View style={styles.actionRow}>
            <Button
              title="Pass"
              onPress={() => handleDecline(item)}
              variant="ghost"
              style={{
                flex: 1,
                borderRadius: r.full,
                borderWidth: 1,
                borderColor: colors.border,
              }}
              leftIcon={
                <MaterialCommunityIcons
                  name="arrow-right-circle-outline"
                  size={16}
                  color={colors.textSecondary}
                />
              }
            />
            <Button
              title={isAccepting ? 'Accepting…' : 'Accept'}
              onPress={() => handleAccept(item)}
              loading={isAccepting}
              disabled={isAccepting || !!acceptingId}
              style={{
                flex: 2,
                borderRadius: r.full,
                backgroundColor: colors.error,
              }}
              leftIcon={
                <MaterialCommunityIcons name="phone-in-talk" size={16} color="#fff" />
              }
            />
          </View>
        </View>
      </Card>
    );
  };

  // ── Loading / error / empty ──────────────────────────────────
  if (loading) {
    return (
      <SafeScreen>
        {renderHeader()}
        <View style={styles.centerBox}>
          <Spinner size="large" />
        </View>
      </SafeScreen>
    );
  }

  if (error && sessions.length === 0) {
    return (
      <SafeScreen>
        {renderHeader()}
        <ErrorState error={error} onRetry={fetchPending} />
      </SafeScreen>
    );
  }

  return (
    <SafeScreen>
      <StatusBar barStyle="light-content" />
      <FlatList
        ListHeaderComponent={renderHeader()}
        data={sessions}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingBottom: 32,
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.error]}
            tintColor={colors.error}
            progressViewOffset={20}
          />
        }
        ListEmptyComponent={
          <View style={{ paddingTop: 40 }}>
            <EmptyState
              icon={<MaterialCommunityIcons name="medical-bag" size={48} color={colors.textTertiary} />}
              title="All clear"
              description="No emergency requests right now. We'll alert you the second one comes in."
            />
          </View>
        }
      />
    </SafeScreen>
  );
}

/* ───────────────────────── styles ───────────────────────── */

const styles = StyleSheet.create({
  // Header
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveRow: { flexDirection: 'row', alignItems: 'center' },
  livePip: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FCA5A5',
    marginRight: 6,
  },
  liveLabel: { fontWeight: '700', letterSpacing: 0.5 },
  countBubble: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },

  // Items
  itemCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    overflow: 'hidden',
  },
  itemStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  priorityText: {
    fontWeight: '700',
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  reasonBox: {
    flexDirection: 'row',
    padding: 12,
    marginTop: 12,
    alignItems: 'flex-start',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },

  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
