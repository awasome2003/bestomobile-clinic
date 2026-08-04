import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform, StatusBar } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme/ThemeContext';

const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) : 0;
const HEADER_MAX = 140;
const HEADER_MIN = 56;
const SCROLL_RANGE = HEADER_MAX - HEADER_MIN;

interface Props {
  title: string;
  subtitle?: string;
  scrollY: SharedValue<number>;
  gradient?: boolean;
  showBack?: boolean;
  rightActions?: React.ReactNode;
  children?: React.ReactNode;
}

export function CollapsibleHeader({
  title,
  subtitle,
  scrollY,
  gradient = false,
  showBack = false,
  rightActions,
  children,
}: Props) {
  const { colors, isDark, typography: t } = useTheme();
  const navigation = useNavigation();

  const containerStyle = useAnimatedStyle(() => ({
    height: interpolate(
      scrollY.value,
      [0, SCROLL_RANGE],
      [HEADER_MAX + STATUS_BAR_HEIGHT, HEADER_MIN + STATUS_BAR_HEIGHT],
      Extrapolation.CLAMP,
    ),
  }));

  const largeTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, SCROLL_RANGE * 0.5], [1, 0], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [0, SCROLL_RANGE],
          [0, -20],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const inlineTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [SCROLL_RANGE * 0.5, SCROLL_RANGE], [0, 1], Extrapolation.CLAMP),
  }));

  const expandedContentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, SCROLL_RANGE * 0.4], [1, 0], Extrapolation.CLAMP),
  }));

  const canGoBack = showBack && navigation.canGoBack();

  const inner = (
    <View style={[styles.inner, { paddingTop: STATUS_BAR_HEIGHT }]}>
      {/* Compact inline row (always rendered, fades in on scroll) */}
      <View style={styles.compactRow}>
        <View style={styles.left}>
          {canGoBack && (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={22}
                color={gradient ? '#ffffff' : colors.textPrimary}
              />
            </TouchableOpacity>
          )}
        </View>
        <Animated.Text
          style={[t.h4, { color: gradient ? '#ffffff' : colors.textPrimary }, inlineTitleStyle]}
          numberOfLines={1}
        >
          {title}
        </Animated.Text>
        <View style={styles.right}>{rightActions}</View>
      </View>

      {/* Expanded large title area (fades out on scroll) */}
      <Animated.View style={[styles.expandedArea, largeTitleStyle]}>
        {subtitle && (
          <Animated.Text
            style={[
              t.bodySmall,
              { color: gradient ? 'rgba(255,255,255,0.7)' : colors.textTertiary },
            ]}
          >
            {subtitle}
          </Animated.Text>
        )}
        <Animated.Text
          style={[
            t.h1,
            { color: gradient ? '#ffffff' : colors.textPrimary, marginTop: 2 },
          ]}
          numberOfLines={1}
        >
          {title}
        </Animated.Text>
      </Animated.View>

      {/* Optional expanded children (action bars, toggles, etc.) */}
      {children && (
        <Animated.View style={[styles.childrenArea, expandedContentStyle]}>
          {children}
        </Animated.View>
      )}
    </View>
  );

  if (gradient) {
    return (
      <Animated.View style={containerStyle}>
        <LinearGradient
          colors={[colors.headerGradientStart, colors.headerGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, { borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }]}
        >
          <View
            style={[
              styles.decorCircle,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)' },
            ]}
          />
          {inner}
        </LinearGradient>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        containerStyle,
        {
          backgroundColor: colors.surface,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
      ]}
    >
      {inner}
    </Animated.View>
  );
}

CollapsibleHeader.HEADER_MAX = HEADER_MAX;
CollapsibleHeader.HEADER_MIN = HEADER_MIN;
CollapsibleHeader.SCROLL_RANGE = SCROLL_RANGE;
CollapsibleHeader.STATUS_BAR_HEIGHT = STATUS_BAR_HEIGHT;

const styles = StyleSheet.create({
  inner: {
    flex: 1,
    overflow: 'hidden',
  },
  gradient: {
    flex: 1,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  compactRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  left: {
    width: 44,
    alignItems: 'flex-start',
  },
  right: {
    minWidth: 44,
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedArea: {
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  childrenArea: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
});
