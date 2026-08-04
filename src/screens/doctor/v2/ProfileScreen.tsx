import React, { useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Avatar, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { useAuthStore } from '../../../store/auth.store';
import { useAuth } from '../../../hooks/useAuth';
import { formatINR } from '../../../utils/currency';
import { doctorApi } from '../../../api/doctor.api';
import { secureStorage } from '../../../utils/storage';
import { STORAGE_KEYS } from '../../../constants/storage-keys';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;

const MENU_ITEMS = [
  { label: 'Edit Profile', icon: 'pencil-outline', color: 'primary', bgColor: 'primaryLight', screen: 'EditProfile' },
  { label: 'Settings', icon: 'cog-outline', color: 'textSecondary', bgColor: 'backgroundTertiary', screen: 'Settings' },
  { label: 'Notifications', icon: 'bell-outline', color: 'primary', bgColor: 'primaryLight', crossTab: 'HomeTab', screen: 'NotificationList' },
  { label: 'My Patients', icon: 'account-group-outline', color: 'info', bgColor: 'infoLight', crossTab: 'PatientsTab', screen: null },
] as const;

export function ProfileScreen() {
  const { colors, radius: r, shadows: sh } = useTheme();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((state) => state.user);
  const { logout } = useAuth();

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  useEffect(() => {
    (async () => {
      try {
        const res = await doctorApi.getProfile();
        const fresh = res.data;
        const current = useAuthStore.getState().user;
        if (current && fresh) {
          const merged = { ...current, ...fresh };
          useAuthStore.setState({ user: merged });
          await secureStorage.setToken(STORAGE_KEYS.USER, JSON.stringify(merged));
        }
      } catch {
        // Silently fail — cached data still shown
      }
    })();
  }, []);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => { await logout(); } },
    ]);
  };

  if (!user) {
    return (
      <SafeScreen noPadding>
        <CollapsibleHeader scrollY={scrollY} title="Profile" showBack />
        <View style={styles.center}>
          <Text variant="body" color={colors.textTertiary}>Not authenticated</Text>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Profile" showBack />
      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Avatar + Name */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatarRing, { backgroundColor: colors.surface, borderColor: colors.surface }, sh.lg]}>
            <Avatar name={user.name} source={user.avatar} size={72} />
          </View>
          <Text variant="h2" style={{ marginTop: 12 }}>{user.name}</Text>
          <Text variant="body" color={colors.textSecondary}>{user.email}</Text>
          {user.specialization && (
            <View style={[styles.specBadge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
              <MaterialCommunityIcons name="stethoscope" size={14} color={colors.primary} />
              <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>{user.specialization}</Text>
            </View>
          )}
        </View>

        <View style={{ paddingHorizontal: 16 }}>
          {/* Professional Details */}
          <Card style={styles.sectionCard}>
            <SectionHeader icon="briefcase-outline" label="Professional Details" />
            <ProfileRow label="Specialization" value={user.specialization || 'Not specified'} />
            <ProfileRow label="License Number" value={user.licenseNumber || 'Not specified'} />
            <ProfileRow label="Consultation Fee" value={user.consultationFee ? formatINR(user.consultationFee) : 'Not set'} />
            <ProfileRow label="Department" value={typeof user.department === 'object' && user.department ? user.department.name : (user.department as string) || 'General'} />
            <ProfileRow label="Status" value={user.isActive ? 'Active' : 'Inactive'} />
          </Card>

          {/* Contact Info */}
          <Card style={styles.sectionCard}>
            <SectionHeader icon="card-account-details-outline" label="Contact Information" />
            <ProfileRow label="Email" value={user.email} />
            <ProfileRow label="Phone" value={user.phone || 'Not provided'} />
          </Card>

          {/* Menu Items */}
          {MENU_ITEMS.map((item) => (
            <TouchableOpacity key={item.label}
              onPress={() => {
                if (item.crossTab) {
                  const parent = (navigation as any).getParent?.();
                  if (parent) parent.navigate(item.crossTab, item.screen ? { screen: item.screen } : undefined);
                } else if (item.screen) {
                  navigation.navigate(item.screen as any);
                }
              }}
              activeOpacity={0.7}
              style={[styles.menuCard, { backgroundColor: colors.cardBackground, borderRadius: r.xl }, sh.xs]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <IconContainer icon={item.icon} color={(colors as any)[item.color]} bgColor={(colors as any)[item.bgColor]} size="sm" />
                <Text variant="label" style={{ marginLeft: 12 }}>{item.label}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          ))}

          {/* Logout */}
          <TouchableOpacity onPress={handleLogout} activeOpacity={0.7}
            style={[styles.logoutBtn, { backgroundColor: colors.errorLight, borderRadius: r.full }]}>
            <MaterialCommunityIcons name="logout" size={18} color={colors.error} />
            <Text variant="label" color={colors.error} style={{ marginLeft: 8 }}>Logout</Text>
          </TouchableOpacity>
        </View>
      </Animated.ScrollView>
    </SafeScreen>
  );
}

function SectionHeader({ icon, label }: { icon: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeaderRow}>
      <IconContainer icon={icon} color={colors.primary} bgColor={colors.primaryLight} size="md" />
      <Text variant="h4" style={{ marginLeft: 12 }}>{label}</Text>
    </View>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.profileRow}>
      <Text variant="caption" color={colors.textTertiary}>{label}</Text>
      <Text variant="label" style={{ maxWidth: '65%' }} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarSection: { alignItems: 'center', paddingVertical: 24 },
  avatarRing: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 4 },
  specBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, marginTop: 8 },
  sectionCard: { marginBottom: 16, padding: 20 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  profileRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  menuCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, marginBottom: 8 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, marginTop: 16 },
});
