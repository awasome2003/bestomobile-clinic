import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  source?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

const SIZES = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80, '2xl': 120 };

export function Avatar({ source, name, size = 'md' }: Props) {
  const { colors, radius: r } = useTheme();
  const dim = SIZES[size];
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const fontSize =
    size === 'xs' ? 'caption' :
    size === 'sm' ? 'caption' :
    size === 'md' ? 'labelSmall' :
    size === 'lg' ? 'label' :
    size === 'xl' ? 'h3' : 'h2';

  if (source) {
    return <Image source={{ uri: source }} style={{ width: dim, height: dim, borderRadius: r.full }} />;
  }

  return (
    <LinearGradient
      colors={[colors.primary, colors.primaryPressed]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.fallback, { width: dim, height: dim, borderRadius: r.full }]}
    >
      <Text variant={fontSize} color={colors.textInverse}>{initials}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});
