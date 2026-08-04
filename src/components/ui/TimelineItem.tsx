import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  icon: string;
  iconColor: string;
  iconBg: string;
  isLast?: boolean;
  children: React.ReactNode;
}

export function TimelineItem({ icon, iconColor, iconBg, isLast = false, children }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.lineCol}>
        <View style={[styles.dot, { backgroundColor: iconBg }]}>
          <MaterialCommunityIcons name={icon} size={14} color={iconColor} />
        </View>
        {!isLast && <View style={[styles.line, { backgroundColor: colors.borderLight }]} />}
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  lineCol: {
    width: 32,
    alignItems: 'center',
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  content: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 16,
  },
});
