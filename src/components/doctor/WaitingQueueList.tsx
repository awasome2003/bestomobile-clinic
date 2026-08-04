import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { WaitingPatient } from '../../types/models';

interface Props {
  patients: WaitingPatient[];
  maxVisible?: number;
}

function getSeverityColor(severity: WaitingPatient['severity'], colors: any) {
  if (severity === 'critical') return colors.error;
  if (severity === 'warning') return colors.warning;
  return colors.success;
}

function getWaitColor(minutes: number, colors: any) {
  if (minutes >= 45) return colors.error;
  if (minutes >= 25) return colors.warning;
  return colors.success;
}

export function WaitingQueueList({ patients, maxVisible = 5 }: Props) {
  const { colors, radius: r, shadows: sh } = useTheme();
  const visible = patients.slice(0, maxVisible);
  const remaining = patients.length - maxVisible;

  if (patients.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.cardBackground, borderRadius: r.md }]}>
        <MaterialCommunityIcons name="check-circle-outline" size={24} color={colors.success} />
        <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 8 }}>
          No patients waiting
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, sh.sm, { backgroundColor: colors.cardBackground, borderRadius: r.lg }]}>
      {visible.map((wp, index) => {
        const severityColor = getSeverityColor(wp.severity, colors);
        const waitColor = getWaitColor(wp.waitMinutes, colors);
        const isLast = index === visible.length - 1 && remaining <= 0;

        return (
          <View
            key={wp._id}
            style={[
              styles.row,
              !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderLight },
            ]}
          >
            {/* Severity bar */}
            <View style={[styles.severityBar, { backgroundColor: severityColor }]} />

            {/* Patient info */}
            <View style={styles.patientInfo}>
              <Text variant="body" color={colors.textPrimary} numberOfLines={1}>
                {wp.patient.name}
              </Text>
              <Text variant="caption" color={colors.textTertiary} numberOfLines={1}>
                {wp.doctor.name}{wp.tokenNumber ? ` · #${wp.tokenNumber}` : ''}
              </Text>
            </View>

            {/* Wait time */}
            <View style={styles.waitInfo}>
              <Text variant="labelSmall" color={waitColor} style={{ fontWeight: '700' }}>
                {wp.waitMinutes}m
              </Text>
              {wp.severity === 'critical' && (
                <MaterialCommunityIcons name="alert-circle" size={14} color={colors.error} style={{ marginTop: 2 }} />
              )}
            </View>
          </View>
        );
      })}

      {remaining > 0 && (
        <View style={[styles.seeAll, { borderTopColor: colors.borderLight }]}>
          <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
            +{remaining} more waiting
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingRight: 14,
  },
  severityBar: {
    width: 4,
    alignSelf: 'stretch',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
    marginRight: 12,
  },
  patientInfo: {
    flex: 1,
    gap: 2,
  },
  waitInfo: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  seeAll: {
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
