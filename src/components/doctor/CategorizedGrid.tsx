import React from 'react';
import { View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Text, IconContainer } from '../ui';
import { useTheme } from '../../theme/ThemeContext';

export interface GridItem {
  key: string;
  icon: string;
  label: string;
  color: string;
  bgColor: string;
  onPress: () => void;
  badge?: number;
}

export interface GridSection {
  title: string;
  items: GridItem[];
}

interface Props {
  sections: GridSection[];
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const H_PADDING = 16;
const GAP = 12;
const ITEM_WIDTH = Math.floor((SCREEN_WIDTH - H_PADDING * 2 - GAP * 2) / 3);

export function CategorizedGrid({ sections }: Props) {
  const { colors, radius: r, shadows } = useTheme();

  return (
    <View style={styles.container}>
      {sections.map((section, sectionIdx) => (
        <View key={section.title} style={styles.section}>
          {sectionIdx > 0 && (
            <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />
          )}
          <View style={styles.sectionHeader}>
            <View style={[styles.accentBar, { backgroundColor: colors.primary }]} />
            <Text
              variant="label"
              color={colors.textSecondary}
              style={styles.sectionTitle}
            >
              {section.title}
            </Text>
          </View>
          <View style={styles.grid}>
            {section.items.map((item) => (
              <TouchableOpacity
                key={item.key}
                onPress={item.onPress}
                activeOpacity={0.7}
                style={[
                  styles.gridItem,
                  {
                    width: ITEM_WIDTH,
                    backgroundColor: colors.surface,
                    borderRadius: r.xl,
                    ...shadows.sm,
                  },
                ]}
              >
                <View style={{ position: 'relative' }}>
                  <IconContainer icon={item.icon} color={item.color} bgColor={item.bgColor} size="lg" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <View style={[styles.badge, { backgroundColor: colors.error }]}>
                      <Text variant="caption" color="#ffffff" style={{ fontSize: 9, fontWeight: '700' }}>
                        {item.badge > 9 ? '9+' : item.badge}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  variant="labelSmall"
                  align="center"
                  numberOfLines={2}
                  style={{ marginTop: 10, lineHeight: 15 }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: H_PADDING,
  },
  section: {
    marginBottom: 20,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  accentBar: {
    width: 3,
    height: 16,
    borderRadius: 2,
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  gridItem: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 8,
    minHeight: 110,
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
});
