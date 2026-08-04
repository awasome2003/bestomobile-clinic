import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

interface ProfileMenuSectionProps {
  title: string;
  children: React.ReactNode;
}

export function ProfileMenuSection({ title, children }: ProfileMenuSectionProps) {
  const { colors, radius: r } = useTheme();

  return (
    <View style={styles.section}>
      <Text variant="labelSmall" color={colors.textTertiary} style={styles.title}>
        {title.toUpperCase()}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: r.lg }]}>
        {React.Children.map(children, (child, index) => (
          <>
            {child}
            {index < React.Children.count(children) - 1 && (
              <View style={[styles.divider, { backgroundColor: colors.borderLight, marginLeft: 58 }]} />
            )}
          </>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
  },
  title: {
    paddingHorizontal: 4,
    marginBottom: 8,
    letterSpacing: 0.8,
  },
  card: {
    paddingHorizontal: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
