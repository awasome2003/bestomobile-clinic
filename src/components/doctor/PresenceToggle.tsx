/**
 * Doctor Presence Toggle (mobile).
 *
 * Mirrors the web `<PresenceToggle />` pattern:
 *   1. Shows a pill button with a colored dot + current-status label
 *   2. Tap opens a bottom-sheet style modal listing the 4 presence options
 *   3. On change → optimistically updates `usePresenceStore.myStatus`
 *   4. POSTs `/telemedicine/presence` → backend broadcasts `presence:change`
 *   5. Subscribes to `onPresenceChange` so status updates made from other
 *      devices (web, another mobile) reconcile into this UI.
 *
 * Only meaningful for doctors — parent screens should conditionally mount it.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Modal as RNModal,
  Animated,
  Easing,
  Dimensions,
  ViewStyle,
} from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { usePresenceStore } from '../../store/presence.store';
import { useAuthStore } from '../../store/auth.store';
import { telemedicineApi, PresenceStatus } from '../../api/telemedicine.api';
import { onPresenceChange, offPresenceChange, initSocket } from '../../api/socket';

interface StatusMeta {
  value: PresenceStatus;
  label: string;
  hint: string;
  dotColor: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
}

function useStatusOptions(): StatusMeta[] {
  const { colors } = useTheme();
  return useMemo<StatusMeta[]>(() => [
    {
      value: 'online',
      label: 'Online',
      hint: 'Available for calls',
      dotColor: colors.success,
      bgColor: colors.successLight,
      textColor: colors.success,
      borderColor: colors.success,
    },
    {
      value: 'busy',
      label: 'In a call',
      hint: 'Currently on a call',
      dotColor: colors.error,
      bgColor: colors.errorLight,
      textColor: colors.error,
      borderColor: colors.error,
    },
    {
      value: 'dnd',
      label: 'Do not disturb',
      hint: 'Silence incoming calls',
      dotColor: colors.warning,
      bgColor: colors.warningLight,
      textColor: colors.warning,
      borderColor: colors.warning,
    },
    {
      value: 'offline',
      label: 'Offline',
      hint: 'Not accepting calls',
      dotColor: colors.textTertiary,
      bgColor: colors.backgroundSecondary,
      textColor: colors.textSecondary,
      borderColor: colors.border,
    },
  ], [colors]);
}

interface Props {
  /** Compact mode — shows only the dot + chevron, no label text. */
  compact?: boolean;
  /** Extra container style (margin/positioning). */
  style?: ViewStyle;
}

