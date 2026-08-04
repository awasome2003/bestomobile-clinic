import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { format } from 'date-fns';
import { Text, Card, Avatar, EmptyState } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { Appointment } from '../../types/models';
import { formatINR } from '../../utils/currency';

interface Props {
  appointments: Appointment[];
}

export function HuddleView({ appointments }: Props) {
  const { colors, radius: r } = useTheme();

  const sorted = [...appointments].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );

  if (sorted.length === 0) {
    return (
      <EmptyState
        title="No Patients Today"
        description="Your schedule is clear for today"
        icon={<MaterialCommunityIcons name="calendar-check" size={48} color={colors.success} />}
      />
    );
  }

  return (
    <View>
      {sorted.map((item, index) => {
        const patient = typeof item.patient === 'object' ? item.patient : null;
        const patientName = patient?.name || 'Patient';
        const allergies: string[] = (patient as any)?.allergies || [];
        const medicalAlerts: string[] = (patient as any)?.medicalAlerts || [];
        const balance = (patient as any)?.outstandingBalance;
        const time = new Date(item.scheduledAt);

        return (
          <Card key={item._id} style={{ ...styles.card, borderRadius: r.lg }}>
            {/* Sequence + Time */}
            <View style={styles.headerRow}>
              <View style={[styles.seqBadge, { backgroundColor: colors.primaryLight, borderRadius: r.full }]}>
                <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                  #{index + 1}
                </Text>
              </View>
              <Text variant="label" color={colors.primary} style={{ marginLeft: 8 }}>
                {format(time, 'h:mm a')}
              </Text>
              <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8 }}>
                {(item.type || 'general').replace(/_/g, ' ')}
              </Text>
            </View>

            {/* Patient info */}
            <View style={styles.patientRow}>
              <Avatar name={patientName} source={(patient as any)?.avatar} size="md" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="h4">{patientName}</Text>
                {item.reason && (
                  <Text variant="bodySmall" color={colors.textSecondary} numberOfLines={1}>
                    {item.reason}
                  </Text>
                )}
              </View>
            </View>

            {/* Alerts row */}
            {(allergies.length > 0 || medicalAlerts.length > 0) && (
              <View style={[styles.alertsRow, { backgroundColor: colors.errorLight, borderRadius: r.md }]}>
                <MaterialCommunityIcons name="alert-circle" size={14} color={colors.error} />
                <Text variant="caption" color={colors.error} style={{ marginLeft: 6, flex: 1 }}>
                  {allergies.length > 0 && `Allergies: ${allergies.join(', ')}`}
                  {allergies.length > 0 && medicalAlerts.length > 0 && ' | '}
                  {medicalAlerts.length > 0 && medicalAlerts.join(', ')}
                </Text>
              </View>
            )}

            {/* Balance */}
            {balance !== undefined && balance > 0 && (
              <View style={[styles.balanceRow, { backgroundColor: colors.warningLight, borderRadius: r.md }]}>
                <MaterialCommunityIcons name="cash" size={14} color={colors.warning} />
                <Text variant="caption" color={colors.warning} style={{ marginLeft: 6, fontWeight: '600' }}>
                  Outstanding: {formatINR(balance)}
                </Text>
              </View>
            )}
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  seqBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    marginTop: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    marginTop: 6,
  },
});
