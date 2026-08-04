import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  title: string;
  showBack?: boolean;
  rightAction?: React.ReactNode;
}

export function Header({ title, showBack = true, rightAction }: Props) {
  const { colors, typography: t, layout: l, shadows } = useTheme();
  const navigation = useNavigation();

  return (
    <View style={[styles.header, { height: l.headerHeight, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }, shadows.xs]}>
      <View style={styles.left}>
        {showBack && navigation.canGoBack() && (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={[t.h3, { color: colors.primary }]}>&#8249;</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={[t.h4, { color: colors.textPrimary }]} numberOfLines={1}>{title}</Text>
      <View style={styles.right}>{rightAction}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  left: { width: 44, alignItems: 'flex-start' },
  right: { width: 44, alignItems: 'flex-end' },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
