import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Card, Button } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { withOpacity } from '../../utils/color';
import type { EmergencySession } from '../../types/models';

interface Props {
  session: EmergencySession;
  onAccept: (sessionId: string) => void;
  onDecline?: (sessionId: string) => void;
}

export function EmergencyAlert({ session, onAccept, onDecline }: Props) {
  const { colors } = useTheme();

  return (
    <Card style={{ marginBottom: 10 }}>
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: withOpacity(colors.error, 0.1) }]}>
          <MaterialCommunityIcons name="alert-circle" size={14} color={colors.error} />
          <Text variant="caption" color={colors.error} style={styles.badgeText}>
            EMERGENCY
          </Text>
        </View>
        <View style={[styles.typePill, { backgroundColor: colors.backgroundSecondary }]}>
          <MaterialCommunityIcons
            name={session.type === 'video' ? 'video-outline' : 'chat-outline'}
            size={12}
            color={colors.textTertiary}
          />
          <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 4 }}>
            {session.type === 'video' ? 'Video' : 'Chat'}
          </Text>
        </View>
      </View>

      <View style={styles.patientRow}>
        <View style={[styles.avatarCircle, { backgroundColor: withOpacity(colors.error, 0.1) }]}>
          <MaterialCommunityIcons name="account" size={20} color={colors.error} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="label">{session.patient?.name || 'Unknown Patient'}</Text>
          {session.reason ? (
            <Text variant="caption" color={colors.textSecondary} numberOfLines={2} style={{ marginTop: 2 }}>
              {session.reason}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        {onDecline && (
          <Button
            title="Decline"
            variant="outline"
            size="sm"
            onPress={() => onDecline(session._id)}
            style={{ flex: 1, marginRight: 10 }}
          />
        )}
        <Button
          title="Accept"
          variant="danger"
          size="sm"
          onPress={() => onAccept(session._id)}
          style={{ flex: 1 }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontWeight: '700',
    letterSpacing: 0.5,
    marginLeft: 4,
    fontSize: 11,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
