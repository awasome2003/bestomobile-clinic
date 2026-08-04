import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Card, IconContainer } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';

interface Props {
  count: number;
  onPress: () => void;
}

export function NotificationBanner({ count, onPress }: Props) {
  const { colors } = useTheme();

  if (count <= 0) return null;

  return (
    <Card variant="sunken" style={styles.banner} onPress={onPress}>
      <IconContainer
        icon="bell-outline"
        color={colors.primary}
        bgColor={colors.primaryLight}
        size="sm"
      />
      <View style={styles.content}>
        <Text variant="label" color={colors.textPrimary}>
          {count} unread notification{count !== 1 ? 's' : ''}
        </Text>
        <Text variant="caption" color={colors.textTertiary}>
          Tap to view
        </Text>
      </View>
      <MaterialCommunityIcons
        name="chevron-right"
        size={20}
        color={colors.textTertiary}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
  },
  content: {
    flex: 1,
    marginLeft: 12,
  },
});
