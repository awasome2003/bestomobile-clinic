import React from 'react';
import { ScrollView, TouchableOpacity, View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

interface QuickLink {
  icon: string;
  label: string;
  color: string;
  bgColor: string;
  onPress: () => void;
}

interface HealthQuickLinksProps {
  links: QuickLink[];
}

export function HealthQuickLinks({ links }: HealthQuickLinksProps) {
  const { colors, radius: r, shadows } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {links.map((link) => (
        <TouchableOpacity
          key={link.label}
          style={[styles.chip, { backgroundColor: colors.surface, borderRadius: r.lg }, shadows.sm]}
          onPress={link.onPress}
          activeOpacity={0.7}
        >
          <View style={[styles.iconCircle, { backgroundColor: link.bgColor, borderRadius: r.sm }]}>
            <MaterialCommunityIcons name={link.icon} size={18} color={link.color} />
          </View>
          <Text variant="labelSmall" color={colors.textPrimary} numberOfLines={1}>
            {link.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 10,
    paddingVertical: 4,
    paddingHorizontal: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
