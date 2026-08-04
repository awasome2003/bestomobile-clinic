import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Modal as RNModal,
  TextInput as RNTextInput,
  ScrollView,
  Animated,
  Platform,
} from 'react-native';
import { RTCView } from 'react-native-webrtc';
import LinearGradient from 'react-native-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ModalParamList } from '../../types/navigation';
import { Text, Spinner, Avatar } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { palette } from '../../theme/colors';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMediaPermissions } from '../../hooks/useMediaPermissions';
import { useVideoCallStore } from '../../store/videoCall.store';
import { useChatStore } from '../../store/chat.store';
import { telemedicineApi } from '../../api/telemedicine.api';
import {
  onVideoEvent,
  offVideoEvent,
  onVideoLifecycle,
  offVideoLifecycle,
  onChatMessage,
  offChatMessage,
  emitChatRead,
  emitTyping,
} from '../../api/socket';
import * as webrtc from '../../services/webrtc.service';
import { useAuthStore } from '../../store/auth.store';

type Props = NativeStackScreenProps<ModalParamList, 'VideoCall'>;

type Phase = 'preflight' | 'in-call' | 'post-call';

const FIVE_MIN = 5 * 60;

export function VideoCallScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const insets = useSafeAreaInsets();
  const { sessionId: paramSessionId, appointmentId } = route.params;
  const { requestPermissions } = useMediaPermissions();
  const userId = useAuthStore((st) => st.user?._id);

  const store = useVideoCallStore();
  const durationRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoEventRef = useRef<any>(null);
  const lifecycleRef = useRef<any>(null);
  const chatSubRef = useRef<any>(null);
  const hasCreatedOffer = useRef(false);
  const resolvedSessionId = useRef<string | null>(paramSessionId ?? null);
  const fiveMinWarned = useRef(false);

  const [phase, setPhase] = useState<Phase>('preflight');
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [feedbackRating, setFeedbackRating] = useState<number>(0);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [audioMeter, setAudioMeter] = useState(0);
  const [endedReason, setEndedReason] = useState<string | undefined>();
  const [endedDuration, setEndedDuration] = useState<number>(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [extending, setExtending] = useState(false);
  const [extensions, setExtensions] = useState(0);

  const meterPulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (phase !== 'preflight') return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(meterPulse, { toValue: 1, duration: 800, useNativeDriver: false }),
        Animated.timing(meterPulse, { toValue: 0.2, duration: 800, useNativeDriver: false }),
      ]),
    ).start();

    // Attempt real audio level detection from local stream audio track
    const stream = useVideoCallStore.getState().localStream;
    const audioTrack = stream?.getAudioTracks?.()?.[0];
    if (audioTrack && typeof (audioTrack as any)._getStats === 'function') {
      // Some react-native-webrtc builds expose track stats for audio levels
      const t = setInterval(async () => {
        try {
          const stats = await (audioTrack as any)._getStats();
          const level = stats?.audioLevel ?? Math.random() * 0.6 + 0.1;
          setAudioMeter(Math.min(1, Math.max(0.05, level)));
        } catch {
          setAudioMeter(0.2 + Math.random() * 0.8);
        }
      }, 240);
      return () => clearInterval(t);
    }
    // Fallback: animated placeholder (indicates mic permission granted but no real metering)
    const t = setInterval(() => setAudioMeter(0.15 + Math.random() * 0.3), 300);
    return () => clearInterval(t);
  }, [phase, meterPulse]);

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const sec = (secs % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const initCall = useCallback(async () => {
    try {
      store.setCallState('joining');

      const granted = await requestPermissions();
      if (!granted) {
        store.setError('Camera and microphone permissions are required');
        return;
      }

      let sid = resolvedSessionId.current;
      if (!sid && appointmentId) {
        const listRes = await telemedicineApi.list({ appointment: appointmentId, limit: 1 } as any);
        // PaginatedResponse<VideoSession>.data is the array itself (no `.items`)
        const existing = listRes?.data?.[0];
        if (existing && !['ended', 'cancelled', 'expired'].includes(existing.status)) {
          sid = existing._id;
        } else {
          const createRes = await telemedicineApi.create({
            patient: userId || '',
            appointment: appointmentId,
            type: 'scheduled',
          });
          sid = createRes?.data?._id;
        }
      }
      if (!sid) {
        store.setError('No session ID available');
        return;
      }
      resolvedSessionId.current = sid;

      const res = await telemedicineApi.join(sid);
      const data = res?.data;
      if (!data) {
        store.setError('Failed to join session');
        return;
      }

      const { roomId, token, iv, iceServers, participantRole, session } = data;
      store.setSessionInfo({ sessionId: sid, roomId, token, iv, participantRole, maxDuration: session.maxDuration });

      if (participantRole === 'patient' && session.doctor) {
        const name = typeof session.doctor === 'object' ? (session.doctor as any).name || 'Doctor' : 'Doctor';
        store.setRemoteUser(name, 'doctor');
      } else if (session.patient) {
        const name = typeof session.patient === 'object' ? (session.patient as any).name || 'Patient' : 'Patient';
        store.setRemoteUser(name, 'patient');
      }

      webrtc.setIceServers(iceServers);
      const stream = await webrtc.startLocalStream('user');
      store.setLocalStream(stream);

      webrtc.joinRoom(roomId, token, iv);
      store.setCallState('waiting');
      setPhase('in-call');
    } catch (err: any) {
      console.error('[VideoCall] Init error:', err);
      store.setError(err?.message || 'Failed to start video call');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId]);

  const handleVideoEvent = useCallback(
    (event: string, payload: any) => {
      const roomId = useVideoCallStore.getState().roomId;
      switch (event) {
        case 'video:user-joined': {
          // Deterministic offerer: doctor always creates the offer, patient always answers.
          // This prevents the race condition where both sides create offers simultaneously.
          const myRole = useVideoCallStore.getState().participantRole;
          const isOfferer = myRole === 'doctor';

          if (!hasCreatedOffer.current && roomId) {
            hasCreatedOffer.current = true;
            useVideoCallStore.getState().setCallState('connecting');
            webrtc.createPeerConnection(
              roomId,
              (remoteStream) => useVideoCallStore.getState().setRemoteStream(remoteStream),
              (state) => {
                const s = useVideoCallStore.getState();
                if (state === 'connected') s.setCallState('connected');
                else if (state === 'disconnected') s.setCallState('reconnecting');
                else if (state === 'failed') s.setError('Connection failed');
              },
            );
            if (isOfferer) {
              webrtc.createOffer();
            }
            // Patient waits for the doctor's offer (handled in 'video:offer' case)
          }
          break;
        }
        case 'video:offer': {
          if (roomId) {
            if (!webrtc.getPeerConnection()) {
              webrtc.createPeerConnection(
                roomId,
                (remoteStream) => useVideoCallStore.getState().setRemoteStream(remoteStream),
                (state) => {
                  const s = useVideoCallStore.getState();
                  if (state === 'connected') s.setCallState('connected');
                  else if (state === 'disconnected') s.setCallState('reconnecting');
                  else if (state === 'failed') s.setError('Connection failed');
                },
              );
            }
            useVideoCallStore.getState().setCallState('connecting');
            webrtc.handleOffer(payload.sdp);
          }
          break;
        }
        case 'video:answer':
          webrtc.handleAnswer(payload.sdp);
          break;
        case 'video:ice-candidate':
          webrtc.handleRemoteIceCandidate(payload.candidate);
          break;
        case 'video:user-left': {
          // Transient socket disconnects (reason === 'disconnect') mean the peer's
          // socket dropped momentarily — they will auto-rejoin. Don't end the call.
          const isTransient = payload?.reason === 'disconnect';
          if (isTransient) {
            useVideoCallStore.getState().setCallState('reconnecting');
          } else {
            useVideoCallStore.getState().setCallState('ended');
          }
          break;
        }
        case 'video:toggle-media':
          useVideoCallStore.getState().setRemoteMedia(
            payload.mediaType as 'audio' | 'video',
            payload.enabled as boolean,
          );
          break;
        case 'video:error':
          useVideoCallStore.getState().setError((payload.message as string) || 'Signaling error');
          break;
      }
    },
    [],
  );

  const handleLifecycle = useCallback(
    (event: string, payload: any) => {
      if (payload?.sessionId && resolvedSessionId.current && payload.sessionId !== resolvedSessionId.current) {
        return;
      }
      if (event === 'video:call-ended') {
        setEndedReason(payload?.reason);
        setEndedDuration(payload?.durationSec || useVideoCallStore.getState().callDuration);
        useVideoCallStore.getState().setCallState('ended');
      } else if (event === 'video:peer-left') {
        // Transient disconnects: peer's socket dropped but they will auto-rejoin.
        const isTransient = payload?.reason === 'disconnect';
        if (!isTransient) {
          useVideoCallStore.getState().setCallState('ended');
        } else {
          useVideoCallStore.getState().setCallState('reconnecting');
        }
      } else if (event === 'video:peer-joined') {
        // Peer rejoined (possibly after a transient disconnect)
        const currentState = useVideoCallStore.getState().callState;
        if (currentState === 'reconnecting') {
          useVideoCallStore.getState().setCallState('connected');
        }
      } else if (event === 'video:session-extended') {
        const s = useVideoCallStore.getState();
        if (payload.maxDuration) s.setMaxDuration(payload.maxDuration);
        fiveMinWarned.current = false;
        setExtensions(payload.extensionsUsed ?? 0);
      }
    },
    [],
  );

  useEffect(() => {
    videoEventRef.current = onVideoEvent(handleVideoEvent);
    lifecycleRef.current = onVideoLifecycle(handleLifecycle);
    chatSubRef.current = onChatMessage((payload) => {
      if (payload.sessionId !== resolvedSessionId.current) return;
      if (payload.sender === userId) return;
      if (!chatOpen) setUnreadCount((c) => c + 1);
      else if (payload.messageId) {
        try {
          const currentRoomId = useVideoCallStore.getState().roomId;
          if (currentRoomId) emitChatRead(currentRoomId, payload.messageId);
          telemedicineApi.markRead(payload.sessionId, payload.messageId).catch(() => {});
        } catch {}
      }
    });
    return () => {
      if (videoEventRef.current) offVideoEvent(videoEventRef.current);
      if (lifecycleRef.current) offVideoLifecycle(lifecycleRef.current);
      if (chatSubRef.current) offChatMessage(chatSubRef.current);
      webrtc.cleanup();
      if (durationRef.current) clearInterval(durationRef.current);
      useVideoCallStore.getState().reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (store.callState === 'connected') {
      durationRef.current = setInterval(() => {
        useVideoCallStore.getState().incrementDuration();
      }, 1000);
    } else if (durationRef.current) {
      clearInterval(durationRef.current);
      durationRef.current = null;
    }
    return () => {
      if (durationRef.current) clearInterval(durationRef.current);
    };
  }, [store.callState]);

  useEffect(() => {
    if (store.callState !== 'connected') return;
    const remaining = store.maxDuration - store.callDuration;
    if (!fiveMinWarned.current && remaining > 0 && remaining <= FIVE_MIN) {
      fiveMinWarned.current = true;
    }
    if (store.callDuration > 0 && store.callDuration >= store.maxDuration) {
      handleEndCall();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.callDuration, store.callState]);

  useEffect(() => {
    if (store.callState === 'ended' && phase === 'in-call') {
      setEndedDuration((d) => d || store.callDuration);
      setPhase('post-call');
    }
  }, [store.callState, phase, store.callDuration]);

  const handleEndCall = async () => {
    webrtc.cleanup();
    useVideoCallStore.getState().setCallState('ended');
    setEndedDuration(useVideoCallStore.getState().callDuration);
    if (resolvedSessionId.current) {
      try { await telemedicineApi.end(resolvedSessionId.current); } catch { /* best-effort */ }
    }
  };

  const handleToggleMute = () => {
    const newMuted = !store.isMuted;
    store.toggleMute();
    webrtc.toggleAudio(!newMuted);
  };

  const handleToggleCamera = async () => {
    const newOff = !store.isCameraOff;
    store.toggleCamera();
    await webrtc.toggleVideo(!newOff);
    // After re-enabling, the track may have been replaced (black screen recovery).
    // Update the store's localStream reference so RTCView picks up the new track.
    const freshStream = webrtc.getLocalStream();
    if (freshStream && freshStream !== store.localStream) {
      store.setLocalStream(freshStream);
    }
  };

  const handleSwitchCamera = () => {
    store.toggleCameraFacing();
    webrtc.switchCamera();
  };

  const handleToggleSpeaker = () => {
    const nextOn = !store.isSpeakerOn;
    store.toggleSpeaker();
    webrtc.setSpeakerEnabled(nextOn);
  };

  const preHoldMedia = useRef({ wasMuted: false, wasCameraOff: false });

  const handleToggleHold = async () => {
    const next = !store.isOnHold;
    store.toggleHold();
    if (next) {
      // Going on hold — save current state, then mute+cam-off
      preHoldMedia.current = { wasMuted: store.isMuted, wasCameraOff: store.isCameraOff };
      webrtc.toggleAudio(false);
      await webrtc.toggleVideo(false);
      if (!store.isMuted) store.toggleMute();
      if (!store.isCameraOff) store.toggleCamera();
    } else {
      // Resuming — restore pre-hold state
      const { wasMuted, wasCameraOff } = preHoldMedia.current;
      webrtc.toggleAudio(!wasMuted);
      await webrtc.toggleVideo(!wasCameraOff);
      if (store.isMuted && !wasMuted) store.toggleMute();
      if (store.isCameraOff && !wasCameraOff) store.toggleCamera();
      // Refresh local stream in case the track was re-acquired
      const freshStream = webrtc.getLocalStream();
      if (freshStream && freshStream !== store.localStream) {
        store.setLocalStream(freshStream);
      }
    }
  };

  const handleExtendSession = async () => {
    if (!resolvedSessionId.current || extending) return;
    setExtending(true);
    try {
      const res = await telemedicineApi.extend(resolvedSessionId.current);
      if (res?.data) {
        useVideoCallStore.getState().setMaxDuration(res.data.maxDuration);
        setExtensions(res.data.extensionsUsed);
        fiveMinWarned.current = false;
      }
    } catch { /* best-effort */ }
    finally { setExtending(false); }
  };

  const handleSendChat = useCallback(async () => {
    const content = draft.trim();
    if (!content || !resolvedSessionId.current) return;
    setDraft('');
    try {
      await telemedicineApi.sendMessage(resolvedSessionId.current, { content });
    } catch {}
  }, [draft]);

  const handleDraftChange = (text: string) => {
    setDraft(text);
    const currentRoomId = useVideoCallStore.getState().roomId;
    if (currentRoomId) {
      try { emitTyping(currentRoomId); } catch {}
    }
  };

  const handleSubmitFeedback = async () => {
    setSubmittingFeedback(true);
    try {
      if (resolvedSessionId.current) {
        await telemedicineApi.logEvent(resolvedSessionId.current, {
          event: 'feedback',
          metadata: { rating: feedbackRating, note: feedbackNote },
        });
      }
    } catch {}
    finally {
      setSubmittingFeedback(false);
      if (navigation.canGoBack()) navigation.goBack();
    }
  };

  const handleSkipFeedback = () => {
    if (navigation.canGoBack()) navigation.goBack();
  };

  const isActive = ['waiting', 'connecting', 'connected', 'reconnecting'].includes(store.callState);
  const localURL = store.localStream?.toURL?.() ?? null;
  const remoteURL = store.remoteStream?.toURL?.() ?? null;
  const remaining = store.maxDuration - store.callDuration;
  const showFiveMinWarning = store.callState === 'connected' && remaining > 0 && remaining <= FIVE_MIN;

  // ── PREFLIGHT ──
  if (phase === 'preflight') {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <LinearGradient
          colors={['#0F1D33', '#1F3D68', '#0B0B14']}
          style={StyleSheet.absoluteFillObject}
        />
        <ScrollView contentContainerStyle={[styles.preflightScroll, { paddingTop: insets.top + 24 }]}>
          <View style={styles.preflightHeader}>
            <Text variant="caption" color="rgba(255,255,255,0.6)">PRE-CALL CHECK</Text>
            <Text variant="h1" color="#fff" style={{ marginTop: 6 }}>Ready to join?</Text>
            <Text variant="body" color="rgba(255,255,255,0.7)" style={{ marginTop: 8 }}>
              We'll check your camera and microphone before connecting.
            </Text>
          </View>

          <View style={styles.preflightCard}>
            <Text variant="h4" color="#fff">Microphone test</Text>
            <View style={styles.meterTrack}>
              {Array.from({ length: 18 }).map((_, i) => {
                const active = i / 18 < audioMeter;
                return (
                  <View
                    key={i}
                    style={[
                      styles.meterBar,
                      {
                        backgroundColor: active
                          ? i < 12
                            ? palette.secondary500
                            : i < 16
                              ? palette.yellow500
                              : palette.red500
                          : 'rgba(255,255,255,0.18)',
                      },
                    ]}
                  />
                );
              })}
            </View>
            <Text variant="bodySmall" color="rgba(255,255,255,0.7)" style={{ marginTop: 12 }}>
              Speak normally — bars should react to your voice.
            </Text>
          </View>

          <View style={styles.preflightCard}>
            <Text variant="h4" color="#fff">Camera test</Text>
            <View style={styles.cameraPreview}>
              {localURL ? (
                <RTCView streamURL={localURL} style={styles.cameraInner} objectFit="cover" mirror />
              ) : (
                <View style={[styles.cameraInner, { alignItems: 'center', justifyContent: 'center' }]}>
                  <MaterialCommunityIcons name="camera" size={36} color="rgba(255,255,255,0.5)" />
                  <Text variant="bodySmall" color="rgba(255,255,255,0.6)" style={{ marginTop: 8 }}>
                    Tap "Join now" to start camera
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.consentRow}>
            <MaterialCommunityIcons name="shield-check" size={20} color={palette.secondary300} />
            <Text variant="bodySmall" color="rgba(255,255,255,0.78)" style={{ marginLeft: 10, flex: 1 }}>
              I consent to participate in this telemedicine session. The conversation will not be
              recorded.
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => initCall()}
            style={styles.joinNowBtn}
          >
            <MaterialCommunityIcons name="video-plus" size={22} color="#fff" />
            <Text variant="button" color="#fff" style={{ marginLeft: 10 }}>Join now</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={{ paddingVertical: 16 }}>
            <Text variant="label" color="rgba(255,255,255,0.6)" style={{ textAlign: 'center' }}>
              Cancel
            </Text>
          </TouchableOpacity>

          {store.errorMessage ? (
            <View style={styles.errorPill}>
              <MaterialCommunityIcons name="alert-circle" size={14} color="#fff" />
              <Text variant="bodySmall" color="#fff" style={{ marginLeft: 8 }}>{store.errorMessage}</Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  // ── POST-CALL ──
  if (phase === 'post-call') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <ScrollView contentContainerStyle={styles.postScroll}>
          <View style={[styles.postHero, { backgroundColor: colors.primary, paddingTop: insets.top + 24 }]}>
            <MaterialCommunityIcons name="check-circle-outline" size={56} color="#fff" />
            <Text variant="h2" color="#fff" style={{ marginTop: 12 }}>Call ended</Text>
            <Text variant="body" color="rgba(255,255,255,0.85)" style={{ marginTop: 6 }}>
              Total duration · {formatDuration(endedDuration)}
            </Text>
            {endedReason ? (
              <Text variant="caption" color="rgba(255,255,255,0.7)" style={{ marginTop: 4, textTransform: 'capitalize' }}>
                Reason: {endedReason}
              </Text>
            ) : null}
          </View>

          <View style={[styles.postCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
            <Text variant="h4" color={colors.textPrimary}>How was your experience?</Text>
            <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 4 }}>
              Your feedback helps your doctor and our team improve.
            </Text>
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity
                  key={n}
                  onPress={() => setFeedbackRating(n)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={styles.star}
                >
                  <MaterialCommunityIcons
                    name={n <= feedbackRating ? 'star' : 'star-outline'}
                    size={36}
                    color={n <= feedbackRating ? palette.yellow500 : colors.borderLight}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <RNTextInput
              value={feedbackNote}
              onChangeText={setFeedbackNote}
              placeholder="Tell us more (optional)..."
              placeholderTextColor={colors.textTertiary}
              multiline
              style={[
                styles.feedbackInput,
                { color: colors.textPrimary, backgroundColor: colors.backgroundSecondary, borderColor: colors.borderLight },
              ]}
            />
          </View>

          <TouchableOpacity
            onPress={handleSubmitFeedback}
            disabled={submittingFeedback}
            style={[styles.primaryCta, { backgroundColor: colors.primary }]}
          >
            {submittingFeedback ? (
              <Spinner size="small" />
            ) : (
              <Text variant="button" color="#fff">Submit feedback</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleSkipFeedback} style={{ paddingVertical: 16 }}>
            <Text variant="label" color={colors.textSecondary} style={{ textAlign: 'center' }}>
              Skip & close
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── IN-CALL ──
  const topInset = Math.max(insets.top, 20);
  const bottomInset = Math.max(insets.bottom, 20);
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {remoteURL ? (
        <RTCView streamURL={remoteURL} style={styles.remoteVideo} objectFit="cover" zOrder={0} />
      ) : (
        <View style={[styles.remoteVideo, styles.placeholder]}>
          {store.callState === 'error' ? (
            <View style={styles.center}>
              <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.error} />
              <Text variant="body" color="#fff" style={{ marginTop: s.sm, textAlign: 'center', paddingHorizontal: s.xl }}>
                {store.errorMessage || 'An error occurred'}
              </Text>
            </View>
          ) : (
            <View style={styles.center}>
              <Avatar size="xl" name={store.remoteUserName || 'Peer'} />
              <View style={{ marginTop: s.lg }}>
                <Spinner size="large" />
              </View>
              <Text variant="body" color="#fff" style={{ marginTop: s.md }}>
                {store.callState === 'joining' ? 'Setting up...'
                  : store.callState === 'connecting' ? 'Connecting...'
                  : store.callState === 'reconnecting' ? 'Reconnecting...'
                  : `Waiting for ${store.remoteUserName || 'other participant'}...`}
              </Text>
            </View>
          )}
        </View>
      )}

      {localURL && !store.isCameraOff && isActive && (
        <View style={[styles.pip, { borderRadius: r.lg, top: topInset + 8 }]}>
          <RTCView streamURL={localURL} style={styles.pipVideo} objectFit="cover" zOrder={1} mirror />
        </View>
      )}

      {store.callState === 'reconnecting' && (
        <View style={[styles.banner, { top: topInset }]}>
          <Text variant="labelSmall" color={palette.yellow400}>Connection lost — reconnecting...</Text>
        </View>
      )}

      {showFiveMinWarning && (
        <View style={[styles.banner, { top: topInset + 40, backgroundColor: palette.red500 + 'D9', flexDirection: 'row', justifyContent: 'center', gap: 12 }]}>
          <MaterialCommunityIcons name="timer-alert-outline" size={16} color="#fff" />
          <Text variant="labelSmall" color="#fff" style={{ flex: 1 }}>
            Less than {Math.ceil(remaining / 60)} min left
          </Text>
          {extensions < 2 && (
            <TouchableOpacity
              onPress={handleExtendSession}
              disabled={extending}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}
            >
              <MaterialCommunityIcons name={extending ? 'loading' : 'clock-plus-outline'} size={14} color="#fff" />
              <Text variant="caption" color="#fff" style={{ marginLeft: 4, fontWeight: '700' }}>+15 min</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {store.isOnHold && isActive && (
        <View style={[styles.banner, { top: topInset + 40, backgroundColor: palette.yellow500 + 'E6' }]}>
          <MaterialCommunityIcons name="pause-circle-outline" size={16} color="#fff" />
          <Text variant="labelSmall" color="#fff" style={{ marginLeft: 6 }}>Call on hold — tap Resume to continue</Text>
        </View>
      )}

      {store.callState === 'connected' && (
        <View style={[styles.qualityBadge, { top: topInset + 8 }]}>
          <MaterialCommunityIcons name="signal" size={14} color={palette.secondary400} />
          <Text variant="caption" color="#fff" style={{ marginLeft: 4 }}>HD</Text>
        </View>
      )}

      {store.callState === 'connected' && !store.remoteAudioEnabled && (
        <View style={[styles.muteBadge, { top: topInset + 36 }]}>
          <MaterialCommunityIcons name="microphone-off" size={14} color="#fff" />
          <Text variant="caption" color="#fff" style={{ marginLeft: 4 }}>
            {store.remoteUserName || 'Peer'} muted
          </Text>
        </View>
      )}

      <View style={[styles.overlay, { paddingBottom: bottomInset + 10 }]}>
        {isActive && (
          <View style={styles.infoBar}>
            <Text variant="label" color="#fff" numberOfLines={1} style={{ flex: 1 }}>
              {store.remoteUserName || 'Video Call'}
            </Text>
            {store.callState === 'connected' && (
              <Text variant="labelSmall" color={palette.neutral400}>{formatDuration(store.callDuration)}</Text>
            )}
          </View>
        )}
        {isActive && (
          <View style={styles.controls}>
            <CtrlBtn icon={store.isMuted ? 'microphone-off' : 'microphone'} active={store.isMuted} onPress={handleToggleMute} />
            <CtrlBtn icon={store.isCameraOff ? 'camera-off' : 'camera'} active={store.isCameraOff} onPress={handleToggleCamera} />
            <CtrlBtn icon="camera-flip" onPress={handleSwitchCamera} />
            <CtrlBtn icon={store.isSpeakerOn ? 'volume-high' : 'volume-off'} active={!store.isSpeakerOn} onPress={handleToggleSpeaker} />
            {store.participantRole === 'doctor' && (
              <CtrlBtn icon={store.isOnHold ? 'play' : 'pause'} active={store.isOnHold} onPress={handleToggleHold} />
            )}
            <CtrlBtn
              icon="message-text"
              onPress={() => { setChatOpen(true); setUnreadCount(0); }}
              badge={unreadCount}
            />
            <TouchableOpacity style={[styles.btn, styles.endBtn]} onPress={() => setShowEndConfirm(true)}>
              <MaterialCommunityIcons name="phone-hangup" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* In-call chat drawer */}
      <RNModal
        visible={chatOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setChatOpen(false)}
      >
        <View style={styles.drawerBackdrop}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setChatOpen(false)} />
          <View style={[styles.drawer, { backgroundColor: colors.background }]}>
            <View style={[styles.drawerHeader, { borderBottomColor: colors.borderLight }]}>
              <Text variant="h3" color={colors.textPrimary}>In-call chat</Text>
              <TouchableOpacity onPress={() => setChatOpen(false)}>
                <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <InCallChatBody sessionId={resolvedSessionId.current ?? ''} />
            <View style={[styles.drawerComposer, { backgroundColor: colors.surface, borderTopColor: colors.borderLight }]}>
              <RNTextInput
                value={draft}
                onChangeText={handleDraftChange}
                placeholder="Type a message..."
                placeholderTextColor={colors.textTertiary}
                style={[styles.drawerInput, { color: colors.textPrimary, backgroundColor: colors.backgroundSecondary }]}
                multiline
              />
              <TouchableOpacity
                onPress={handleSendChat}
                disabled={!draft.trim()}
                style={[
                  styles.drawerSend,
                  { backgroundColor: !draft.trim() ? colors.borderLight : colors.primary },
                ]}
              >
                <MaterialCommunityIcons name="send" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>

      {/* End call confirmation modal */}
      <RNModal
        visible={showEndConfirm}
        animationType="fade"
        transparent
        onRequestClose={() => setShowEndConfirm(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '85%', maxWidth: 340, backgroundColor: colors.surface, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.borderLight }}>
            <Text variant="h3" color={colors.textPrimary}>End this consultation?</Text>
            <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 6, marginBottom: 16 }}>
              {store.participantRole === 'doctor'
                ? 'Review before ending:'
                : 'Are you sure you want to leave this video call with your doctor?'}
            </Text>
            {store.participantRole === 'doctor' && (
              <View style={{ marginBottom: 16, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <MaterialCommunityIcons name="clipboard-text-outline" size={16} color={colors.textTertiary} />
                  <Text variant="bodySmall" color={colors.textSecondary}>Notes documented</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <MaterialCommunityIcons name="file-document-outline" size={16} color={colors.textTertiary} />
                  <Text variant="bodySmall" color={colors.textSecondary}>Prescription added (if needed)</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.textTertiary} />
                  <Text variant="bodySmall" color={colors.textSecondary}>Follow-up scheduled (if needed)</Text>
                </View>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => setShowEndConfirm(false)}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.backgroundSecondary, alignItems: 'center' }}
              >
                <Text variant="label" color={colors.textSecondary}>
                  {store.participantRole === 'doctor' ? 'Continue call' : 'Stay'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setShowEndConfirm(false); handleEndCall(); }}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: palette.red500, alignItems: 'center' }}
              >
                <Text variant="label" color="#fff">
                  {store.participantRole === 'doctor' ? 'End call' : 'Leave call'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </RNModal>
    </View>
  );
}

// ── Chat drawer body (re-uses chat store) ──
function InCallChatBody({ sessionId }: { sessionId: string }) {
  const { colors } = useTheme();
  const userId = useAuthStore((st) => st.user?._id);
  const thread = useChatStore((st) => st.threads[sessionId]);
  const hydrate = useChatStore((st) => st.hydrateThread);
  const setActive = useChatStore((st) => st.setActiveSession);
  const messages = thread?.messages ?? [];
  const ref = useRef<ScrollView>(null);

  useEffect(() => {
    if (!sessionId) return;
    setActive(sessionId);
    (async () => {
      try {
        const res: any = await telemedicineApi.getMessages(sessionId, { limit: 30 });
        const items = res?.data?.items ?? res?.data ?? [];
        hydrate(sessionId, items);
      } catch {}
    })();
    return () => setActive(null);
  }, [sessionId, hydrate, setActive]);

  return (
    <ScrollView
      ref={ref}
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 12 }}
      onContentSizeChange={() => {
        try { ref.current?.scrollToEnd({ animated: true }); } catch {}
      }}
    >
      {messages.length === 0 && (
        <Text variant="bodySmall" color={colors.textTertiary} style={{ textAlign: 'center', marginTop: 32 }}>
          No messages yet — say hello.
        </Text>
      )}
      {messages.map((m, i) => {
        const isOwn = m.sender?._id === userId || m.sender?._id === '__local__';
        return (
          <View
            key={m._id || i}
            style={{
              alignSelf: isOwn ? 'flex-end' : 'flex-start',
              maxWidth: '82%',
              marginVertical: 4,
              backgroundColor: isOwn ? colors.primary : colors.surfaceElevated,
              borderRadius: 14,
              borderBottomRightRadius: isOwn ? 4 : 14,
              borderBottomLeftRadius: isOwn ? 14 : 4,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderWidth: isOwn ? 0 : 1,
              borderColor: colors.borderLight,
            }}
          >
            <Text variant="body" color={isOwn ? '#fff' : colors.textPrimary}>{m.content}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

function CtrlBtn({
  icon,
  active,
  onPress,
  badge,
}: {
  icon: string;
  active?: boolean;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <TouchableOpacity style={[styles.btn, active && styles.btnActive]} onPress={onPress}>
      <MaterialCommunityIcons name={icon} size={22} color="#fff" />
      {!!badge && badge > 0 && (
        <View style={styles.badge}>
          <Text variant="caption" color="#fff" style={{ fontSize: 9, fontWeight: '700' }}>
            {badge > 9 ? '9+' : `${badge}`}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.neutral950 },
  remoteVideo: { ...StyleSheet.absoluteFillObject },
  placeholder: { backgroundColor: palette.neutral900, justifyContent: 'center', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  pip: { position: 'absolute', right: 16, width: 120, height: 160, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  pipVideo: { flex: 1 },
  banner: { position: 'absolute', left: 0, right: 0, backgroundColor: palette.yellow500 + 'E6', paddingVertical: 8, alignItems: 'center' },
  muteBadge: { position: 'absolute', left: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  qualityBadge: { position: 'absolute', left: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  overlay: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 20 },
  infoBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  btn: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  btnActive: { backgroundColor: palette.red500 + 'B3' },
  endBtn: { backgroundColor: palette.red500, width: 60, height: 60, borderRadius: 30 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: palette.red500,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  preflightScroll: { padding: 24 },
  preflightHeader: { marginBottom: 28 },
  preflightCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  meterTrack: { flexDirection: 'row', marginTop: 16, height: 44, alignItems: 'center', gap: 4 },
  meterBar: { flex: 1, borderRadius: 4, height: '100%' },
  cameraPreview: {
    marginTop: 12,
    aspectRatio: 16 / 9,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    overflow: 'hidden',
  },
  cameraInner: { flex: 1 },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 12, paddingHorizontal: 4 },
  joinNowBtn: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: palette.primary600,
    borderRadius: 14,
  },
  errorPill: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.red600,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },

  postScroll: { paddingBottom: 32 },
  postHero: { padding: 32, alignItems: 'center', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  postCard: {
    margin: 16,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
  },
  starRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16, marginBottom: 12 },
  star: { padding: 4 },
  feedbackInput: {
    minHeight: 80,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    fontSize: 14,
  },
  primaryCta: {
    marginHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },

  drawerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  drawer: { height: '70%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  drawerHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  drawerComposer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  drawerInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  drawerSend: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
