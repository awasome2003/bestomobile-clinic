import React from 'react';
import { ViewStyle } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';
import { IconContainer } from './IconContainer';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon: string;
  value: string | number;
  label: string;
  color: string;
  bgColor: string;
  onPress?: () => void;
  style?: ViewStyle;
}

export function StatCard({ icon, value, label, color, bgColor, onPress, style }: Props) {
  const { colors, shadows: sh } = useTheme();

  return (
    <Card onPress={onPress} style={{ ...cardStyle, ...sh.md, ...style }}>
      <IconContainer icon={icon} color={color} bgColor={bgColor} size="md" />
      <Text variant="h2" color={color} style={{ marginTop: 12 }}>
        {String(value)}
      </Text>
      <Text variant="labelSmall" color={colors.textSecondary} style={{ marginTop: 2 }}>
        {label}
      </Text>
    </Card>
  );
}

const cardStyle: ViewStyle = {
  alignItems: 'center',
  paddingVertical: 20,
  borderRadius: 20,
};
