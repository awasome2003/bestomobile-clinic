/**
 * DoctorChatInboxScreen
 * ─────────────────────────────────────────────────────────────────
 * Inbox-style list of all sessions the doctor has chat history with.
 * Each row shows the patient, last-message preview, time, and unread
 * badge. Tapping opens SessionChat as a modal.
 *
 * Real-time:
 *   - chat:message  → bumps unread count + last preview for that
 *                     thread (already wired in chat.store via socket.ts)
 *   - chat:read     → drains the unread count when the *other* user
 *                     reads our latest message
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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text,
  Card,
  Avatar,
  EmptyState,
  ErrorState,
  Spinner,
  SearchBar,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { telemedicineApi } from '../../api/telemedicine.api';
import { useChatStore, type ChatThread } from '../../store/chat.store';
import { onChatMessage, offChatMessage } from '../../api/socket';
import type { VideoSession } from '../../types/models';
import type {
  DoctorTelemedicineStackParamList,
  ModalParamList,
  RootStackParamList,
} from '../../types/navigation';

type Nav = NativeStackNavigationProp<
  RootStackParamList & DoctorTelemedicineStackParamList & ModalParamList
>;

interface InboxRow {
  session: VideoSession;
  thread?: ChatThread;
  // Resolved preview/last-time picked from thread or the session itself
  preview: string;
  lastAt: string;
  unread: number;
}

function relativeTime(iso?: string): string {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 60) return 'now';
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/* ──────────────────────────────────────────────────────────── */

export function DoctorChatInboxScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();

  const [sessions, setSessions] = useState<VideoSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const threads = useChatStore((st) => st.threads);

  // Force a re-render when chat store changes drive new previews
  const [, tick] = useState(0);

  // ── Fetch ───────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    try {
      setError('');
      const res = await telemedicineApi.list({
        role: 'doctor',
        limit: 100,
        sort: '-updatedAt',
      } as any);
      const list = (res as any)?.data ?? [];
      setSessions(list as VideoSession[]);
    } catch (err: any) {
      setError(err?.message || 'Could not load chat threads');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchSessions().finally(() => setLoading(false));
  }, [fetchSessions]);

  // Bump tick whenever any chat:message lands so previews refresh
  useEffect(() => {
    const handler = () => tick((n) => n + 1);
    onChatMessage(handler);
    return () => offChatMessage(handler);
  }, []);

  // ── Build rows from sessions + thread cache ─────────────────
  const rows: InboxRow[] = useMemo(() => {
    const list = sessions.map((session) => {
      const t = threads[session._id];
      const lastMsg = t?.messages?.[t.messages.length - 1];
      const preview =
        lastMsg?.content ||
        (lastMsg?.type === 'file' ? 'File attachment' : '') ||
        session.reason ||
        'No messages yet';
      const lastAt =
        t?.lastMessageAt ||
        session.endedAt ||
        session.updatedAt ||
        session.createdAt ||
        '';
      return {
        session,
        thread: t,
        preview,
        lastAt,
        unread: t?.unreadCount ?? 0,
      };
    });
    list.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
    if (search.trim()) {
      const q = search.toLowerCase();
      return list.filter(
        (row) =>
          row.session.patient?.name?.toLowerCase().includes(q) ||
          row.preview.toLowerCase().includes(q),
      );
    }
    return list;
  }, [sessions, threads, search]);

  const totalUnread = rows.reduce((sum, r) => sum + r.unread, 0);

  // ── Actions ─────────────────────────────────────────────────
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchSessions();
    setRefreshing(false);
  }, [fetchSessions]);

  const openThread = useCallback(
    (row: InboxRow) => {
      navigation.navigate('Modal', {
        screen: 'SessionChat',
        params: {
          sessionId: row.session._id,
          title: row.session.patient?.name ?? 'Patient',
          subtitle:
            row.session.type === 'emergency'
              ? 'Emergency session'
              : row.session.type === 'follow_up'
              ? 'Follow-up session'
              : 'Telemedicine session',
          role: 'doctor',
        },
      } as any);
    },
    [navigation],
  );

  // ── Render ──────────────────────────────────────────────────
  const renderRow = ({ item }: { item: InboxRow }) => {
    const { session, preview, lastAt, unread } = item;
    const hasUnread = unread > 0;
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={() => openThread(item)}>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={styles.avatarWrap}>
            <Avatar size="md" name={session.patient?.name ?? 'Patient'} />
            {session.status === 'active' && <View style={[styles.activeDot, { borderColor: colors.surface }]} />}
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text
                variant="label"
                color={colors.textPrimary}
                style={{ flex: 1, fontWeight: hasUnread ? '700' : '600' }}
                numberOfLines={1}
              >
                {session.patient?.name || 'Patient'}
              </Text>
              <Text
                variant="caption"
                color={hasUnread ? colors.primary : colors.textTertiary}
                style={{ fontWeight: hasUnread ? '700' : '500', marginLeft: 8 }}
              >
                {relativeTime(lastAt)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              {session.type === 'emergency' && (
                <View style={[styles.typePill, { backgroundColor: colors.errorLight }]}>
                  <MaterialCommunityIcons name="lightning-bolt" size={10} color={colors.error} />
                  <Text variant="caption" color={colors.error} style={styles.typePillText}>
                    URGENT
                  </Text>
                </View>
              )}
              <Text
                variant="caption"
                color={hasUnread ? colors.textPrimary : colors.textSecondary}
                style={{
                  flex: 1,
                  fontWeight: hasUnread ? '600' : '400',
                }}
                numberOfLines={1}
              >
                {preview}
              </Text>
              {hasUnread && (
                <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                  <Text variant="caption" color="#fff" style={{ fontWeight: '700', fontSize: 11 }}>
                    {unread > 99 ? '99+' : unread}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeScreen>
      <StatusBar barStyle="light-content" />

      {/* Hero */}
      <LinearGradient
        colors={['#1F3D68', '#2E5FA2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text variant="caption" color="rgba(255,255,255,0.7)" style={{ fontWeight: '600' }}>
              MESSAGES
            </Text>
            <Text variant="h2" color="#fff" style={{ marginTop: 2 }}>
              Chat inbox
            </Text>
            <Text variant="caption" color="rgba(255,255,255,0.85)" style={{ marginTop: 4 }}>
              {totalUnread > 0
                ? `${totalUnread} unread message${totalUnread === 1 ? '' : 's'}`
                : 'You\u2019re all caught up'}
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <MaterialCommunityIcons name="forum-outline" size={28} color="#fff" />
          </View>
        </View>
      </LinearGradient>

      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by patient or message"
        />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <Spinner size="large" />
        </View>
      ) : error && rows.length === 0 ? (
        <ErrorState error={error} onRetry={fetchSessions} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.session._id}
          renderItem={renderRow}
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={{ paddingTop: 40 }}>
              <EmptyState
                icon={<MaterialCommunityIcons name="message-outline" size={48} color={colors.textTertiary} />}
                title="No conversations yet"
                description="Patient chats from telemedicine sessions will appear here."
              />
            </View>
          }
        />
      )}
    </SafeScreen>
  );
}

/* ───────────────────────── styles ───────────────────────── */

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarWrap: {
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  typePillText: {
    fontWeight: '700',
    letterSpacing: 0.4,
    marginLeft: 3,
    fontSize: 10,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
