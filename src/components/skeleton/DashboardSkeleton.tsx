import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/ThemeContext';

export function DashboardSkeleton() {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {/* Gradient header placeholder */}
      <View style={[styles.header, { backgroundColor: colors.shimmer }]}>
        <Skeleton width={120} height={14} radius={4} style={{ marginBottom: 8 }} />
        <Skeleton width={180} height={24} radius={6} />
      </View>

      {/* Mode toggle */}
      <View style={styles.section}>
        <Skeleton width="100%" height={40} radius={12} />
      </View>

      {/* Day Progress Card */}
      <View style={styles.section}>
        <Skeleton width="100%" height={180} radius={24} />
      </View>

      {/* Monthly Stats Row */}
      <View style={[styles.section, styles.row]}>
        <Skeleton width="48%" height={120} radius={20} />
        <Skeleton width="48%" height={120} radius={20} />
      </View>

      {/* Schedule Preview */}
      <View style={styles.section}>
        <Skeleton width={140} height={18} radius={4} style={{ marginBottom: 12 }} />
        <Skeleton width="100%" height={200} radius={20} />
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Skeleton width={120} height={18} radius={4} style={{ marginBottom: 12 }} />
        <View style={styles.row}>
          <Skeleton width="30%" height={100} radius={20} />
          <Skeleton width="30%" height={100} radius={20} />
          <Skeleton width="30%" height={100} radius={20} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 180,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    padding: 20,
    justifyContent: 'flex-end',
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 24,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
