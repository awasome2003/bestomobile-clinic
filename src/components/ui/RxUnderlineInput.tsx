import React, { useState } from 'react';
import { View, TextInput as RNInput, StyleSheet, TextInputProps } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  fontSize?: number;
  fontWeight?: 'regular' | 'medium' | 'semibold';
}

export function RxUnderlineInput({
  label, error, fontSize, fontWeight = 'regular', style, ...rest
}: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const lineColor = error
    ? colors.error
    : focused
      ? colors.primary
      : colors.borderLight;

  const fontFamilyMap: Record<string, string> = {
    regular: 'Inter-Regular',
    medium: 'Inter-Medium',
    semibold: 'Inter-SemiBold',
  };

  return (
    <View style={styles.wrapper}>
      {label && (
        <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 2 }}>
          {label}
        </Text>
      )}
      <RNInput
        style={[
          {
            fontFamily: fontFamilyMap[fontWeight],
            fontSize: fontSize || 14,
            color: colors.textPrimary,
            borderBottomWidth: 1,
            borderBottomColor: lineColor,
            paddingVertical: 4,
            paddingHorizontal: 0,
          },
          style,
        ]}
        placeholderTextColor={colors.textDisabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...rest}
      />
      {error && (
        <Text variant="caption" color={colors.error} style={{ marginTop: 2 }}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 8 },
});
