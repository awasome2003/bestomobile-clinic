import React, { useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../components/ui';
import { useTheme } from '../theme/ThemeContext';
import { useInboxStore } from '../store/inbox.store';
import { ActiveConsultationBar } from '../components/doctor/ActiveConsultationBar';
import type { DoctorTabParamList } from '../types/navigation';
import { withOpacity } from '../utils/color';
import { DoctorHomeStack } from './DoctorHomeStack';
import { DoctorScheduleStack } from './DoctorScheduleStack';
import { DoctorInboxStack } from './DoctorInboxStack';
import { DoctorPatientsStack } from './DoctorPatientsStack';
import { DoctorMoreStack } from './DoctorMoreStack';

const Tab = createBottomTabNavigator<DoctorTabParamList>();

// Minimum bottom offset so the tab bar never sits flush against the edge
const MIN_BOTTOM = 8;

const TAB_ICONS: Record<string, string> = {
  HomeTab: 'home-variant',
  ScheduleTab: 'calendar-clock',
  InboxTab: 'inbox',
  PatientsTab: 'account-group',
  MoreTab: 'dots-horizontal',
};

const TAB_LABELS: Record<string, string> = {
  HomeTab: 'Home',
  ScheduleTab: 'Schedule',
  InboxTab: 'Inbox',
  PatientsTab: 'Patients',
  MoreTab: 'More',
};

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const unreadCount = useInboxStore((s) => s.items.filter((i) => !i.isRead).length);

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
      {/* Active consultation floating bar sits above the tab bar */}
      <ActiveConsultationBar />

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

            // Badge only on Inbox tab
            let badgeCount = 0;
            let badgeColor: string | undefined;
            if (route.name === 'InboxTab' && unreadCount > 0) {
              badgeCount = unreadCount;
              badgeColor = colors.error;
            }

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
                  <View
                    style={[
                      styles.activeGlow,
                      { backgroundColor: withOpacity(colors.primary, 0.12) },
                    ]}
                  />
                )}
                <View>
                  <MaterialCommunityIcons
                    name={iconName}
                    size={24}
                    color={
                      isFocused
                        ? colors.primary
                        : isDark
                          ? 'rgba(255,255,255,0.45)'
                          : 'rgba(15,23,42,0.35)'
                    }
                  />
                  {badgeCount > 0 && badgeColor && (
                    <View style={[styles.tabBadge, { backgroundColor: badgeColor }]}>
                      <Text variant="caption" color="#fff" style={styles.tabBadgeText}>
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  variant="caption"
                  color={
                    isFocused
                      ? colors.primary
                      : isDark
                        ? 'rgba(255,255,255,0.45)'
                        : 'rgba(15,23,42,0.35)'
                  }
                  style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
                {isFocused && (
                  <View
                    style={[styles.activeDot, { backgroundColor: colors.primary }]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </>
  );
}

export function DoctorTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="HomeTab" component={DoctorHomeStack} />
      <Tab.Screen name="ScheduleTab" component={DoctorScheduleStack} />
      <Tab.Screen name="InboxTab" component={DoctorInboxStack} />
      <Tab.Screen name="PatientsTab" component={DoctorPatientsStack} />
      <Tab.Screen name="MoreTab" component={DoctorMoreStack} />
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
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
  },
});
