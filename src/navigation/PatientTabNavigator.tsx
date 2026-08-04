import React, { useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../components/ui';
import { useTheme } from '../theme/ThemeContext';
import type { PatientTabParamList } from '../types/navigation';
import { PatientHomeStack } from './PatientHomeStack';
import { PatientAppointmentStack } from './PatientAppointmentStack';
import { PatientHealthStack } from './PatientHealthStack';
import { PatientProfileStack } from './PatientProfileStack';

const Tab = createBottomTabNavigator<PatientTabParamList>();

const TAB_ICONS: Record<string, string> = {
  HomeTab: 'home-variant',
  AppointmentsTab: 'calendar-clock',
  HealthTab: 'heart-pulse',
  ProfileTab: 'account-circle',
};

const TAB_LABELS: Record<string, string> = {
  HomeTab: 'Home',
  AppointmentsTab: 'Appts',
  HealthTab: 'Health',
  ProfileTab: 'Profile',
};

// Minimum bottom offset so the tab bar never sits flush against the edge
const MIN_BOTTOM = 8;

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  // Adapt to the actual system inset — works for gesture nav, 3-button nav,
  // and notched/non-notched devices without any hardcoded platform checks.
  const bottomOffset = Math.max(insets.bottom, MIN_BOTTOM);

  const dynamicStyles = useMemo(
    () => ({
      bottomFill: { height: bottomOffset },
      floatingWrapper: { bottom: bottomOffset },
    }),
    [bottomOffset],
  );

  return (
    <>
    <View style={[styles.bottomFill, dynamicStyles.bottomFill, { backgroundColor: colors.background }]} />
    <View style={[styles.floatingWrapper, dynamicStyles.floatingWrapper]}>
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? 'rgba(15, 23, 42, 0.95)'
              : 'rgba(255, 255, 255, 0.92)',
          },
        ]}
      />
      <View style={styles.tabRow}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const iconName = TAB_ICONS[route.name] || 'circle';
          const label = TAB_LABELS[route.name] || route.name;
          const inactiveColor = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.35)';
          const tintColor = isFocused ? colors.primary : inactiveColor;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              if (isFocused) {
                navigation.dispatch(
                  CommonActions.reset({
                    index: 0,
                    routes: [{ name: route.name }],
                  }),
                );
              } else {
                navigation.navigate(route.name);
              }
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.7}
              style={styles.tabItem}
            >
              {isFocused && (
                <View style={[styles.activeGlow, { backgroundColor: colors.primary + '20' }]} />
              )}
              <MaterialCommunityIcons name={iconName} size={24} color={tintColor} />
              <Text
                variant="caption"
                color={tintColor}
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
                numberOfLines={1}
              >
                {label}
              </Text>
              {isFocused && (
                <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
    </>
  );
}

export function PatientTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="HomeTab" component={PatientHomeStack} />
      <Tab.Screen name="AppointmentsTab" component={PatientAppointmentStack} />
      <Tab.Screen name="HealthTab" component={PatientHealthStack} />
      <Tab.Screen name="ProfileTab" component={PatientProfileStack} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  bottomFill: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  floatingWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 16,
  },
  tabRow: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingBottom: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  activeGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
  },
  tabLabel: {
    marginTop: 3,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 4,
  },
});
