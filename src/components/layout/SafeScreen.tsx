import React from 'react';
import { SafeAreaView, StatusBar, ScrollView, View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  noPadding?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

export function SafeScreen({ children, scroll = false, style, noPadding }: Props) {
  const { colors, isDark, layout: l } = useTheme();
  const Container = scroll ? ScrollView : View;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <Container
        style={[styles.container, !noPadding && { paddingHorizontal: l.screenPaddingH }, style]}
        {...(scroll ? { showsVerticalScrollIndicator: false, contentContainerStyle: { paddingBottom: 24 } } : {})}
      >
        {children}
      </Container>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
});
