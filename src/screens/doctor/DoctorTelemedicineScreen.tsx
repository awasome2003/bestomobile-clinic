/**
 * DoctorTelemedicineScreen
 * ─────────────────────────────────────────────────────────────────
 * Doctor's telemedicine command center. Three tabs:
 *
 *   Live     — Currently active video sessions (status='active')
 *   Waiting  — Scheduled / waiting / requested sessions to start soon
 *   History  — Recently ended / cancelled / no-show / expired sessions
 *
 * Realtime: subscribes to video lifecycle events to keep counts and
 * cards fresh without polling. Each card opens VideoCall when tapped.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  RefreshControl,
  FlatList,
  Animated,
  Easing,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text,
  Card,
  Spinner,
  EmptyState,
  ErrorState,
  Avatar,
  Button,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { telemedicineApi, type PresenceStatus } from '../../api/telemedicine.api';
import {
  onVideoLifecycle,
  offVideoLifecycle,
  type VideoLifecycleType,
  type VideoLifecyclePayload,
} from '../../api/socket';
import { usePresenceStore } from '../../store/presence.store';
import type { VideoSession } from '../../types/models';
import type {
  DoctorTelemedicineStackParamList,
  ModalParamList,
  RootStackParamList,
} from '../../types/navigation';

type Nav = NativeStackNavigationProp<
  RootStackParamList & DoctorTelemedicineStackParamList & ModalParamList
>;

type TabKey = 'live' | 'waiting' | 'history';

const TABS: Array<{ key: TabKey; label: string; icon: string }> = [
  { key: 'live',    label: 'Live',    icon: 'broadcast' },
  { key: 'waiting', label: 'Waiting', icon: 'timer-sand' },
  { key: 'history', label: 'History', icon: 'history' },
];

const STATUS_BUCKET: Record<TabKey, string[]> = {
  live: ['active', 'paused'],
  waiting: ['requested', 'scheduled', 'waiting'],
  history: ['ended', 'cancelled', 'expired', 'no_show'],
};

function formatWhen(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const absMin = Math.abs(Math.round(diffMs / 60000));
  if (absMin < 1) return diffMs >= 0 ? 'starting now' : 'just ended';
  if (Math.abs(diffMs) < 3600_000) {
    return diffMs > 0 ? `in ${absMin}m` : `${absMin}m ago`;
  }
  return d.toLocaleString(undefined, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusKey(status: string): TabKey | null {
  if (STATUS_BUCKET.live.includes(status)) return 'live';
  if (STATUS_BUCKET.waiting.includes(status)) return 'waiting';
  if (STATUS_BUCKET.history.includes(status)) return 'history';
  return null;
}

/* ──────────────────────────────────────────────────────────── */

