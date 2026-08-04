import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { Button } from './Button';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  error: string;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: Props) {
  const { colors, spacing: s } = useTheme();
  return (
    <View style={styles.container}>
      <Text variant="h3" align="center" color={colors.error}>Something went wrong</Text>
      <Text variant="body" align="center" color={colors.textTertiary} style={{ marginTop: s.sm }}>{error}</Text>
      {onRetry && <Button title="Retry" onPress={onRetry} variant="outline" style={{ marginTop: s.lg }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
});