export function PresenceToggle({ compact = false, style }: Props) {
  const { colors, radius: r, spacing: s, shadows: sh } = useTheme();
  const options = useStatusOptions();

  const myStatus = usePresenceStore((st) => st.myStatus);
  const setMyStatus = usePresenceStore((st) => st.setMyStatus);
  const upsertPresence = usePresenceStore((st) => st.upsert);
  const user = useAuthStore((st) => st.user);
  const userId = user?._id;

  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pulse = useRef(new Animated.Value(0)).current;

  // ── Ensure socket is up ──
  useEffect(() => { initSocket(); }, []);

  // ── Hydrate my presence from the server snapshot on first mount ──
  // Covers the case where the user opened the app mid-session (e.g. after
  // backgrounding). If the snapshot fails we just keep the default 'offline'.
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    telemedicineApi.getPresenceSnapshot().then((res) => {
      if (cancelled) return;
      const snap = (res as unknown as { data?: { doctors?: Array<{ userId: string; status: PresenceStatus }>; receptionists?: Array<{ userId: string; status: PresenceStatus }> } })?.data;
      const all = [...(snap?.doctors || []), ...(snap?.receptionists || [])];
      const mine = all.find((e) => String(e.userId) === String(userId));
      if (mine?.status) setMyStatus(mine.status);
    }).catch(() => { /* ignore — fallback to default */ });
    return () => { cancelled = true; };
  }, [userId, setMyStatus]);

  // ── Subscribe to presence broadcasts so other-device changes reflect here ──
  useEffect(() => {
    if (!userId) return undefined;
    const handler = (payload: { userId?: string; status?: PresenceStatus } = {}) => {
      if (!payload.userId || !payload.status) return;
      if (String(payload.userId) !== String(userId)) return;
      if (payload.status !== myStatus) setMyStatus(payload.status);
    };
    onPresenceChange(handler);
    return () => offPresenceChange(handler);
  }, [userId, myStatus, setMyStatus]);

  // ── Pulse animation when online ──
  useEffect(() => {
    if (myStatus !== 'online') {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [myStatus, pulse]);

  const current = useMemo<StatusMeta>(
    () => options.find((o) => o.value === myStatus) ?? options[3],
    [options, myStatus],
  );

  const change = useCallback(async (next: PresenceStatus) => {
    if (saving || next === myStatus) { setOpen(false); return; }
    const prev = myStatus;

    // Optimistic local update
    setMyStatus(next);
    if (userId) upsertPresence({ userId, status: next, role: user?.role, name: user?.name });
    setOpen(false);
    setSaving(true);
    setError(null);

    try {
      await telemedicineApi.setPresence(next);
    } catch (err: unknown) {
      // Rollback
      setMyStatus(prev);
      if (userId) upsertPresence({ userId, status: prev, role: user?.role, name: user?.name });
      const message = err instanceof Error ? err.message : 'Could not update presence';
      setError(message);
    } finally {
      setSaving(false);
    }
  }, [saving, myStatus, userId, user?.role, user?.name, setMyStatus, upsertPresence]);

  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] });

  return (
    <View style={[{ position: 'relative' }, style]}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Presence: ${current.label}. Tap to change.`}
        style={({ pressed }) => [
          styles.pill,
          {
            borderRadius: r.full,
            borderColor: current.borderColor,
            backgroundColor: current.bgColor,
            paddingVertical: s.xs,
            paddingHorizontal: compact ? s.sm : s.md,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={styles.dotWrap}>
          <View style={[styles.dot, { backgroundColor: current.dotColor }]} />
          {myStatus === 'online' && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.dot,
                styles.pulseRing,
                {
                  backgroundColor: current.dotColor,
                  opacity: pulseOpacity,
                  transform: [{ scale: pulseScale }],
                },
              ]}
            />
          )}
        </View>

        {!compact && (
          <Text variant="labelSmall" color={current.textColor} style={{ marginLeft: s.xs }}>
            {current.label}
          </Text>
        )}

        {saving && (
          <ActivityIndicator
            size="small"
            color={current.textColor}
            style={{ marginLeft: s.xs }}
          />
        )}
      </Pressable>

      <RNModal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderRadius: r.xl,
                padding: s.md,
                ...sh.xl,
              },
            ]}
          >
            <Text variant="labelSmall" color={colors.textTertiary} style={{ marginBottom: s.sm, letterSpacing: 1 }}>
              SET YOUR STATUS
            </Text>

            {options.map((opt) => {
              const isActive = opt.value === myStatus;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => change(opt.value)}
                  android_ripple={{ color: colors.backgroundSecondary }}
                  style={({ pressed }) => [
                    styles.option,
                    {
                      borderRadius: r.lg,
                      paddingVertical: s.sm,
                      paddingHorizontal: s.md,
                      backgroundColor: isActive ? colors.backgroundSecondary : 'transparent',
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View style={[styles.dot, { backgroundColor: opt.dotColor }]} />
                  <View style={{ flex: 1, marginLeft: s.sm }}>
                    <Text variant="label">{opt.label}</Text>
                    <Text variant="caption" color={colors.textTertiary}>{opt.hint}</Text>
                  </View>
                  {isActive && (
                    <Text variant="labelSmall" color={colors.primary}>Active</Text>
                  )}
                </Pressable>
              );
            })}

            {error && (
              <View style={{
                marginTop: s.sm,
                backgroundColor: colors.errorLight,
                borderRadius: r.md,
                padding: s.sm,
              }}>
                <Text variant="caption" color={colors.error}>{error}</Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </RNModal>
    </View>
  );
}

const SCREEN_HEIGHT = Dimensions.get('window').height;

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 32,
  },
  dotWrap: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pulseRing: {
    position: 'absolute',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(11,16,21,0.45)',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  sheet: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
});

export default PresenceToggle;
