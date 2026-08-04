import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';
import { formatTime } from '../../utils/date';

interface Props {
  message: string;
  timestamp: string;
  isMine: boolean;
  senderName?: string;
}

export function ChatBubble({ message, timestamp, isMine, senderName }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  return (
    <View
      style={[
        styles.wrapper,
        isMine ? styles.wrapperRight : styles.wrapperLeft,
        { marginBottom: s.sm, paddingHorizontal: s.md },
      ]}
    >
      {/* Sender name for received messages */}
      {!isMine && senderName ? (
        <Text
          variant="caption"
          color={colors.primary}
          style={{ marginBottom: s.xxs, marginLeft: s.xs }}
        >
          {senderName}
        </Text>
      ) : null}

      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isMine ? colors.primary : colors.surface,
            borderRadius: r.lg,
            padding: s.md,
            maxWidth: '80%',
            borderWidth: isMine ? 0 : 1,
            borderColor: colors.cardBorder,
          },
          isMine
            ? { borderBottomRightRadius: r.xs }
            : { borderBottomLeftRadius: r.xs },
        ]}
      >
        <Text
          variant="body"
          color={isMine ? colors.textInverse : colors.textPrimary}
        >
          {message}
        </Text>

        <Text
          variant="caption"
          color={
            isMine
              ? 'rgba(255, 255, 255, 0.7)'
              : colors.textTertiary
          }
          style={{ marginTop: s.xs, alignSelf: 'flex-end' }}
        >
          {formatTime(timestamp)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {},
  wrapperRight: {
    alignItems: 'flex-end',
  },
  wrapperLeft: {
    alignItems: 'flex-start',
  },
  bubble: {},
});
