import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Skeleton } from '../ui/Skeleton';
import { useTheme } from '../../theme/ThemeContext';

export function ProfileSkeleton() {
  const { colors, radius: r } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Avatar + name header */}
      <View style={styles.header}>
        <Skeleton width={80} height={80} borderRadius={40} />
        <View style={styles.headerText}>
          <Skeleton width={160} height={22} borderRadius={r.sm} />
          <Skeleton width={120} height={14} borderRadius={r.sm} />
          <Skeleton width={180} height={14} borderRadius={r.sm} />
        </View>
      </View>

      {/* Menu sections */}
      {[1, 2, 3].map((section) => (
        <View key={section} style={styles.section}>
          <Skeleton width={80} height={12} borderRadius={r.xs} style={styles.sectionTitle} />
          <View style={[styles.menuCard, { borderRadius: r.lg }]}>
            {[1, 2, 3].map((row) => (
              <View key={row} style={styles.menuRow}>
                <Skeleton width={40} height={40} borderRadius={r.md} />
                <Skeleton width={140} height={16} borderRadius={r.sm} style={{ marginLeft: 14 }} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 32,
    marginTop: 16,
  },
  headerText: {
    gap: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  menuCard: {
    gap: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
});
