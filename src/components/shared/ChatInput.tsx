import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput as RNTextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  onSend: (message: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ChatInput({
  onSend,
  placeholder = 'Type a message...',
  disabled = false,
}: Props) {
  const { colors, spacing: s, radius: r, typography: t } = useTheme();
  const [text, setText] = useState('');

  const trimmedText = text.trim();
  const canSend = trimmedText.length > 0 && !disabled;

  const handleSend = useCallback(() => {
    if (!canSend) return;
    onSend(trimmedText);
    setText('');
  }, [canSend, trimmedText, onSend]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: s.md,
          paddingVertical: s.sm,
        },
      ]}
    >
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: colors.backgroundSecondary,
            borderRadius: r.xl,
            paddingHorizontal: s.md,
            flex: 1,
            marginRight: s.sm,
          },
        ]}
      >
        <RNTextInput
          style={[
            t.body,
            styles.input,
            { color: colors.textPrimary },
          ]}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.textDisabled}
          multiline
          maxLength={2000}
          editable={!disabled}
          returnKeyType="default"
          blurOnSubmit={false}
        />
      </View>

      <TouchableOpacity
        onPress={handleSend}
        disabled={!canSend}
        activeOpacity={0.7}
        style={[
          styles.sendButton,
          {
            backgroundColor: canSend ? colors.primary : colors.backgroundTertiary,
            borderRadius: r.full,
            width: 40,
            height: 40,
          },
        ]}
      >
        <Text
          style={[
            styles.sendIcon,
            { color: canSend ? colors.textInverse : colors.textDisabled },
          ]}
        >
          {'\u27A4'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  inputWrapper: {
    justifyContent: 'center',
    minHeight: 40,
    maxHeight: 120,
  },
  input: {
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    textAlignVertical: 'center',
  },
  sendButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Platform.OS === 'ios' ? 0 : 0,
  },
  sendIcon: {
    fontSize: 18,
  },
});
