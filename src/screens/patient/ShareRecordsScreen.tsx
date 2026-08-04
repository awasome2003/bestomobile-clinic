import React, { useCallback, useEffect, useState } from 'react';
import {
  View, FlatList, StyleSheet, RefreshControl,
  Alert, Animated, TouchableOpacity,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, Button, Chip, TextInput, EmptyState,
  ErrorState, IconContainer, ProgressBar, BottomSheet, GradientHeader,
} from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import { useAuthStore } from '../../store/auth.store';
import type { ShareToken, ShareRecordType, CreateShareTokenPayload } from '../../types/models';
import { formatDateTime } from '../../utils/date';

const RECORD_TYPES: Array<{ label: string; value: ShareRecordType }> = [
  { label: 'All', value: 'all' },
  { label: 'Treatment', value: 'treatment' },
  { label: 'Prescription', value: 'prescription' },
  { label: 'Invoice', value: 'invoice' },
];

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function ShareRecordsScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [tokens, setTokens] = useState<ShareToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [recordType, setRecordType] = useState<ShareRecordType>('all');
  const [expiryHours, setExpiryHours] = useState('24');
  const [maxAccesses, setMaxAccesses] = useState('10');

  const fetchTokens = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.listShareTokens(activePatientId);
      setTokens(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load share tokens');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchTokens(); }, [fetchTokens]);

  const onRefresh = () => { setRefreshing(true); fetchTokens(true); };

  const resetForm = () => { setRecordType('all'); setExpiryHours('24'); setMaxAccesses('10'); };

  const handleCreate = async () => {
    if (!activePatientId) return;
    const hours = parseInt(expiryHours, 10);
    const accesses = parseInt(maxAccesses, 10);
    if (isNaN(hours) || hours < 1) { Alert.alert('Error', 'Expiry hours must be at least 1'); return; }
    if (isNaN(accesses) || accesses < 1) { Alert.alert('Error', 'Max accesses must be at least 1'); return; }
    setCreating(true);
    try {
      const payload: CreateShareTokenPayload = { recordType, expiresInHours: hours, maxAccesses: accesses };
      await portalApi.createShareToken(activePatientId, payload);
      setSheetOpen(false);
      resetForm();
      fetchTokens(true);
      Alert.alert('Success', 'Share link created.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create share link');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (tokenId: string) => {
    if (!activePatientId) return;
    Alert.alert('Revoke Token', 'This will invalidate the share link. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke', style: 'destructive',
        onPress: async () => {
          setRevokingId(tokenId);
          try {
            await portalApi.revokeShareToken(activePatientId, tokenId);
            fetchTokens(true);
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to revoke token');
          } finally {
            setRevokingId(null);
          }
        },
      },
    ]);
  };

  const handleCopy = (token: string) => {
    try {
      const slug = useAuthStore.getState().tenantSlug || '';
      const url = `https://bestoclinic.com/shared/${token}?tenant=${encodeURIComponent(slug)}`;
      Clipboard.setString(url);
      Alert.alert('Copied', 'Share link copied to clipboard.');
    } catch {
      Alert.alert('Token', token);
    }
  };

  const getTokenStatus = (item: ShareToken) => {
    if (item.isRevoked) return { label: 'Revoked', color: colors.error, bg: colors.errorLight, icon: 'close-circle-outline' as const, border: colors.error };
    if (new Date(item.expiresAt) < new Date()) return { label: 'Expired', color: colors.textTertiary, bg: colors.backgroundSecondary, icon: 'clock-alert-outline' as const, border: colors.textDisabled };
    return { label: 'Active', color: colors.success, bg: colors.successLight, icon: 'check-circle-outline' as const, border: colors.success };
  };

  const renderItem = ({ item }: { item: ShareToken }) => {
    const status = getTokenStatus(item);
    const isActive = status.label === 'Active';
    const accessRatio = item.maxAccesses > 0 ? item.accessCount / item.maxAccesses : 0;

    return (
      <Card variant="elevated" style={{ ...styles.card, borderLeftWidth: 4, borderLeftColor: status.border }}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <IconContainer icon={status.icon} color={status.color} bgColor={status.bg} size="md" />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">{item.recordType.replace(/_/g, ' ').toUpperCase()}</Text>
              <Text variant="caption" color={colors.textTertiary}>
                Expires: {formatDateTime(item.expiresAt)}
              </Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.bg, borderRadius: r.full }]}>
            <Text variant="caption" color={status.color}>{status.label}</Text>
          </View>
        </View>

        <View style={styles.accessSection}>
          <View style={styles.accessLabelRow}>
            <MaterialCommunityIcons name="eye-outline" size={14} color={colors.textTertiary} />
            <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: 6 }}>
              {item.accessCount} of {item.maxAccesses} accesses used
            </Text>
          </View>
          <ProgressBar
            value={item.accessCount}
            max={item.maxAccesses}
            color={accessRatio >= 0.8 ? colors.warning : colors.primary}
            height={6}
            style={{ marginTop: 6 }}
          />
        </View>

        {isActive && (
          <View style={styles.actions}>
            <Button
              title="Copy Link"
              size="sm"
              variant="outline"
              onPress={() => handleCopy(item.token)}
              style={{ flex: 1, marginRight: 8, borderRadius: r.full }}
              leftIcon={<MaterialCommunityIcons name="content-copy" size={16} color={colors.primary} />}
            />
            <Button
              title="Revoke"
              size="sm"
              variant="danger"
              onPress={() => handleRevoke(item._id)}
              loading={revokingId === item._id}
              style={{ borderRadius: r.full }}
            />
          </View>
        )}
      </Card>
    );
  };

  if (loading) {
    return <SafeScreen noPadding><ListSkeleton count={4} /></SafeScreen>;
  }

  if (error) {
    return (
      <SafeScreen noPadding>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Share Records</Text>
          </View>
        </GradientHeader>
        <ErrorState error={error} onRetry={() => fetchTokens()} />
      </SafeScreen>
    );
  }

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Share Records</Text>
          <Text variant="bodySmall" color="rgba(255,255,255,0.7)">
            Securely share your records
          </Text>
        </View>
      </GradientHeader>
      <FlatList
        data={tokens}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={tokens.length === 0 ? { flex: 1, paddingHorizontal: 20 } : { paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            {/* Create Hero Card */}
            <AnimatedSection delay={100}>
              <Card variant="elevated" style={styles.heroCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <IconContainer icon="share-variant-outline" color={colors.primary} bgColor={colors.primaryLight} size="lg" />
                  <View style={{ marginLeft: 14, flex: 1 }}>
                    <Text variant="label">Share Your Records</Text>
                    <Text variant="caption" color={colors.textTertiary}>
                      Create a secure, time-limited share link
                    </Text>
                  </View>
                </View>
                <Button
                  title="Create Share Link"
                  onPress={() => setSheetOpen(true)}
                  fullWidth
                  style={{ borderRadius: r.full, marginTop: 16 }}
                  leftIcon={<MaterialCommunityIcons name="plus" size={18} color="#fff" />}
                />
              </Card>
            </AnimatedSection>

            {tokens.length > 0 && (
              <AnimatedSection delay={200}>
                <View style={styles.sectionTitle}>
                  <Text variant="h3" color={colors.textSecondary}>Share Links</Text>
                  <Text variant="caption" color={colors.textTertiary}>{tokens.length} total</Text>
                </View>
              </AnimatedSection>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="No share links"
            description="Create a share link to securely share your records with other doctors or clinics."
          />
        }
      />

      {/* ── Create BottomSheet ── */}
      <BottomSheet isOpen={sheetOpen} onClose={() => setSheetOpen(false)} title="Create Share Link">
        <View style={{ marginBottom: 16 }}>
          <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 8 }}>Record Type</Text>
          <View style={styles.chipRow}>
            {RECORD_TYPES.map((rt) => (
              <Chip key={rt.value} label={rt.label} selected={recordType === rt.value} onPress={() => setRecordType(rt.value)} />
            ))}
          </View>
        </View>

        <TextInput label="Expiry (hours)" placeholder="24" value={expiryHours} onChangeText={setExpiryHours} keyboardType="number-pad" />
        <TextInput label="Max Accesses" placeholder="10" value={maxAccesses} onChangeText={setMaxAccesses} keyboardType="number-pad" />

        <View style={[styles.infoCallout, { backgroundColor: colors.infoLight, borderRadius: r.md }]}>
          <MaterialCommunityIcons name="information-outline" size={16} color={colors.info} />
          <Text variant="caption" color={colors.info} style={{ marginLeft: 8, flex: 1 }}>
            The link will expire after the set hours or when maximum accesses are reached, whichever comes first.
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Button
            title="Cancel"
            variant="ghost"
            onPress={() => { setSheetOpen(false); resetForm(); }}
            style={{ flex: 1, borderRadius: r.full }}
          />
          <Button
            title="Create"
            onPress={handleCreate}
            loading={creating}
            style={{ flex: 1, borderRadius: r.full }}
          />
        </View>
      </BottomSheet>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginBottom: 8,
  },
  heroCard: {
    marginHorizontal: 0,
    marginBottom: 20,
    borderRadius: 20,
  },
  sectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  card: {
    marginBottom: 14,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  accessSection: {
    marginTop: 14,
  },
  accessLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 14,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoCallout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    marginTop: 12,
  },
});
