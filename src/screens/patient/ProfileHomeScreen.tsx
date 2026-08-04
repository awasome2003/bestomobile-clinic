import React, { useCallback, useState } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Platform, StatusBar, Alert } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeScreen } from '../../components/layout/SafeScreen';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Avatar, Button } from '../../components/ui';
import { MenuRow } from '../../components/ui/MenuRow';
import { ProfileMenuSection } from '../../components/patient/ProfileMenuSection';
import { ProfileSkeleton } from '../../components/skeleton/ProfileSkeleton';
import { ProfileSwitcher } from '../../components/patient/ProfileSwitcher';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { usePatientStore, selectActivePatient, selectIsGuardian } from '../../store/patient.store';
import { useAuth } from '../../hooks/useAuth';
import { portalApi } from '../../api/portal.api';
import { notificationApi } from '../../api/notification.api';
import type { PatientProfileStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<PatientProfileStackParamList, 'ProfileHome'>;

export function ProfileHomeScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore((s) => s.user);
  const clinicName = useAuthStore((s) => s.clinicName);
  const clinicCode = useAuthStore((s) => s.clinicCode);
  const activePatient = usePatientStore(selectActivePatient);
  const isGuardian = usePatientStore(selectIsGuardian);
  const setPatients = usePatientStore((st) => st.setPatients);
  const { logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [switcherVisible, setSwitcherVisible] = useState(false);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [, setUnreadNotifs] = useState(0);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const profilesRes = await portalApi.getProfiles();
      setPatients(profilesRes.data);

      // Use active patient from store (respects profile switching), fall back to first profile
      const patientId = activePatient?._id || profilesRes.data[0]?._id;
      if (patientId) {
        portalApi.getDashboard(patientId)
          .then((res) => setPendingPayments(res.data?.pendingPayments?.count ?? 0))
          .catch(() => setPendingPayments(0));
      }

      notificationApi.unreadCount()
        .then((res) => {
          const count = typeof res.data === 'number' ? res.data : (res.data as any)?.unreadCount ?? 0;
          setUnreadNotifs(count);
        })
        .catch(() => {});
    } catch {
      // Profile fetch failed — don't reset existing data on silent refresh
      if (!silent) setLoading(false);
    }
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setPatients, activePatient?._id]);

  useFocusEffect(
    useCallback(() => {
      fetchData(true);
    }, [fetchData]),
  );

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: () => logout() },
      ],
    );
  };

  const onRefresh = () => { setRefreshing(true); fetchData(true); };

  if (loading && !activePatient) return <SafeScreen noPadding><ProfileSkeleton /></SafeScreen>;

  const displayName = activePatient?.name || user?.name || 'Patient';
  const displayEmail = user?.email || '';

  return (
    <SafeScreen noPadding>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* ── Profile Header ── */}
        <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) + 16 : 16 }]}>
          <Avatar name={displayName} source={activePatient?.avatar} size="xl" />
          <View style={styles.headerInfo}>
            <Text variant="h2" color={colors.textPrimary}>{displayName}</Text>
            {displayEmail ? (
              <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 2 }}>
                {displayEmail}
              </Text>
            ) : null}
            {clinicName && (
              <View style={[styles.clinicBadge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                <Text variant="caption" color={colors.primary}>
                  {clinicName}{clinicCode ? ` · ${clinicCode}` : ''}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* ── Guardian Switcher ── */}
        {isGuardian && (
          <View style={{ paddingHorizontal: 20, marginBottom: 8 }}>
            <Button
              variant="outline"
              size="sm"
              title="Switch Profile"
              leftIcon={<MaterialCommunityIcons name="account-switch-outline" size={16} color={colors.primary} />}
              onPress={() => setSwitcherVisible(true)}
            />
          </View>
        )}

        {/* ── Menu Sections ── */}
        <View style={styles.menuContainer}>
          <ProfileMenuSection title="Account">
            <MenuRow
              icon="account-edit-outline"
              label="Edit Profile"
              onPress={() => navigation.navigate('EditProfile')}
            />
            {isGuardian ? (
              <MenuRow
                icon="account-group-outline"
                label="Dependents"
                onPress={() => navigation.navigate('Dependents')}
                iconColor={colors.secondary}
                iconBgColor={colors.secondaryLight}
              />
            ) : (
              // Under-18s cannot register on their own, so a parent needs a way
              // to upgrade an existing patient account into a guardian one.
              <MenuRow
                icon="account-child-outline"
                label="Add a Family Member"
                onPress={() => navigation.navigate('BecomeGuardian')}
                iconColor={colors.secondary}
                iconBgColor={colors.secondaryLight}
              />
            )}
          </ProfileMenuSection>

          <ProfileMenuSection title="Billing">
            <MenuRow
              icon="receipt"
              label="Payments & Invoices"
              badge={pendingPayments > 0 ? pendingPayments : undefined}
              onPress={() => navigation.navigate('PaymentHistory')}
              iconColor={colors.warning}
              iconBgColor={colors.warningLight}
            />
            <MenuRow
              icon="chart-line"
              label="Financial Summary"
              onPress={() => navigation.navigate('FinancialSummary')}
              iconColor={colors.warning}
              iconBgColor={colors.warningLight}
            />
          </ProfileMenuSection>

          <ProfileMenuSection title="Privacy & Data">
            <MenuRow
              icon="shield-check-outline"
              label="Consents"
              onPress={() => navigation.navigate('ConsentList')}
              iconColor={colors.info}
              iconBgColor={colors.infoLight}
            />
            <MenuRow
              icon="eye-outline"
              label="Access Log"
              onPress={() => navigation.navigate('AccessLog')}
              iconColor={colors.info}
              iconBgColor={colors.infoLight}
            />
            <MenuRow
              icon="share-variant-outline"
              label="Share Records"
              onPress={() => navigation.navigate('ShareRecords')}
              iconColor={colors.info}
              iconBgColor={colors.infoLight}
            />
          </ProfileMenuSection>

          <ProfileMenuSection title="Feedback">
            <MenuRow
              icon="star-outline"
              label="Write a Review"
              onPress={() => Alert.alert(
                'Write a Review',
                'To write a review, go to your completed appointments and tap "Write a Review" on any appointment.',
                [
                  { text: 'Go to Appointments', onPress: () => (navigation as any).navigate('AppointmentsTab') },
                  { text: 'OK', style: 'cancel' },
                ],
              )}
              iconColor={colors.secondary}
              iconBgColor={colors.secondaryLight}
            />
          </ProfileMenuSection>

          <ProfileMenuSection title="App">
            <MenuRow
              icon="cog-outline"
              label="Settings"
              onPress={() => navigation.navigate('Settings')}
            />
            <MenuRow
              icon="file-document-outline"
              label="Privacy Policy"
              onPress={() => navigation.navigate('Policy', { type: 'privacy' })}
            />
            <MenuRow
              icon="text-box-check-outline"
              label="Terms of Service"
              onPress={() => navigation.navigate('Policy', { type: 'terms' })}
            />
          </ProfileMenuSection>

          {/* ── Logout ── */}
          <View style={styles.logoutSection}>
            <Button
              variant="ghost"
              title="Log Out"
              leftIcon={<MaterialCommunityIcons name="logout" size={18} color={colors.error} />}
              onPress={handleLogout}
              style={{ alignSelf: 'flex-start' }}
            />
          </View>

          <Text variant="caption" color={colors.textDisabled} align="center" style={styles.version}>
            BestoClinic v1.0.0
          </Text>
        </View>
      </ScrollView>
      <ProfileSwitcher visible={switcherVisible} onDismiss={() => setSwitcherVisible(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  headerInfo: {
    flex: 1,
    gap: 2,
  },
  clinicBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 8,
  },
  menuContainer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  logoutSection: {
    marginTop: 8,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  version: {
    marginBottom: 24,
  },
});
