import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  tabs: string[];
  activeIndex: number;
  onChange: (index: number) => void;
  variant?: 'default' | 'pill';
}

export function TabBar({ tabs, activeIndex, onChange, variant = 'default' }: Props) {
  const { colors, radius: r } = useTheme();
  const isPill = variant === 'pill';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.backgroundSecondary,
          borderRadius: isPill ? r.full : r.md,
        },
      ]}
    >
      {tabs.map((tab, i) => {
        const isActive = i === activeIndex;
        return (
          <TouchableOpacity
            key={tab}
            onPress={() => onChange(i)}
            style={[
              styles.tab,
              {
                borderRadius: isPill ? r.full : r.sm,
                height: isPill ? 44 : 36,
              },
              isActive && {
                backgroundColor: isPill ? colors.primary : colors.surface,
              },
            ]}
          >
            <Text
              variant="label"
              color={isActive ? (isPill ? colors.textInverse : colors.primary) : colors.textTertiary}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', padding: 4, marginBottom: 16 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
