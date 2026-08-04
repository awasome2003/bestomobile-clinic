import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/ThemeContext';

export function HealthHomeSkeleton() {
  const { colors, radius: r } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Care Progress Ring placeholder */}
      <View style={styles.heroSection}>
        <Skeleton width={120} height={120} borderRadius={60} />
        <View style={styles.heroText}>
          <Skeleton width={140} height={20} borderRadius={r.sm} />
          <Skeleton width={100} height={14} borderRadius={r.sm} />
        </View>
      </View>

      {/* Quick Links row */}
      <View style={styles.quickLinks}>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width={110} height={44} borderRadius={r.lg} />
        ))}
      </View>

      {/* Section header */}
      <Skeleton width={160} height={18} borderRadius={r.sm} style={styles.sectionHeader} />

      {/* Cards */}
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} width="100%" height={80} borderRadius={r.lg} style={styles.card} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 24,
    marginTop: 16,
  },
  heroText: {
    gap: 8,
  },
  quickLinks: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  card: {
    marginBottom: 12,
  },
});
