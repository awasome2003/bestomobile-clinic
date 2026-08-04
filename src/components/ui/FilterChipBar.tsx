import React from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Filter {
  key: string;
  label: string;
}

interface Props {
  filters: Filter[];
  onRemove: (key: string) => void;
  onClearAll?: () => void;
}

export function FilterChipBar({ filters, onRemove, onClearAll }: Props) {
  const { colors, radius: r } = useTheme();

  if (filters.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {filters.map((f) => (
          <View
            key={f.key}
            style={[styles.chip, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}
          >
            <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
              {f.label}
            </Text>
            <TouchableOpacity
              onPress={() => onRemove(f.key)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={styles.closeBtn}
            >
              <MaterialCommunityIcons name="close-circle" size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>
        ))}
        {onClearAll && filters.length > 1 && (
          <TouchableOpacity onPress={onClearAll} style={styles.clearAll}>
            <Text variant="caption" color={colors.error} style={{ fontWeight: '600' }}>
              Clear all
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 6,
  },
  scroll: {
    paddingHorizontal: 20,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  closeBtn: {
    marginLeft: 2,
  },
  clearAll: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
});
