import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { Button } from './Button';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: Props) {
  const { colors, spacing: s } = useTheme();
  return (
    <View style={styles.container}>
      {icon && <View style={{ marginBottom: s.md }}>{icon}</View>}
      <Text variant="h3" align="center" color={colors.textSecondary}>{title}</Text>
      {description && <Text variant="body" align="center" color={colors.textTertiary} style={{ marginTop: s.sm }}>{description}</Text>}
      {actionLabel && onAction && (
        <Button title={actionLabel} onPress={onAction} variant="outline" style={{ marginTop: s.lg }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
});
