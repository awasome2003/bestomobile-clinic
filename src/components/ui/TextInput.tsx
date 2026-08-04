import React, { useState } from 'react';
import { View, TextInput as RNInput, StyleSheet, TextInputProps, TouchableOpacity } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
}

export function TextInput({ label, error, leftIcon, rightIcon, onRightIconPress, style, ...rest }: Props) {
  const { colors, typography: t, radius: r, spacing: s, layout: l } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.error : focused ? colors.borderFocus : colors.border;
  const borderWidth = error || focused ? 2 : 1;

  return (
    <View style={styles.wrapper}>
      {label && <Text variant="label" style={{ marginBottom: 6, color: colors.textPrimary }}>{label}</Text>}
      <View style={[
        styles.inputRow,
        {
          borderColor,
          borderWidth,
          borderRadius: r.md,
          backgroundColor: colors.backgroundSecondary,
          paddingHorizontal: l.inputPaddingH,
        },
      ]}>
        {leftIcon && <View style={{ marginRight: s.sm }}>{leftIcon}</View>}
        <RNInput
          style={[t.body, styles.input, { color: colors.textPrimary }]}
          placeholderTextColor={colors.textDisabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...rest}
        />
        {rightIcon && (
          <TouchableOpacity onPress={onRightIconPress} style={{ marginLeft: s.sm }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            {rightIcon}
          </TouchableOpacity>
        )}
      </View>
      {error && <Text variant="caption" color={colors.error} style={{ marginTop: s.xxs }}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  inputRow: { flexDirection: 'row', alignItems: 'center', height: 48 },
  input: { flex: 1, height: '100%', paddingVertical: 0 },
});
