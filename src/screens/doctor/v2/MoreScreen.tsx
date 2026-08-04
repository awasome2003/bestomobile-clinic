import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Avatar } from '../../../components/ui';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { CategorizedGrid, type GridSection } from '../../../components/doctor/CategorizedGrid';
import { useTheme } from '../../../theme/ThemeContext';
import { useAuthStore } from '../../../store/auth.store';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { withOpacity } from '../../../utils/color';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;

export function MoreScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((s) => s.user);
  const hasInventory = useAuthStore((s) => s.hasPermission('inventory:read'));
  const logout = useAuthStore((s) => s.logout);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  const sections: GridSection[] = useMemo(() => {
    const clinicItems = [
      ...(hasInventory
        ? [{ key: 'inventory', icon: 'package-variant-closed', label: 'Inventory', color: colors.primary, bgColor: withOpacity(colors.primary, 0.1), onPress: () => navigation.navigate('InventoryList') }]
        : []),
      { key: 'rooms', icon: 'door-open', label: 'Rooms', color: colors.info, bgColor: withOpacity(colors.info, 0.1), onPress: () => navigation.navigate('RoomMonitor') },
      { key: 'queue', icon: 'account-clock', label: 'Queue', color: colors.warning, bgColor: withOpacity(colors.warning, 0.1), onPress: () => navigation.navigate('QueueManagement') },
    ];

    const clinicalItems = [
      { key: 'templates', icon: 'file-document-edit', label: 'Templates', color: colors.success, bgColor: withOpacity(colors.success, 0.1), onPress: () => navigation.navigate('TemplateList') },
      { key: 'procedures', icon: 'medical-bag', label: 'Procedures', color: colors.primary, bgColor: withOpacity(colors.primary, 0.1), onPress: () => navigation.navigate('ProcedureList') },
      { key: 'availability', icon: 'calendar-check', label: 'Availability', color: colors.info, bgColor: withOpacity(colors.info, 0.1), onPress: () => navigation.navigate('AvailabilityOverview') },
      { key: 'schedule-mgmt', icon: 'calendar-edit', label: 'Schedule Mgmt', color: colors.warning, bgColor: withOpacity(colors.warning, 0.1), onPress: () => navigation.navigate('ScheduleManagement') },
      { key: 'prescriptions', icon: 'pill', label: 'Prescriptions', color: colors.error, bgColor: withOpacity(colors.error, 0.1), onPress: () => navigation.navigate('PrescriptionList') },
      { key: 'follow-ups', icon: 'calendar-account', label: 'Follow-ups', color: colors.success, bgColor: withOpacity(colors.success, 0.1), onPress: () => navigation.navigate('FollowUpList') },
      { key: 'telemedicine', icon: 'video-account', label: 'Telemedicine', color: colors.primary, bgColor: withOpacity(colors.primary, 0.1), onPress: () => navigation.navigate('TelemedicineList') },
    ];

    const insightsItems = [
      { key: 'analytics', icon: 'chart-line', label: 'Analytics', color: colors.primary, bgColor: withOpacity(colors.primary, 0.1), onPress: () => navigation.navigate('AnalyticsDashboard') },
      { key: 'compliance', icon: 'shield-check', label: 'Compliance', color: colors.success, bgColor: withOpacity(colors.success, 0.1), onPress: () => navigation.navigate('ComplianceSummary') },
      { key: 'consultations', icon: 'stethoscope', label: 'Consultations', color: colors.info, bgColor: withOpacity(colors.info, 0.1), onPress: () => navigation.navigate('ConsultationList') },
    ];

    const accountItems = [
      { key: 'profile', icon: 'account-circle', label: 'Profile', color: colors.primary, bgColor: withOpacity(colors.primary, 0.1), onPress: () => navigation.navigate('Profile') },
      { key: 'settings', icon: 'cog', label: 'Settings', color: colors.textSecondary, bgColor: withOpacity(colors.textSecondary, 0.1), onPress: () => navigation.navigate('Settings') },
      { key: 'legal', icon: 'file-document', label: 'Legal', color: colors.textSecondary, bgColor: withOpacity(colors.textSecondary, 0.1), onPress: () => navigation.navigate('Policy', { type: 'terms' }) },
    ];

    return [
      { title: 'Clinic', items: clinicItems },
      { title: 'Clinical', items: clinicalItems },
      { title: 'Insights', items: insightsItems },
      { title: 'Account', items: accountItems },
    ];
  }, [colors, navigation, hasInventory]);

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="More" />

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Doctor Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Avatar name={user?.name || 'Doctor'} size={52} uri={user?.avatar} />
          <View style={styles.profileInfo}>
            <Text variant="body1" style={{ fontWeight: '600' }}>{user?.name || 'Doctor'}</Text>
            <Text variant="caption" color={colors.textSecondary}>
              {(user as any)?.specialization || 'Doctor'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            style={[styles.viewProfileBtn, { backgroundColor: colors.primaryLight }]}
            activeOpacity={0.7}
          >
            <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>View</Text>
          </TouchableOpacity>
        </View>

        {/* Categorized Grid */}
        <CategorizedGrid sections={sections} />

        {/* Logout */}
        <TouchableOpacity
          onPress={logout}
          style={[styles.logoutBtn, { borderColor: colors.error }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="logout" size={18} color={colors.error} />
          <Text variant="label" color={colors.error} style={{ marginLeft: 8 }}>Log Out</Text>
        </TouchableOpacity>
      </Animated.ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    margin: 16, padding: 16,
    borderRadius: 16, borderWidth: StyleSheet.hairlineWidth,
  },
  profileInfo: { marginLeft: 12, flex: 1 },
  viewProfileBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: 16, marginTop: 8, paddingVertical: 14,
    borderRadius: 14, borderWidth: 1,
  },
});
