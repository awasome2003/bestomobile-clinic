import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Easing,
  TextInput as RNTextInput,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ModalParamList } from '../../types/navigation';
import { Text, Avatar, Spinner } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { telemedicineApi } from '../../api/telemedicine.api';
import {
  onChatMessage,
  offChatMessage,
  onChatTyping,
  offChatTyping,
  onChatRead,
  offChatRead,
  emitChatRead,
  emitTyping,
} from '../../api/socket';
import { useAuthStore } from '../../store/auth.store';
import { useChatStore } from '../../store/chat.store';
import type { ChatMessageItem } from '../../types/models';

type Props = NativeStackScreenProps<ModalParamList, 'SessionChat'>;

const TYPING_TIMEOUT_MS = 4_000;
const TYPING_THROTTLE_MS = 1_500;

export function SessionChatScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r, shadows: sh } = useTheme();
  const { sessionId, title, subtitle, avatar } = route.params;
  const userId = useAuthStore((st) => st.user?._id);

  const setActive = useChatStore((st) => st.setActiveSession);
  const hydrate = useChatStore((st) => st.hydrateThread);
  const prependOlder = useChatStore((st) => st.prependOlder);
  const appendMessage = useChatStore((st) => st.appendMessage);
  const setLoadingOlder = useChatStore((st) => st.setLoadingOlder);
  const resetUnread = useChatStore((st) => st.resetUnread);
  const setTypingStore = useChatStore((st) => st.setTyping);
  const clearTypingStore = useChatStore((st) => st.clearTyping);
  const thread = useChatStore((st) => st.threads[sessionId]);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList<ChatMessageItem>>(null);
  const lastTypingEmittedAt = useRef(0);
  const roomIdRef = useRef<string | null>(null);

  // ── Initial hydration from REST ──
  useEffect(() => {
    setActive(sessionId);
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        // Resolve roomId for socket emissions
        try {
          const sessionRes: any = await telemedicineApi.getById(sessionId);
          if (sessionRes?.data?.roomId) roomIdRef.current = sessionRes.data.roomId;
        } catch {}

        const res: any = await telemedicineApi.getMessages(sessionId, { limit: 50 });
        if (!mounted) return;
        const items: ChatMessageItem[] = res?.data?.items ?? res?.data ?? [];
        hydrate(sessionId, items);
        // Mark the most-recent inbound as read
        const lastInbound = [...items].reverse().find(
          (m) => m.sender?._id !== userId,
        );
        if (lastInbound?._id) {
          try {
            await telemedicineApi.markRead(sessionId, lastInbound._id);
            if (roomIdRef.current) emitChatRead(roomIdRef.current, lastInbound._id);
          } catch {}
        }
        resetUnread(sessionId);
      } catch (err: any) {
        if (mounted) setError(err?.message || 'Could not load chat history');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
      setActive(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // ── Real-time message subscription ──
  useEffect(() => {
    const onMsg = onChatMessage((payload) => {
      if (payload.sessionId !== sessionId) return;
      // store already appends in socket layer — but ensure scroll
      requestAnimationFrame(() => {
        try { flatListRef.current?.scrollToEnd({ animated: true }); } catch {}
      });
      // If foregrounded, ack read
      if (payload.sender !== userId && payload.messageId) {
        try {
          if (roomIdRef.current) emitChatRead(roomIdRef.current, payload.messageId);
          telemedicineApi.markRead(sessionId, payload.messageId).catch(() => {});
        } catch {}
      }
    });
    const onTyping = onChatTyping((payload) => {
      if (payload.sessionId !== sessionId) return;
      if (payload.userId === userId) return;
      setTypingStore(sessionId, payload.userId);
      setTimeout(() => clearTypingStore(sessionId, payload.userId), TYPING_TIMEOUT_MS);
    });
    const onRead = onChatRead(() => {
      // store handles this internally
    });
    return () => {
      offChatMessage(onMsg);
      offChatTyping(onTyping);
      offChatRead(onRead);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, userId]);

  // ── Send a message ──
  const handleSend = useCallback(async () => {
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    const optimisticId = `local-${Date.now()}`;
    const optimistic: ChatMessageItem = {
      _id: optimisticId,
      session: sessionId,
      sender: { _id: userId || '__local__', name: 'You' },
      senderRole: useAuthStore.getState().user?.role,
      type: 'text',
      content,
      createdAt: new Date().toISOString(),
    } as unknown as ChatMessageItem;

    appendMessage(sessionId, optimistic);
    setDraft('');
    requestAnimationFrame(() => {
      try { flatListRef.current?.scrollToEnd({ animated: true }); } catch {}
    });

    try {
      await telemedicineApi.sendMessage(sessionId, { content });
    } catch (err: any) {
      setError(err?.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  }, [draft, sending, sessionId, userId, appendMessage]);

  const [showAttachMenu, setShowAttachMenu] = useState(false);

  const _sendAttachment = useCallback(async (
    uri: string, fileName: string, mimeType: string, fileSize: number,
  ) => {
    setUploading(true);
    try {
      const isImage = mimeType.startsWith('image/');
      const res = await telemedicineApi.sendMessage(sessionId, {
        type: isImage ? 'image' : 'file',
        content: `Shared: ${fileName}`,
        attachment: {
          name: fileName,
          url: uri,
          mimeType,
          size: fileSize,
        },
      });
      if (res.data) {
        appendMessage(sessionId, res.data);
        requestAnimationFrame(() => {
          try { flatListRef.current?.scrollToEnd({ animated: true }); } catch {}
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to share file');
    } finally {
      setUploading(false);
    }
  }, [sessionId, appendMessage]);

  const handlePickImage = useCallback(async () => {
    setShowAttachMenu(false);
    if (uploading) return;
    try {
      const result = await launchImageLibrary({ mediaType: 'mixed', selectionLimit: 1 });
      if (result.didCancel || !result.assets?.length) return;
      const asset = result.assets[0];
      if (!asset.uri) return;
      await _sendAttachment(
        asset.uri,
        asset.fileName || 'photo',
        asset.type || 'image/jpeg',
        asset.fileSize || 0,
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to share image');
    }
  }, [uploading, _sendAttachment]);

  const handlePickDocument = useCallback(async () => {
    setShowAttachMenu(false);
    if (uploading) return;
    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.pdf, DocumentPicker.types.plainText, DocumentPicker.types.doc, DocumentPicker.types.docx],
        copyTo: 'cachesDirectory',
      });
      if (!result.uri) return;
      await _sendAttachment(
        result.fileCopyUri || result.uri,
        result.name || 'document.pdf',
        result.type || 'application/pdf',
        result.size || 0,
      );
    } catch (err: any) {
      if (DocumentPicker.isCancel(err)) return;
      setError(err?.message || 'Failed to share document');
    }
  }, [uploading, _sendAttachment]);

  const handleShareFile = useCallback(() => {
    if (uploading) return;
    setShowAttachMenu((v) => !v);
  }, [uploading]);

  const handleDraftChange = (text: string) => {
    setDraft(text);
    const now = Date.now();
    if (now - lastTypingEmittedAt.current > TYPING_THROTTLE_MS && roomIdRef.current) {
      try { emitTyping(roomIdRef.current); } catch {}
      lastTypingEmittedAt.current = now;
    }
  };

  // ── Load older messages ──
  const loadOlder = async () => {
    if (!thread || thread.loadingOlder || !thread.oldestMessageId) return;
    setLoadingOlder(sessionId, true);
    try {
      const res: any = await telemedicineApi.getMessages(sessionId, {
        limit: 50,
        before: thread.oldestMessageId,
      });
      const items: ChatMessageItem[] = res?.data?.items ?? res?.data ?? [];
      if (items.length) prependOlder(sessionId, items);
      else setLoadingOlder(sessionId, false);
    } catch {
      setLoadingOlder(sessionId, false);
    }
  };

  const messages = thread?.messages ?? [];
  const typingUserCount = useMemo(() => Object.keys(thread?.typingMap ?? {}).length, [thread?.typingMap]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.borderLight }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
        <Avatar size="sm" source={avatar || undefined} name={title || 'Chat'} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="h4" color={colors.textPrimary} numberOfLines={1}>{title || 'Conversation'}</Text>
          {typingUserCount > 0 ? (
            <TypingDots />
          ) : (
            <Text variant="caption" color={colors.textTertiary} numberOfLines={1}>
              {subtitle || 'End-to-end secure chat · session-scoped'}
            </Text>
          )}
        </View>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('VideoCall', { sessionId })}>
          <MaterialCommunityIcons name="video" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        {loading ? (
          <View style={styles.loadingWrap}>
            <Spinner size="large" />
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: 16 }}>
              Loading conversation...
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(m) => m._id}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() => {
              try { flatListRef.current?.scrollToEnd({ animated: false }); } catch {}
            }}
            onEndReachedThreshold={0.05}
            onScrollEndDrag={({ nativeEvent }) => {
              if (nativeEvent.contentOffset.y < 40) loadOlder();
            }}
            ListHeaderComponent={
              thread?.loadingOlder ? (
                <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                  <ActivityIndicator color={colors.primary} />
                </View>
              ) : null
            }
            renderItem={({ item, index }) => {
              const isOwn = item.sender?._id === userId || item.sender?._id === '__local__';
              const prev = messages[index - 1];
              const showAvatar = !isOwn && (!prev || prev.sender?._id !== item.sender?._id);
              // senderRole is typed as 'patient' | 'doctor', but server can stamp
              // 'system' for auto-generated notices (e.g. "doctor joined"). Cast
              // to widen the comparison.
              const isSystem = item.type === 'system' || (item.senderRole as string) === 'system';
              if (isSystem) return <SystemPill text={item.content} />;
              return (
                <Bubble
                  message={item}
                  isOwn={isOwn}
                  showAvatar={showAvatar}
                  readByCount={(thread?.readMap?.[item._id] ?? []).length}
                  delivered={!!thread?.deliveredMap?.[item._id]}
                />
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.primaryLight }]}>
                  <MaterialCommunityIcons name="chat-outline" size={28} color={colors.primary} />
                </View>
                <Text variant="h4" color={colors.textPrimary} style={{ marginTop: 16, textAlign: 'center' }}>
                  Start the conversation
                </Text>
                <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center', paddingHorizontal: 32 }}>
                  Messages are encrypted and only visible to you and the other participant in this session.
                </Text>
              </View>
            }
          />
        )}

        {/* Attachment menu */}
        {showAttachMenu && (
          <View style={[styles.attachMenu, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
            <TouchableOpacity style={styles.attachOption} onPress={handlePickImage}>
              <MaterialCommunityIcons name="image" size={20} color={colors.primary} />
              <Text variant="label" color={colors.textPrimary} style={{ marginLeft: 10 }}>
                Photo / Video
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.attachOption} onPress={handlePickDocument}>
              <MaterialCommunityIcons name="file-pdf-box" size={20} color="#E53935" />
              <Text variant="label" color={colors.textPrimary} style={{ marginLeft: 10 }}>
                Document (PDF)
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Composer */}
        <View style={[styles.composer, { backgroundColor: colors.surface, borderTopColor: colors.borderLight }]}>
          <TouchableOpacity style={styles.composerIcon} onPress={handleShareFile} disabled={uploading}>
            {uploading ? (
              <ActivityIndicator size={18} color={colors.primary} />
            ) : (
              <MaterialCommunityIcons name="paperclip" size={22} color={colors.primary} />
            )}
          </TouchableOpacity>
          <RNTextInput
            value={draft}
            onChangeText={handleDraftChange}
            placeholder="Type a message..."
            placeholderTextColor={colors.textTertiary}
            style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.backgroundSecondary }]}
            multiline
            blurOnSubmit={false}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!draft.trim() || sending}
            style={[
              styles.sendBtn,
              {
                backgroundColor: !draft.trim() || sending ? colors.borderLight : colors.primary,
              },
            ]}
          >
            {sending ? (
              <ActivityIndicator color={colors.textInverse} size="small" />
            ) : (
              <MaterialCommunityIcons name="send" size={20} color={colors.textInverse} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {error ? (
        <View style={[styles.errorBanner, { backgroundColor: colors.errorLight }]}>
          <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colors.error} />
          <Text variant="bodySmall" color={colors.error} style={{ marginLeft: 8, flex: 1 }}>
            {error}
          </Text>
          <TouchableOpacity onPress={() => setError(null)}>
            <Text variant="labelSmall" color={colors.error}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

// ── Sub-components ──

function Bubble({
  message,
  isOwn,
  showAvatar,
  readByCount,
  delivered,
}: {
  message: ChatMessageItem;
  isOwn: boolean;
  showAvatar: boolean;
  readByCount: number;
  delivered: boolean;
}) {
  const { colors } = useTheme();
  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View
      style={[
        styles.bubbleRow,
        { justifyContent: isOwn ? 'flex-end' : 'flex-start' },
      ]}
    >
      {!isOwn && (
        <View style={{ width: 32, marginRight: 8, alignItems: 'center' }}>
          {showAvatar ? (
            <Avatar size="sm" name={message.sender?.name || 'User'} />
          ) : (
            <View style={{ width: 32 }} />
          )}
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isOwn
            ? { backgroundColor: colors.primary, borderBottomRightRadius: 4 }
            : { backgroundColor: colors.surfaceElevated, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.borderLight },
        ]}
      >
        {!isOwn && showAvatar && message.sender?.name ? (
          <Text variant="labelSmall" color={colors.primary} style={{ marginBottom: 4 }}>
            {message.sender.name}
          </Text>
        ) : null}
        <Text variant="body" color={isOwn ? colors.textInverse : colors.textPrimary}>
          {message.content}
        </Text>
        <View style={styles.bubbleMeta}>
          <Text
            variant="caption"
            color={isOwn ? colors.textInverse + 'B3' : colors.textTertiary}
            style={{ fontSize: 10 }}
          >
            {time}
          </Text>
          {isOwn && (
            <MaterialCommunityIcons
              name={readByCount > 0 ? 'check-all' : delivered ? 'check-all' : 'check'}
              size={14}
              color={readByCount > 0 ? colors.info : colors.textInverse + 'B3'}
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
      </View>
    </View>
  );
}

function SystemPill({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.systemPillWrap}>
      <View style={[styles.systemPill, { backgroundColor: colors.backgroundTertiary }]}>
        <Text variant="bodySmall" color={colors.textSecondary} style={{ textAlign: 'center' }}>
          {text}
        </Text>
      </View>
    </View>
  );
}

function TypingDots() {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    ).start();
  }, [v]);
  const dotStyle = (delay: number) => ({
    transform: [
      {
        translateY: v.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0, -4, 0],
        }),
      },
    ],
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
  });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
      <Text variant="caption" color={colors.primary} style={{ marginRight: 6 }}>typing</Text>
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, dotStyle(0)]} />
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary, marginLeft: 3 }, dotStyle(150)]} />
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary, marginLeft: 3 }, dotStyle(300)]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  attachMenu: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginHorizontal: 12,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  attachOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 12,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { padding: 8 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingVertical: 16, paddingHorizontal: 12, flexGrow: 1 },
  bubbleRow: { flexDirection: 'row', marginVertical: 4, alignItems: 'flex-end' },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  systemPillWrap: { alignItems: 'center', marginVertical: 8 },
  systemPill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, maxWidth: '85%' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  composerIcon: { padding: 8 },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 4, height: 4, borderRadius: 2 },
  errorBanner: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 80,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
});
