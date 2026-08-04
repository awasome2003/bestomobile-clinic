import { Platform, TextStyle } from 'react-native';

const fontFamily = Platform.select({
  ios: 'Inter',
  android: 'Inter',
}) as string;

export const typography = {
  h1: {
    fontFamily: `${fontFamily}-Bold`,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  } as TextStyle,
  h2: {
    fontFamily: `${fontFamily}-SemiBold`,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  } as TextStyle,
  h3: {
    fontFamily: `${fontFamily}-SemiBold`,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  } as TextStyle,
  h4: {
    fontFamily: `${fontFamily}-Medium`,
    fontSize: 16,
    lineHeight: 22,
  } as TextStyle,
  bodyLarge: {
    fontFamily: `${fontFamily}-Regular`,
    fontSize: 16,
    lineHeight: 24,
  } as TextStyle,
  body: {
    fontFamily: `${fontFamily}-Regular`,
    fontSize: 14,
    lineHeight: 20,
  } as TextStyle,
  bodySmall: {
    fontFamily: `${fontFamily}-Regular`,
    fontSize: 12,
    lineHeight: 16,
  } as TextStyle,
  label: {
    fontFamily: `${fontFamily}-Medium`,
    fontSize: 14,
    lineHeight: 20,
  } as TextStyle,
  labelSmall: {
    fontFamily: `${fontFamily}-Medium`,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  } as TextStyle,
  button: {
    fontFamily: `${fontFamily}-SemiBold`,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.1,
  } as TextStyle,
  buttonSmall: {
    fontFamily: `${fontFamily}-Medium`,
    fontSize: 13,
    lineHeight: 18,
  } as TextStyle,
  caption: {
    fontFamily: `${fontFamily}-Regular`,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.3,
  } as TextStyle,
} as const;
