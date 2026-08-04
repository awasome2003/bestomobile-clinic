import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../ui/Skeleton';

interface Props {
  showHeader?: boolean;
  sections?: number;
}

export function DetailSkeleton({ showHeader = true, sections = 3 }: Props) {
  return (
    <View style={styles.container}>
      {/* Header gradient placeholder */}
      {showHeader && (
        <Skeleton
          width="100%"
          height={160}
          radius={0}
          style={{ borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}
        />
      )}

      <View style={styles.content}>
        {/* Hero card */}
        <Skeleton width="100%" height={80} radius={16} style={{ marginBottom: 16 }} />

        {/* Section cards */}
        {Array.from({ length: sections }).map((_, i) => (
          <View key={i} style={{ marginBottom: 16 }}>
            <View style={styles.sectionHeader}>
              <Skeleton width={36} height={36} radius={18} />
              <Skeleton width={140} height={16} radius={4} style={{ marginLeft: 10 }} />
            </View>
            <Skeleton width="100%" height={60} radius={12} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
});
