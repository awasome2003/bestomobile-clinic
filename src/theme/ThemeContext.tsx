import React, { createContext, useContext } from 'react';
import type { Theme } from '../types/theme';
import { lightColors } from './colors';
import { typography } from './typography';
import { spacing, layout } from './spacing';
import { shadows } from './shadows';
import { radius } from './radius';

const defaultTheme: Theme = {
  isDark: false,
  colors: lightColors,
  typography,
  spacing,
  layout,
  shadows,
  radius,
};

export const ThemeContext = createContext<Theme>(defaultTheme);

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
