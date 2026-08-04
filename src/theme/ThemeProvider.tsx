import React, { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeContext } from './ThemeContext';
import { lightColors, darkColors } from './colors';
import { typography } from './typography';
import { spacing, layout } from './spacing';
import { shadows } from './shadows';
import { radius } from './radius';
import type { Theme } from '../types/theme';

interface Props {
  mode?: 'light' | 'dark' | 'system';
  children: React.ReactNode;
}

export function ThemeProvider({ mode = 'system', children }: Props) {
  const systemScheme = useColorScheme();
  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';

  const theme: Theme = useMemo(
    () => ({
      isDark,
      colors: isDark ? darkColors : lightColors,
      typography,
      spacing,
      layout,
      shadows,
      radius,
    }),
    [isDark],
  );

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
}
