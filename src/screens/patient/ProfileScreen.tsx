import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Avatar, ErrorState, IconContainer, SectionTitle } from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore, selectActivePatient, selectIsGuardian } from '../../store/patient.store';
import { ProfileSwitcher } from '../../components/patient/ProfileSwitcher';
import { useAuth } from '../../hooks/useAuth';
import type { PatientProfile } from '../../types/models';
import type { PatientProfileStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<PatientProfileStackParamList, 'ProfileHome'>;

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  routeParams?: Record<string, any>;
  color: string;
  bgColor: string;
  crossTab?: string;
  guardianOnly?: boolean;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const MENU_SECTIONS: MenuSection[] = [
  {
    title: 'Account',
    items: [
      { label: 'Edit Profile', icon: 'account-edit-outline', route: 'EditProfile', color: 'primary', bgColor: 'primaryLight' },
      { label: 'Manage Dependents', icon: 'account-child-outline', route: 'Dependents', color: 'warning', bgColor: 'warningLight', guardianOnly: true },
    ],
  },
  {
    title: 'Privacy & Security',
    items: [
      { label: 'Consents', icon: 'file-sign', route: 'ConsentList', color: 'info', bgColor: 'infoLight' },
      { label: 'Access Log', icon: 'shield-search', route: 'AccessLog', color: 'warning', bgColor: 'warningLight' },
    ],
  },
  {
    title: 'Feedback',
    items: [
      { label: 'Leave a Review', icon: 'star-outline', route: 'Review', color: 'secondary', bgColor: 'secondaryLight' },
    ],
  },
  {
    title: 'App',
    items: [
      { label: 'Notifications', icon: 'bell-outline', route: 'NotificationList', color: 'primary', bgColor: 'primaryLight', crossTab: 'HomeTab' },
      { label: 'Settings', icon: 'cog-outline', route: 'Settings', color: 'textSecondary', bgColor: 'backgroundTertiary' },
      { label: 'Privacy Policy', icon: 'shield-lock-outline', route: 'Policy', routeParams: { type: 'privacy' }, color: 'textTertiary', bgColor: 'backgroundSecondary' },
    ],
  },
];

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function ProfileScreen() {
  const { colors, radius: r, shadows: sh, spacing: s } = useTheme();
  const navigation = useNavigation<Nav>();
  const { logout } = useAuth();
  const activePatientId = usePatientStore((st) => st.activePatientId);
  const activePatient = usePatientStore(selectActivePatient);
  const isGuardian = usePatientStore(selectIsGuardian);

  const [profile, setProfile] = useState<PatientProfile | null>(activePatient);
  const [loading, setLoading] = useState(!activePatient);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [switcherVisible, setSwitcherVisible] = useState(false);

  const fetchProfile = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.getProfile(activePatientId);
      setProfile(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const onRefresh = () => { setRefreshing(true); fetchProfile(true); };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await logout();
          } catch {
            // Logout clears state regardless
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  const handleMenuPress = (item: MenuItem) => {
    // Review requires appointment context — guide the user instead of dead-end navigation
    if (item.route === 'Review') {
      Alert.alert(
        'Write a Review',
        'To write a review, go to your completed appointments and tap "Write a Review" on any appointment.',
        [{ text: 'OK' }],
      );
      return;
    }
    if (item.crossTab) {
      (navigation as any).navigate(item.crossTab, { screen: item.route, params: item.routeParams });
    } else {
      navigation.navigate(item.route as any, item.routeParams as any);
    }
  };

  if (loading) return <SafeScreen noPadding><DetailSkeleton showHeader sections={3} /></SafeScreen>;
  if (error && !profile) {
    return <SafeScreen><ErrorState error={error} onRetry={() => fetchProfile()} /></SafeScreen>;
  }

  const p = profile!;

  return (
    <SafeScreen noPadding>
      {/* Gradient Hero with Avatar */}
      <GradientHeader height={200}>
        <View style={styles.heroContent}>
          <View style={styles.heroCenter}>
            <Avatar name={p.name} source={p.avatar} size="xl" />
            <Text variant="h2" color="#fff" style={{ marginTop: 12 }}>{p.name}</Text>
            {p.email && (
              <Text variant="bodySmall" color="rgba(255,255,255,0.7)" style={{ marginTop: 2 }}>{p.email}</Text>
            )}
            <View style={styles.heroBadgeRow}>
              <View style={[styles.heroBadge, { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: r.full }]}>
                <MaterialCommunityIcons name="identifier" size={12} color="rgba(255,255,255,0.8)" />
                <Text variant="caption" color="rgba(255,255,255,0.9)" style={{ marginLeft: 4 }}>{p.patientId}</Text>
              </View>
              {isGuardian && (
                <TouchableOpacity
                  style={[styles.heroBadge, { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: r.full }]}
                  onPress={() => setSwitcherVisible(true)}
                >
                  <MaterialCommunityIcons name="account-switch" size={12} color="rgba(255,255,255,0.8)" />
                  <Text variant="caption" color="rgba(255,255,255,0.9)" style={{ marginLeft: 4 }}>Switch</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </GradientHeader>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Quick Info Cards */}
        <AnimatedSection delay={0}>
          <View style={styles.quickInfoRow}>
            {p.phone && (
              <View style={[styles.quickInfoCard, { backgroundColor: colors.cardBackground, borderRadius: r.xl }, sh.xs]}>
                <IconContainer icon="phone-outline" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>Phone</Text>
                <Text variant="labelSmall" numberOfLines={1}>{p.phone}</Text>
              </View>
            )}
            {p.bloodGroup && (
              <View style={[styles.quickInfoCard, { backgroundColor: colors.cardBackground, borderRadius: r.xl }, sh.xs]}>
                <IconContainer icon="water-outline" color={colors.error} bgColor={colors.errorLight} size="sm" />
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>Blood</Text>
                <Text variant="labelSmall">{p.bloodGroup}</Text>
              </View>
            )}
            {p.gender && (
              <View style={[styles.quickInfoCard, { backgroundColor: colors.cardBackground, borderRadius: r.xl }, sh.xs]}>
                <IconContainer icon="account-outline" color={colors.info} bgColor={colors.infoLight} size="sm" />
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>Gender</Text>
                <Text variant="labelSmall" style={{ textTransform: 'capitalize' }}>{p.gender}</Text>
              </View>
            )}
            {p.dateOfBirth && (
              <View style={[styles.quickInfoCard, { backgroundColor: colors.cardBackground, borderRadius: r.xl }, sh.xs]}>
                <IconContainer icon="cake-variant-outline" color={colors.warning} bgColor={colors.warningLight} size="sm" />
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 6 }}>DOB</Text>
                <Text variant="labelSmall" numberOfLines={1}>{p.dateOfBirth}</Text>
              </View>
            )}
          </View>
        </AnimatedSection>

        {/* Edit Profile Card */}
        <AnimatedSection delay={100}>
          <View style={{ paddingHorizontal: 20 }}>
            <Card
              onPress={() => navigation.navigate('EditProfile' as any)}
              style={{ ...styles.editProfileCard, ...sh.sm }}
            >
              <View style={styles.editProfileRow}>
                <IconContainer icon="account-edit-outline" color={colors.primary} bgColor={colors.primaryLight} size="md" />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text variant="label">Edit Profile</Text>
                  <Text variant="caption" color={colors.textTertiary}>Update your personal information</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
              </View>
            </Card>
          </View>
        </AnimatedSection>

        {/* Menu Sections */}
        {MENU_SECTIONS.filter((_, i) => i > 0).map((section, sIdx) => {
          const visibleItems = section.items.filter(
            (item) => !item.guardianOnly || isGuardian,
          );
          if (visibleItems.length === 0) return null;

          return (
            <AnimatedSection key={section.title} delay={200 + sIdx * 100}>
              <View style={styles.menuSection}>
                <View style={{ paddingHorizontal: 20 }}>
                  <SectionTitle title={section.title} />
                </View>
                <View style={{ paddingHorizontal: 20 }}>
                  {visibleItems.map((item) => (
                    <TouchableOpacity
                      key={item.label}
                      onPress={() => handleMenuPress(item)}
                      activeOpacity={0.7}
                      style={[styles.menuCard, { backgroundColor: colors.cardBackground, borderRadius: r.xl }, sh.xs]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <IconContainer
                          icon={item.icon}
                          color={(colors as any)[item.color]}
                          bgColor={(colors as any)[item.bgColor]}
                          size="sm"
                        />
                        <Text variant="label" style={{ marginLeft: 12 }}>{item.label}</Text>
                      </View>
                      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </AnimatedSection>
          );
        })}

        {/* Logout */}
        <AnimatedSection delay={500}>
          <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
            <TouchableOpacity
              onPress={handleLogout}
              disabled={loggingOut}
              activeOpacity={0.7}
              style={[styles.logoutBtn, { backgroundColor: colors.errorLight, borderRadius: r.full }]}
            >
              <MaterialCommunityIcons name="logout" size={18} color={colors.error} />
              <Text variant="label" color={colors.error} style={{ marginLeft: 8 }}>
                {loggingOut ? 'Logging out...' : 'Logout'}
              </Text>
            </TouchableOpacity>
          </View>
        </AnimatedSection>
      </ScrollView>
      <ProfileSwitcher visible={switcherVisible} onDismiss={() => setSwitcherVisible(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  heroContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  heroCenter: {
    alignItems: 'center',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  quickInfoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 8,
  },
  quickInfoCard: {
    flex: 1,
    minWidth: 70,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  editProfileCard: {
    padding: 16,
    borderRadius: 20,
    marginTop: 12,
  },
  editProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuSection: {
    marginTop: 8,
  },
  menuCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 8,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginTop: 8,
  },
});
