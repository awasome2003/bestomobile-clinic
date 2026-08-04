import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const SIZES = { sm: 36, md: 48, lg: 56 } as const;
const ICON_SIZES = { sm: 18, md: 24, lg: 28 } as const;

interface Props {
  icon: string;
  color: string;
  bgColor: string;
  size?: 'sm' | 'md' | 'lg';
  iconScale?: number;
}

export function IconContainer({ icon, color, bgColor, size = 'md', iconScale }: Props) {
  const dim = SIZES[size];
  const iconSize = iconScale || ICON_SIZES[size];

  return (
    <View style={[styles.container, { width: dim, height: dim, borderRadius: dim / 2, backgroundColor: bgColor }]}>
      <MaterialCommunityIcons name={icon} size={iconSize} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
