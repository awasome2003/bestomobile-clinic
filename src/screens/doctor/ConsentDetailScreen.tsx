import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorPatientsStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Spinner, ErrorState, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { consentApi, Consent } from '../../api/consent.api';
import { formatDate } from '../../utils/date';

type Props = NativeStackScreenProps<DoctorPatientsStackParamList, 'ConsentDetail'>;

const TYPE_LABELS: Record<string, string> = {
  data_sharing: 'Data Sharing',
  treatment: 'Treatment',
  research: 'Research',
  marketing: 'Marketing',
};

const TYPE_ICONS: Record<string, string> = {
  data_sharing: 'share-variant',
  treatment: 'medical-bag',
  research: 'flask-outline',
  marketing: 'bullhorn-outline',
};

export function ConsentDetailScreen({ route }: Props) {
  const { colors, spacing: s, radius: r, shadows: sh } = useTheme();
  const { consentId } = route.params;

  const [consent, setConsent] = useState<Consent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    consentApi.get(consentId)
      .then((res) => setConsent(res.data))
      .catch((err: any) => setError(err.message || 'Failed to load consent'))
      .finally(() => setLoading(false));
  }, [consentId]);

  if (loading) {
    return <SafeScreen><Spinner fullScreen /></SafeScreen>;
  }

  if (error || !consent) {
    return <SafeScreen><ErrorState error={error || 'Consent not found'} /></SafeScreen>;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return { color: colors.success, bg: colors.successLight };
      case 'revoked': return { color: colors.error, bg: colors.errorLight };
      case 'expired': return { color: colors.warning, bg: colors.warningLight };
      default: return { color: colors.textTertiary, bg: colors.backgroundSecondary };
    }
  };

  const statusColor = getStatusColor(consent.status);

  return (
    <SafeScreen>
      <Header title="Consent Detail" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: s.md, paddingBottom: 40 }}
      >
        {/* Status Header */}
        <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
          <View style={styles.headerRow}>
            <IconContainer
              icon={TYPE_ICONS[consent.consentType] || 'file-document-outline'}
              color={colors.primary}
              bgColor={colors.primaryLight}
              size="lg"
            />
            <View style={{ marginLeft: 16, flex: 1 }}>
              <Text variant="h3">
                {TYPE_LABELS[consent.consentType] || consent.consentType}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: statusColor.bg, marginTop: 6 }]}>
                <Text variant="label" color={statusColor.color} style={{ textTransform: 'capitalize' }}>
                  {consent.status}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Details */}
        <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
          <DetailRow
            icon="account"
            label="Patient"
            value={consent.patient?.name || '--'}
            colors={colors}
          />
          {consent.grantedTo ? (
            <DetailRow
              icon="account-arrow-right"
              label="Granted To"
              value={consent.grantedTo.name}
              colors={colors}
            />
          ) : null}
          <DetailRow
            icon="eye"
            label="Scope"
            value={consent.scope === 'read_write' ? 'Read & Write' : 'Read Only'}
            colors={colors}
          />
          {consent.purpose ? (
            <DetailRow
              icon="text-box-outline"
              label="Purpose"
              value={consent.purpose}
              colors={colors}
            />
          ) : null}
        </Card>

        {/* Dates */}
        <Card style={{ ...sh.md, borderRadius: r.lg }}>
          {consent.grantedAt ? (
            <DetailRow
              icon="calendar-check"
              label="Granted At"
              value={formatDate(consent.grantedAt)}
              colors={colors}
            />
          ) : null}
          {consent.expiresAt ? (
            <DetailRow
              icon="calendar-clock"
              label="Expires At"
              value={formatDate(consent.expiresAt)}
              colors={colors}
            />
          ) : null}
          {consent.revokedAt ? (
            <DetailRow
              icon="calendar-remove"
              label="Revoked At"
              value={formatDate(consent.revokedAt)}
              colors={colors}
            />
          ) : null}
          {consent.createdBy ? (
            <DetailRow
              icon="account-edit"
              label="Created By"
              value={consent.createdBy.name}
              colors={colors}
            />
          ) : null}
        </Card>
      </ScrollView>
    </SafeScreen>
  );
}

function DetailRow({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={styles.detailRow}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text variant="caption" color={colors.textTertiary}>{label}</Text>
        <Text variant="body" color={colors.textPrimary}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
});
