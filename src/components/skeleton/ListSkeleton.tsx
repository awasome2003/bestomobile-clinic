import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../ui/Skeleton';

interface Props {
  count?: number;
  showFilters?: boolean;
  showHeader?: boolean;
}

export function ListSkeleton({ count = 5, showFilters = true, showHeader = false }: Props) {
  return (
    <View style={styles.container}>
      {/* Optional gradient header placeholder */}
      {showHeader && <Skeleton width="100%" height={120} radius={0} style={{ borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }} />}

      <View style={styles.content}>
        {/* Filter chips */}
        {showFilters && (
          <View style={styles.filterRow}>
            {[80, 90, 100, 70].map((w, i) => (
              <Skeleton key={i} width={w} height={32} radius={16} style={{ marginRight: 8 }} />
            ))}
          </View>
        )}

        {/* Card skeletons */}
        {Array.from({ length: count }).map((_, i) => (
          <Skeleton key={i} width="100%" height={100} radius={16} style={{ marginBottom: 10 }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
});
