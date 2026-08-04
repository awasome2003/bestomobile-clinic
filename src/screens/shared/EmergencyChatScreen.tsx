import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  FlatList,
  TextInput as RNTextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { ModalParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Spinner, StatusBadge, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { sendChatMessage, onChatMessage, offChatMessage } from '../../api/socket';
import { useAuthStore } from '../../store/auth.store';

type Props = NativeStackScreenProps<ModalParamList, 'EmergencyChat'>;

interface ChatMsg {
  id: string;
  text: string;
  sender: 'user' | 'system' | 'remote';
  senderName?: string;
  timestamp: string;
}

export function EmergencyChatScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r, typography: t, shadows: sh } = useTheme();
  const { sessionId, type } = route.params;
  const userId = useAuthStore((st) => st.user?._id);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'system-1',
      text: 'Emergency chat started. A doctor will be with you shortly.',
      sender: 'system',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [connected, setConnected] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (type === 'video') {
      (navigation as any).replace('VideoCall', { sessionId });
    }
  }, [type, sessionId, navigation]);

  useEffect(() => {
    const handler = onChatMessage((payload) => {
      if (payload.sessionId !== sessionId) return;
      const isOwnMessage = payload.sender === userId;
      if (isOwnMessage) return;

      setConnected(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-${Math.random()}`,
          text: payload.message,
          sender: 'remote',
          senderName: payload.senderName,
          timestamp: payload.timestamp,
        },
      ]);
    });

    return () => offChatMessage(handler);
  }, [sessionId, userId]);

  useEffect(() => {
    if (messages.length > 1) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  const handleSend = useCallback(() => {
    const text = inputText.trim();
    if (!text) return;

    sendChatMessage(sessionId, text);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        text,
        sender: 'user',
        timestamp: new Date().toISOString(),
      },
    ]);
    setInputText('');
  }, [inputText, sessionId]);

  const renderMessage = ({ item }: { item: ChatMsg }) => {
    const isSystem = item.sender === 'system';
    const isUser = item.sender === 'user';
    const time = new Date(item.timestamp);
    const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;

    if (isSystem) {
      return (
        <View style={[styles.systemBubble, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
          <Text variant="caption" color={colors.textTertiary}>{item.text}</Text>
        </View>
      );
    }

    return (
      <View
        style={[
          isUser ? styles.userBubble : styles.remoteBubble,
          {
            backgroundColor: isUser ? colors.primary : colors.surface,
            borderColor: isUser ? colors.primary : colors.borderLight,
          },
          isUser && sh.xs,
        ]}
      >
        {!isUser && item.senderName && (
          <Text variant="caption" color={colors.primary} style={{ marginBottom: 2 }}>
            {item.senderName}
          </Text>
        )}
        <Text variant="body" color={isUser ? colors.textInverse : colors.textPrimary}>
          {item.text}
        </Text>
        <Text
          variant="caption"
          color={isUser ? colors.textInverse + '99' : colors.textDisabled}
          style={{ alignSelf: 'flex-end', marginTop: 4 }}
        >
          {timeStr}
        </Text>
      </View>
    );
  };

  return (
    <SafeScreen>
      <Header title="Emergency Chat" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={100}
      >
        {/* Session info banner */}
        <Card style={{ marginHorizontal: s.md, marginTop: s.sm }}>
          <View style={styles.sessionInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconContainer
                icon="hospital-box"
                color={colors.error}
                bgColor={colors.errorLight}
                size="sm"
              />
              <View style={{ marginLeft: 12 }}>
                <Text variant="label">Emergency Session</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  #{sessionId.slice(0, 8)}
                </Text>
              </View>
            </View>
            <StatusBadge
              status={connected ? 'active' : 'requested'}
              colorKey={connected ? 'success' : 'warning'}
            />
          </View>
        </Card>

        {/* Connecting indicator */}
        {!connected && (
          <View style={[styles.connectingRow, { backgroundColor: colors.warningLight, marginHorizontal: s.md, marginTop: s.sm, borderRadius: r.md }]}>
            <Spinner size="small" />
            <Text variant="bodySmall" color={colors.warning} style={{ marginLeft: s.sm }}>
              Waiting for a doctor to connect...
            </Text>
          </View>
        )}

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={{ padding: s.md, flexGrow: 1 }}
        />

        {/* Chat input */}
        <View
          style={[
            styles.inputBar,
            {
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.border,
              backgroundColor: colors.surface,
              paddingHorizontal: s.md,
              paddingVertical: s.sm,
            },
          ]}
        >
          <RNTextInput
            style={[
              t.body,
              styles.chatInput,
              {
                backgroundColor: colors.backgroundSecondary,
                borderRadius: r.lg,
                color: colors.textPrimary,
                paddingHorizontal: s.md,
              },
            ]}
            placeholder="Type a message..."
            placeholderTextColor={colors.textDisabled}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!inputText.trim()}
            style={[
              styles.sendBtn,
              {
                backgroundColor: inputText.trim() ? colors.primary : colors.backgroundTertiary,
                borderRadius: r.full,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="send"
              size={20}
              color={inputText.trim() ? colors.textInverse : colors.textDisabled}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sessionInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  connectingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  userBubble: {
    alignSelf: 'flex-end' as const,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    padding: 12,
    marginBottom: 8,
    maxWidth: '80%',
  },
  remoteBubble: {
    alignSelf: 'flex-start' as const,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
    marginBottom: 8,
    maxWidth: '80%',
    borderWidth: 1,
  },
  systemBubble: {
    alignSelf: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginBottom: 12,
  },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end' },
  chatInput: { flex: 1, minHeight: 40, maxHeight: 100, paddingVertical: 8 },
  sendBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