export function DoctorTelemedicineScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();

  const [tab, setTab] = useState<TabKey>('live');
  const [byTab, setByTab] = useState<Record<TabKey, VideoSession[]>>({
    live: [],
    waiting: [],
    history: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Doctor presence (read from store, write via API)
  const myStatus = usePresenceStore((st) => st.myStatus);
  const setMyStatus = usePresenceStore((st) => st.setMyStatus);

  // ── Fetch ────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    try {
      setError('');
      const res = await telemedicineApi.list({
        role: 'doctor',
        page: 1,
        limit: 100,
        sort: '-updatedAt',
      } as any);
      const list = (res as any)?.data ?? [];
      const next: Record<TabKey, VideoSession[]> = { live: [], waiting: [], history: [] };
      for (const item of list as VideoSession[]) {
        const k = statusKey(item.status);
        if (k) next[k].push(item);
      }
      setByTab(next);
    } catch (err: any) {
      setError(err?.message || 'Could not load telemedicine sessions');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchAll().finally(() => setLoading(false));
  }, [fetchAll]);

  // ── Realtime updates ────────────────────────────────────────
  useEffect(() => {
    const handler = (event: VideoLifecycleType, payload: VideoLifecyclePayload) => {
      // Re-fetch on lifecycle transitions — cheap and keeps tab counts perfect
      if (
        event === 'video:peer-joined' ||
        event === 'video:peer-left' ||
        event === 'video:call-ended' ||
        event === 'video:reconnecting'
      ) {
        fetchAll();
      }
    };
    onVideoLifecycle(handler);
    return () => offVideoLifecycle(handler);
  }, [fetchAll]);

  // ── Actions ─────────────────────────────────────────────────
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  }, [fetchAll]);

  const openCall = useCallback(
    (session: VideoSession) => {
      navigation.navigate('Modal', {
        screen: 'VideoCall',
        params: { sessionId: session._id },
      } as any);
    },
    [navigation],
  );

  const openChat = useCallback(
    (session: VideoSession) => {
      navigation.navigate('Modal', {
        screen: 'SessionChat',
        params: {
          sessionId: session._id,
          title: session.patient?.name ?? 'Patient',
          subtitle: 'Session messages',
          role: 'doctor',
        },
      } as any);
    },
    [navigation],
  );

  const setPresence = useCallback(
    async (next: PresenceStatus) => {
      const prev = myStatus;
      setMyStatus(next); // optimistic
      try {
        await telemedicineApi.setPresence(next);
      } catch {
        setMyStatus(prev); // rollback
      }
    },
    [myStatus, setMyStatus],
  );

  // ── Render ──────────────────────────────────────────────────
  const sessions = byTab[tab];
  const liveCount = byTab.live.length;
  const waitingCount = byTab.waiting.length;

  return (
    <SafeScreen>
      <StatusBar barStyle="light-content" />

      {/* Hero */}
      <LinearGradient
        colors={['#1F3D68', '#2E5FA2', '#1F3D68']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View>
            <Text variant="caption" color="rgba(255,255,255,0.7)" style={{ fontWeight: '600' }}>
              TELEMEDICINE
            </Text>
            <Text variant="h2" color="#fff" style={{ marginTop: 2 }}>
              Sessions
            </Text>
          </View>
          <PresenceToggle status={myStatus} onChange={setPresence} />
        </View>

        <View style={styles.heroStatsRow}>
          <HeroStat label="Live now" value={liveCount} accent="#86EFAC" />
          <View style={styles.heroDivider} />
          <HeroStat label="Waiting" value={waitingCount} accent="#FBBF24" />
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {TABS.map((t) => {
          const active = tab === t.key;
          const count = byTab[t.key].length;
          return (
            <TouchableOpacity
              key={t.key}
              activeOpacity={0.8}
              onPress={() => setTab(t.key)}
              style={[
                styles.tabBtn,
                active && { backgroundColor: colors.primary },
              ]}
            >
              <MaterialCommunityIcons
                name={t.icon}
                size={16}
                color={active ? '#fff' : colors.textSecondary}
              />
              <Text
                variant="labelSmall"
                color={active ? '#fff' : colors.textPrimary}
                style={{ marginLeft: 6, fontWeight: '700' }}
              >
                {t.label}
              </Text>
              {count > 0 && (
                <View
                  style={[
                    styles.tabBadge,
                    {
                      backgroundColor: active ? 'rgba(255,255,255,0.22)' : colors.backgroundTertiary,
                    },
                  ]}
                >
                  <Text
                    variant="caption"
                    color={active ? '#fff' : colors.textSecondary}
                    style={{ fontWeight: '700' }}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.centerBox}>
          <Spinner size="large" />
        </View>
      ) : error && sessions.length === 0 ? (
        <ErrorState error={error} onRetry={fetchAll} />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(s) => s._id}
          renderItem={({ item }) => (
            <SessionCard
              session={item}
              tab={tab}
              onJoin={() => openCall(item)}
              onChat={() => openChat(item)}
            />
          )}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 32,
          }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={{ paddingTop: 40 }}>
              <EmptyState
                icon={
                  <MaterialCommunityIcons
                    name={tab === 'history' ? 'history' : tab === 'waiting' ? 'timer-sand-empty' : 'video-off'}
                    size={48}
                    color={colors.textTertiary}
                  />
                }
                title={
                  tab === 'live'
                    ? 'No live sessions'
                    : tab === 'waiting'
                    ? 'Nothing waiting'
                    : 'Nothing in history yet'
                }
                description={
                  tab === 'live'
                    ? 'Active video calls will appear here as patients join.'
                    : tab === 'waiting'
                    ? 'Scheduled telemedicine sessions for you will land here.'
                    : 'Past sessions show up here once they end.'
                }
              />
            </View>
          }
        />
      )}
    </SafeScreen>
  );
}

/* ───────────────────────── sub-components ───────────────────────── */

function HeroStat({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="h1" color="#fff" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: accent, marginRight: 6 }} />
        <Text variant="caption" color="rgba(255,255,255,0.85)" style={{ fontWeight: '600' }}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const PRESENCE_OPTIONS: Array<{ key: PresenceStatus; label: string; color: string; icon: string }> = [
  { key: 'online',  label: 'Online',  color: '#10B981', icon: 'circle' },
  { key: 'busy',    label: 'In call', color: '#EF4444', icon: 'phone-in-talk' },
  { key: 'dnd',     label: 'DND',     color: '#F59E0B', icon: 'minus-circle' },
  { key: 'offline', label: 'Offline', color: '#9CA3AF', icon: 'circle-outline' },
];

