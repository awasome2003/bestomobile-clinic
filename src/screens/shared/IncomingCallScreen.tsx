import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Animated,
  Easing,
  Vibration,
  Platform,
} from 'react-native';
import notifee from '@notifee/react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ModalParamList } from '../../types/navigation';
import { Text, Avatar } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIncomingCallStore } from '../../store/incomingCall.store';
import { telemedicineApi } from '../../api/telemedicine.api';
import { onVideoLifecycle, offVideoLifecycle } from '../../api/socket';

type Props = NativeStackScreenProps<ModalParamList, 'IncomingCall'>;

const VIBRATION_PATTERN = [0, 1000, 600, 1000, 600, 1000];

export function IncomingCallScreen({ navigation, route }: Props) {
  const { sessionId, callerName, callerRole, callerAvatar, type, reason, autoAccept } = route.params;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { setState, dismiss } = useIncomingCallStore();
  const autoAccepted = useRef(false);
  const elapsed = useRef(0);
  const pulse = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(80)).current;
  const fade = useRef(new Animated.Value(0)).current;

  // ── Ring pulse animation ──
  useEffect(() => {
    const loop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      );

    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.timing(slideUp, { toValue: 0, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
        ]),
      ),
      loop(ring1, 0),
      loop(ring2, 600),
      loop(ring3, 1200),
    ]).start();

    // Vibrate phone in WhatsApp-style pattern
    if (Platform.OS === 'android') {
      try { Vibration.vibrate(VIBRATION_PATTERN, true); } catch {}
    } else {
      try { Vibration.vibrate(VIBRATION_PATTERN, true); } catch {}
    }

    const ticker = setInterval(() => { elapsed.current += 1; }, 1000);
    return () => {
      clearInterval(ticker);
      try { Vibration.cancel(); } catch {}
    };
  }, [pulse, ring1, ring2, ring3, slideUp, fade]);

  // ── Auto-accept when coming from notification action button ──
  useEffect(() => {
    if (!autoAccept || autoAccepted.current) return;
    autoAccepted.current = true;
    // Brief delay so user sees caller info before entering call
    const timer = setTimeout(() => accept(), 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAccept]);

  // ── Auto-dismiss when caller ends/cancels ──
  useEffect(() => {
    const handler = onVideoLifecycle((event, payload) => {
      if (payload?.sessionId !== sessionId) return;
      if (event === 'video:call-ended') {
        _exit();
      }
    });
    return () => offVideoLifecycle(handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // ── Auto-dismiss after 60 seconds of unanswered ringing ──
  useEffect(() => {
    const timeout = setTimeout(() => {
      _exit();
    }, 60_000);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const _exit = () => {
    try { Vibration.cancel(); } catch {}
    try { notifee.cancelDisplayedNotifications(); } catch {}
    dismiss();
    if (navigation.canGoBack()) navigation.goBack();
  };

  const accept = async () => {
    setState('accepting');
    try { Vibration.cancel(); } catch {}
    try { await notifee.cancelDisplayedNotifications(); } catch {}
    dismiss();
    navigation.replace('VideoCall', { sessionId });
  };

  const decline = async () => {
    setState('declining');
    try { Vibration.cancel(); } catch {}
    try { await notifee.cancelDisplayedNotifications(); } catch {}
    try { await telemedicineApi.decline(sessionId); } catch (err) {
      if (__DEV__) console.warn('[IncomingCall] decline failed:', err);
    }
    _exit();
  };

  const isEmergency = type === 'emergency';
  // LinearGradient expects a mutable (string | number)[] — drop `as const`
  // so TS doesn't widen this to a readonly tuple.
  const gradientColors: string[] = isEmergency
    ? ['#7F1D1D', '#B91C1C', '#0B0B14']
    : ['#1F3D68', '#2E5FA2', '#0B0B14'];

  const ringStyle = (val: Animated.Value) => ({
    opacity: val.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
    transform: [
      {
        scale: val.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }),
      },
    ],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" translucent />
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      {/* subtle radial overlay */}
      <View style={styles.dim} pointerEvents="none" />

      <Animated.View style={[styles.body, { paddingTop: insets.top + 24, opacity: fade, transform: [{ translateY: slideUp }] }]}>
        {/* Top label */}
        <View style={styles.topBar}>
          <View style={[styles.callTypePill, isEmergency && styles.emergencyPill]}>
            <MaterialCommunityIcons
              name={isEmergency ? 'medical-bag' : 'video'}
              size={14}
              color="#fff"
            />
            <Text variant="labelSmall" color="#fff" style={{ marginLeft: 6, letterSpacing: 0.6 }}>
              {isEmergency ? 'EMERGENCY VIDEO' : 'INCOMING VIDEO CALL'}
            </Text>
          </View>
          <Text variant="caption" color="rgba(255,255,255,0.65)" style={{ marginTop: 8 }}>
            BestoClinic Telemedicine
          </Text>
        </View>

        {/* Caller avatar with pulsing rings */}
        <View style={styles.avatarWrap}>
          <Animated.View style={[styles.ring, ringStyle(ring1)]} />
          <Animated.View style={[styles.ring, ringStyle(ring2)]} />
          <Animated.View style={[styles.ring, ringStyle(ring3)]} />
          <Animated.View
            style={[
              styles.avatarShell,
              {
                transform: [
                  {
                    scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }),
                  },
                ],
              },
            ]}
          >
            <Avatar
              size="xl"
              source={callerAvatar || undefined}
              name={callerName || 'Caller'}
            />
          </Animated.View>
        </View>

        <Text
          variant="h1"
          color="#fff"
          style={{ marginTop: 28, textAlign: 'center', fontSize: 30 }}
          numberOfLines={1}
        >
          {callerName || 'Unknown caller'}
        </Text>
        {callerRole ? (
          <Text variant="bodyLarge" color="rgba(255,255,255,0.78)" style={{ marginTop: 6, textTransform: 'capitalize' }}>
            {callerRole}
          </Text>
        ) : null}
        {reason ? (
          <View style={styles.reasonChip}>
            <MaterialCommunityIcons
              name={isEmergency ? 'alert-decagram' : 'chat-question'}
              size={14}
              color="#fff"
            />
            <Text variant="bodySmall" color="#fff" style={{ marginLeft: 8 }} numberOfLines={2}>
              {reason}
            </Text>
          </View>
        ) : null}
      </Animated.View>

      {/* Bottom controls */}
      <View style={[styles.actions, { paddingBottom: insets.bottom + 24 }]}>
        <ActionButton
          color={colors.error}
          icon="phone-hangup"
          label="Decline"
          onPress={decline}
        />
        <ActionButton
          color={colors.success}
          icon="phone"
          label="Accept"
          onPress={accept}
          pulse={pulse}
        />
      </View>
    </View>
  );
}

function ActionButton({
  color,
  icon,
  label,
  onPress,
  pulse,
}: {
  color: string;
  icon: string;
  label: string;
  onPress: () => void;
  pulse?: Animated.Value;
}) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View
        style={
          pulse
            ? {
                transform: [
                  {
                    scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }),
                  },
                ],
              }
            : undefined
        }
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPress}
          style={[styles.actionBtn, { backgroundColor: color, shadowColor: color }]}
        >
          <MaterialCommunityIcons name={icon} size={32} color="#fff" />
        </TouchableOpacity>
      </Animated.View>
      <Text variant="label" color="rgba(255,255,255,0.86)" style={{ marginTop: 12 }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.18)' },
  body: { flex: 1, paddingHorizontal: 24, alignItems: 'center' },

  topBar: { alignItems: 'center', marginBottom: 56 },
  callTypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  emergencyPill: { backgroundColor: 'rgba(239,68,68,0.45)' },

  avatarWrap: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  ring: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  avatarShell: {
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },

  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.32)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    marginTop: 24,
    maxWidth: 320,
  },

  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 32,
    paddingTop: 24,
  },
  actionBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 12,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
});
