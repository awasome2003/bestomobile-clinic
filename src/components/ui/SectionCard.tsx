import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';
import { IconContainer } from './IconContainer';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon: string;
  iconColor: string;
  iconBg: string;
  title: string;
  accentColor?: string;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function SectionCard({ icon, iconColor, iconBg, title, accentColor, children, style }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();

  return (
    <Card style={{ ...sectionStyle, overflow: 'hidden' as const, ...style }}>
      {accentColor && (
        <View
          style={[
            styles.accent,
            { backgroundColor: accentColor, borderTopLeftRadius: r.md, borderTopRightRadius: r.md },
          ]}
        />
      )}
      <View style={[styles.header, { marginBottom: s.sm }]}>
        <IconContainer icon={icon} color={iconColor} bgColor={iconBg} size="sm" />
        <Text variant="h4" style={{ marginLeft: s.sm, flex: 1 }}>
          {title}
        </Text>
      </View>
      {children}
    </Card>
  );
}

const sectionStyle: ViewStyle = {
  borderRadius: 16,
};

const styles = StyleSheet.create({
  accent: {
    height: 4,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
