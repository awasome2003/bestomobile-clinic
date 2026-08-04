import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, FlatList, StyleSheet, RefreshControl,
  Alert, Animated, TouchableOpacity,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, Button, Chip, StatusBadge,
  EmptyState, ErrorState, IconContainer, GradientHeader,
} from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { Consent } from '../../types/models';
import { formatDate } from '../../utils/date';
import { formatStatus, getConsentStatusColor } from '../../utils/status-colors';
import { stripDrPrefix } from '../../utils/doctorName';

const CONSENT_TYPE_ICONS: Record<string, { icon: string; colorKey: string; bgKey: string }> = {
  data_sharing: { icon: 'share-variant-outline', colorKey: 'info', bgKey: 'infoLight' },
  treatment: { icon: 'medical-bag', colorKey: 'primary', bgKey: 'primaryLight' },
  research: { icon: 'flask-outline', colorKey: 'warning', bgKey: 'warningLight' },
  marketing: { icon: 'bullhorn-outline', colorKey: 'secondary', bgKey: 'secondaryLight' },
};

const FILTERS = ['All', 'Active', 'Revoked', 'Expired'] as const;

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function ConsentListScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [consents, setConsents] = useState<Consent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('All');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchConsents = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.listConsents(activePatientId);
      setConsents(res.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load consents');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchConsents(); }, [fetchConsents]);

  const onRefresh = () => { setRefreshing(true); fetchConsents(true); };

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: consents.length, Active: 0, Revoked: 0, Expired: 0 };
    for (const consent of consents) {
      if (consent.status === 'active') c.Active++;
      else if (consent.status === 'revoked') c.Revoked++;
      else if (consent.status === 'expired') c.Expired++;
    }
    return c;
  }, [consents]);

  const filtered = useMemo(() => {
    if (filter === 'All') return consents;
    return consents.filter(c => c.status === filter.toLowerCase());
  }, [consents, filter]);

  const handleApprove = async (consentId: string) => {
    if (!activePatientId) return;
    setActionLoadingId(consentId);
    try {
      const res = await portalApi.approveConsent(activePatientId, consentId);
      setConsents((prev) => prev.map((c) => (c._id === consentId ? res.data : c)));
      Alert.alert('Success', 'Consent approved.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to approve consent');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRevoke = async (consentId: string) => {
    if (!activePatientId) return;
    Alert.alert('Revoke Consent', 'Are you sure you want to revoke this consent?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke',
        style: 'destructive',
        onPress: async () => {
          setActionLoadingId(consentId);
          try {
            const res = await portalApi.revokeConsent(activePatientId, consentId);
            setConsents((prev) => prev.map((c) => (c._id === consentId ? res.data : c)));
            Alert.alert('Success', 'Consent revoked.');
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Failed to revoke consent');
          } finally {
            setActionLoadingId(null);
          }
        },
      },
    ]);
  };

  const getStatusAccent = (status: string) => {
    if (status === 'active') return { color: colors.success, bg: colors.successLight };
    if (status === 'revoked') return { color: colors.error, bg: colors.errorLight };
    return { color: colors.textTertiary, bg: colors.backgroundSecondary };
  };

  const getTypeConfig = (consentType: string) => {
    const key = consentType.toLowerCase().replace(/\s+/g, '_');
    const cfg = CONSENT_TYPE_ICONS[key] || { icon: 'file-document-outline', colorKey: 'textTertiary', bgKey: 'backgroundSecondary' };
    return {
      icon: cfg.icon,
      color: (colors as any)[cfg.colorKey] || colors.textTertiary,
      bg: (colors as any)[cfg.bgKey] || colors.backgroundSecondary,
    };
  };

  const renderItem = ({ item }: { item: Consent }) => {
    const canApprove = item.status === 'revoked' || item.status === 'expired';
    const canRevoke = item.status === 'active';
    const isActioning = actionLoadingId === item._id;
    const accent = getStatusAccent(item.status);
    const typeConfig = getTypeConfig(item.consentType);

    let daysUntilExpiry: number | null = null;
    if (item.status === 'active' && item.expiresAt) {
      const diff = new Date(item.expiresAt).getTime() - Date.now();
      if (diff > 0) daysUntilExpiry = Math.ceil(diff / (24 * 60 * 60 * 1000));
    }

    const scopeIcon = item.scope === 'read_write' ? 'shield-edit-outline' : 'shield-check-outline';
    const scopeLabel = item.scope === 'read_write' ? 'Read & Write' : 'Read Only';

    return (
      <Card variant="elevated" style={{ ...styles.card, borderLeftWidth: 4, borderLeftColor: accent.color }}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <IconContainer icon={typeConfig.icon} color={typeConfig.color} bgColor={typeConfig.bg} size="md" />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="label">{formatStatus(item.consentType)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <MaterialCommunityIcons name={scopeIcon} size={12} color={colors.textTertiary} />
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>{scopeLabel}</Text>
              </View>
            </View>
          </View>
          <StatusBadge status={item.status} colorKey={getConsentStatusColor(item.status)} />
        </View>

        {item.grantedTo && (
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="doctor" size={14} color={colors.textTertiary} />
            <Text variant="bodySmall" color={colors.textSecondary} style={{ marginLeft: 6 }}>
              Dr. {stripDrPrefix(item.grantedTo.name)}
            </Text>
          </View>
        )}
        {item.purpose && (
          <View style={{ ...styles.detailRow, marginTop: 4 }}>
            <MaterialCommunityIcons name="information-outline" size={14} color={colors.textTertiary} />
            <Text variant="caption" color={colors.textTertiary} numberOfLines={2} style={{ marginLeft: 6, flex: 1 }}>
              {item.purpose}
            </Text>
          </View>
        )}

        <View style={[styles.dateRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
          <View style={{ flex: 1 }}>
            {item.grantedAt && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialCommunityIcons name="calendar-check" size={13} color={colors.textTertiary} />
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                  Granted: {formatDate(item.grantedAt)}
                </Text>
              </View>
            )}
            {item.expiresAt && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <MaterialCommunityIcons name="calendar-clock" size={13} color={colors.textTertiary} />
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
                  Expires: {formatDate(item.expiresAt)}
                </Text>
              </View>
            )}
          </View>
          {daysUntilExpiry !== null && (
            <View style={[styles.expiryBadge, {
              backgroundColor: daysUntilExpiry <= 7 ? colors.warningLight : colors.backgroundSecondary,
              borderRadius: r.full,
            }]}>
              <MaterialCommunityIcons name="clock-outline" size={12} color={daysUntilExpiry <= 7 ? colors.warning : colors.textTertiary} />
              <Text variant="caption" color={daysUntilExpiry <= 7 ? colors.warning : colors.textTertiary} style={{ marginLeft: 4 }}>
                {daysUntilExpiry}d left
              </Text>
            </View>
          )}
        </View>

        {(canApprove || canRevoke) && (
          <View style={styles.actions}>
            {canApprove && (
              <Button
                title="Approve"
                size="sm"
                onPress={() => handleApprove(item._id)}
                loading={isActioning}
                style={{ borderRadius: r.full, marginRight: 8 }}
              />
            )}
            {canRevoke && (
              <Button
                title="Revoke"
                size="sm"
                variant="danger"
                onPress={() => handleRevoke(item._id)}
                loading={isActioning}
                style={{ borderRadius: r.full }}
              />
            )}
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
            <Text variant="h2" color="#fff">Consents</Text>
          </View>
        </GradientHeader>
        <ErrorState error={error} onRetry={() => fetchConsents()} />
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
          <Text variant="h2" color="#fff">Consents</Text>
          <Text variant="bodySmall" color="rgba(255,255,255,0.7)">
            {counts.Active} active · {consents.length} total
          </Text>
        </View>
      </GradientHeader>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={filtered.length === 0 ? { flex: 1, paddingHorizontal: 20 } : { paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <AnimatedSection delay={100}>
            <View style={styles.filterRow}>
              {FILTERS.map(f => (
                <Chip
                  key={f}
                  label={`${f} (${counts[f] || 0})`}
                  selected={filter === f}
                  onPress={() => setFilter(f)}
                />
              ))}
            </View>
          </AnimatedSection>
        }
        ListEmptyComponent={
          <EmptyState
            title="No consents"
            description={filter !== 'All' ? `No ${filter.toLowerCase()} consents.` : 'When a doctor requests access to your data, consent requests will appear here.'}
          />
        }
      />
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
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 6,
    marginBottom: 8,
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
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  dateRow: {
    padding: 10,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  expiryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 14,
  },
});
