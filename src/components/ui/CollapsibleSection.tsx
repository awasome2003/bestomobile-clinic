import React, { useCallback, useState } from 'react';
import { View, TouchableOpacity, StyleSheet, LayoutAnimation, Platform, UIManager } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from './Text';
import { IconContainer } from './IconContainer';
import { useTheme } from '../../theme/ThemeContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  title: string;
  icon?: string;
  iconColor?: string;
  iconBg?: string;
  badge?: string | number;
  defaultExpanded?: boolean;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}

export function CollapsibleSection({
  title,
  icon,
  iconColor,
  iconBg,
  badge,
  defaultExpanded = false,
  rightAction,
  children,
}: Props) {
  const { colors, radius: r } = useTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);

  const toggle = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderRadius: r.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}>
      <TouchableOpacity
        onPress={toggle}
        activeOpacity={0.7}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          {icon && (
            <IconContainer
              icon={icon}
              color={iconColor || colors.primary}
              bgColor={iconBg || colors.primaryLight}
              size="sm"
            />
          )}
          <Text variant="h4" style={icon ? { marginLeft: 12 } : undefined}>
            {title}
          </Text>
          {badge !== undefined && (
            <View style={[styles.badge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
              <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                {badge}
              </Text>
            </View>
          )}
        </View>
        {rightAction}
        <MaterialCommunityIcons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.textTertiary}
        />
      </TouchableOpacity>
      {expanded && <View style={styles.body}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  badge: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
});
