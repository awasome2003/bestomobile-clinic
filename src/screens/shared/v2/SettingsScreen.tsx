import React, { useState } from 'react';
import { View, Switch, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, Chip, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { useUIStore } from '../../../store/ui.store';
import { useAuth } from '../../../hooks/useAuth';
import { notificationApi } from '../../../api/notification.api';
import type { PolicyType } from '../../../types/navigation';

type ThemeMode = 'light' | 'dark' | 'system';

const THEME_OPTIONS: { label: string; value: ThemeMode; icon: string }[] = [
  { label: 'Light', value: 'light', icon: 'white-balance-sunny' },
  { label: 'Dark', value: 'dark', icon: 'moon-waning-crescent' },
  { label: 'System', value: 'system', icon: 'cellphone-cog' },
];

const LEGAL_ITEMS: { icon: string; title: string; type: PolicyType }[] = [
  { icon: 'shield-account-outline', title: 'Privacy Policy', type: 'privacy' },
  { icon: 'file-document-outline', title: 'Terms & Conditions', type: 'terms' },
  { icon: 'lock-check-outline', title: 'Data Security & Usage', type: 'data-security' },
  { icon: 'database-lock-outline', title: 'Data Handling & Confidentiality', type: 'data-handling' },
  { icon: 'frequently-asked-questions', title: 'FAQs', type: 'faq' },
];

export function SettingsScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { logout } = useAuth();
  const themeMode = useUIStore((s) => s.themeMode);
  const setThemeMode = useUIStore((s) => s.setThemeMode);

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const handleToggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    try {
      await notificationApi.updatePreferences({ preferredChannel: value ? 'push' : 'none' });
    } catch {
      setNotificationsEnabled(!value);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Settings" showBack />
      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, paddingTop: 16 }}>
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="palette-outline" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Appearance</Text>
          </View>
          <Text variant="bodySmall" color={colors.textTertiary} style={{ marginBottom: 16 }}>Choose your preferred theme mode</Text>
          <View style={styles.chipRow}>
            {THEME_OPTIONS.map((opt) => <Chip key={opt.value} label={opt.label} selected={themeMode === opt.value} onPress={() => setThemeMode(opt.value)} />)}
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="bell-outline" color={colors.info} bgColor={colors.infoLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Notifications</Text>
          </View>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text variant="label">Push Notifications</Text>
              <Text variant="caption" color={colors.textTertiary}>Receive appointment reminders and updates</Text>
            </View>
            <Switch value={notificationsEnabled} onValueChange={handleToggleNotifications} trackColor={{ false: colors.border, true: colors.primaryLight }} thumbColor={notificationsEnabled ? colors.primary : colors.textDisabled} />
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="shield-lock-outline" color={colors.success} bgColor={colors.successLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Security</Text>
          </View>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text variant="label">Biometric Lock</Text>
              <Text variant="caption" color={colors.textTertiary}>Use Face ID or fingerprint to unlock</Text>
            </View>
            <Switch value={biometricEnabled} onValueChange={setBiometricEnabled} trackColor={{ false: colors.border, true: colors.primaryLight }} thumbColor={biometricEnabled ? colors.primary : colors.textDisabled} />
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="information-outline" color={colors.textTertiary} bgColor={colors.backgroundTertiary} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>About</Text>
          </View>
          <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
            <Text variant="bodySmall" color={colors.textSecondary}>App Version</Text>
            <Text variant="label">1.0.0</Text>
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="scale-balance" color={colors.warning} bgColor={colors.warningLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Legal</Text>
          </View>
          {LEGAL_ITEMS.map((item, i) => (
            <TouchableOpacity key={item.type} activeOpacity={0.7} onPress={() => navigation.navigate('Policy', { type: item.type })} style={[styles.legalRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }, i < LEGAL_ITEMS.length - 1 && { marginBottom: 8 }]}>
              <MaterialCommunityIcons name={item.icon} size={18} color={colors.textSecondary} />
              <Text variant="bodySmall" style={{ flex: 1, marginLeft: 10 }}>{item.title}</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </Card>

        <TouchableOpacity onPress={handleLogout} activeOpacity={0.7} style={[styles.logoutBtn, { backgroundColor: colors.errorLight, borderRadius: r.full }]}>
          <MaterialCommunityIcons name="logout" size={18} color={colors.error} />
          <Text variant="label" color={colors.error} style={{ marginLeft: 8 }}>Logout</Text>
        </TouchableOpacity>
      </Animated.ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  sectionCard: { marginBottom: 16, padding: 20, borderRadius: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  chipRow: { flexDirection: 'row' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  settingInfo: { flex: 1, marginRight: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  legalRow: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, marginTop: 8 },
});