function PresenceToggle({
  status,
  onChange,
}: {
  status: PresenceStatus;
  onChange: (next: PresenceStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = PRESENCE_OPTIONS.find((p) => p.key === status) ?? PRESENCE_OPTIONS[3];
  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setOpen((v) => !v)}
        style={styles.presenceBtn}
      >
        <View style={[styles.presenceDot, { backgroundColor: current.color }]} />
        <Text variant="labelSmall" color="#fff" style={{ fontWeight: '700' }}>
          {current.label}
        </Text>
        <MaterialCommunityIcons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#fff"
          style={{ marginLeft: 2 }}
        />
      </TouchableOpacity>
      {open && (
        <View style={styles.presenceMenu}>
          {PRESENCE_OPTIONS.map((p) => {
            const active = p.key === status;
            return (
              <TouchableOpacity
                key={p.key}
                activeOpacity={0.7}
                onPress={() => {
                  onChange(p.key);
                  setOpen(false);
                }}
                style={[
                  styles.presenceItem,
                  active && { backgroundColor: 'rgba(46,95,162,0.08)' },
                ]}
              >
                <View style={[styles.presenceDot, { backgroundColor: p.color, marginRight: 10 }]} />
                <Text variant="labelSmall" color="#0B1720" style={{ flex: 1, fontWeight: '600' }}>
                  {p.label}
                </Text>
                {active && (
                  <MaterialCommunityIcons name="check" size={16} color="#2E5FA2" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

function SessionCard({
  session,
  tab,
  onJoin,
  onChat,
}: {
  session: VideoSession;
  tab: TabKey;
  onJoin: () => void;
  onChat: () => void;
}) {
  const { colors, radius: r } = useTheme();
  const accent =
    session.status === 'active'
      ? colors.success
      : session.status === 'cancelled' || session.status === 'expired' || session.status === 'no_show'
      ? colors.error
      : colors.primary;

  const showJoin = tab === 'live' || tab === 'waiting';

  return (
    <Card style={{ ...styles.sessionCard, padding: 0 }}>
      <View style={[styles.sessionStrip, { backgroundColor: `${accent}14` }]}>
        <View style={[styles.sessionDot, { backgroundColor: accent }]} />
        <Text variant="caption" color={accent} style={{ fontWeight: '700' }}>
          {session.status.toUpperCase().replace('_', ' ')}
        </Text>
        <View style={{ flex: 1 }} />
        <Text variant="caption" color={colors.textTertiary}>
          {formatWhen(
            session.startedAt ||
              session.scheduledAt ||
              session.endedAt ||
              session.updatedAt ||
              session.createdAt,
          )}
        </Text>
      </View>

      <TouchableOpacity activeOpacity={0.7} onPress={onJoin} style={{ padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Avatar size="md" name={session.patient?.name ?? 'Patient'} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="label" color={colors.textPrimary} style={{ fontWeight: '700' }}>
              {session.patient?.name || 'Patient'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              <MaterialCommunityIcons
                name={
                  session.type === 'emergency'
                    ? 'lightning-bolt'
                    : session.type === 'follow_up'
                    ? 'calendar-refresh'
                    : 'video'
                }
                size={12}
                color={colors.textTertiary}
              />
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                {session.type === 'emergency'
                  ? 'Emergency'
                  : session.type === 'follow_up'
                  ? 'Follow-up'
                  : 'Scheduled'}
              </Text>
              {session.duration ? (
                <>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginHorizontal: 6 }}>
                    ·
                  </Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {Math.round(session.duration / 60)}m
                  </Text>
                </>
              ) : null}
            </View>
          </View>
        </View>

        {session.reason ? (
          <Text
            variant="caption"
            color={colors.textSecondary}
            style={{ marginTop: 10, lineHeight: 18 }}
            numberOfLines={2}
          >
            "{session.reason}"
          </Text>
        ) : null}

        <View style={styles.sessionActions}>
          <Button
            title="Chat"
            onPress={onChat}
            variant="ghost"
            style={{
              flex: 1,
              borderRadius: r.full,
              borderWidth: 1,
              borderColor: colors.border,
            }}
            leftIcon={
              <MaterialCommunityIcons name="message-text-outline" size={16} color={colors.textSecondary} />
            }
          />
          {showJoin && (
            <Button
              title={session.status === 'active' ? 'Re-join call' : 'Start call'}
              onPress={onJoin}
              style={{
                flex: 2,
                borderRadius: r.full,
                backgroundColor: colors.primary,
              }}
              leftIcon={<MaterialCommunityIcons name="video" size={16} color="#fff" />}
            />
          )}
        </View>
      </TouchableOpacity>
    </Card>
  );
}

/* ───────────────────────── styles ───────────────────────── */

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  heroDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginHorizontal: 12,
  },

  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: -16,
    padding: 4,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 999,
  },
  tabBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Presence
  presenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  presenceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  presenceMenu: {
    position: 'absolute',
    top: 36,
    right: 0,
    width: 168,
    paddingVertical: 6,
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    zIndex: 50,
  },
  presenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  // Session card
  sessionCard: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  sessionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sessionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  sessionActions: {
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
