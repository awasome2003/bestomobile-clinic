import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Card, SectionTitle } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';
import { formatDate, formatTime } from '../../../utils/date';
import { formatStatus } from '../../../utils/status-colors';
import { withOpacity } from '../../../utils/color';
import type { Appointment, PatientRef } from '../../../types/models';

type FollowUp = Appointment & { patient: PatientRef };

interface Props {
  followUps: FollowUp[];
  onPress: (appointmentId: string) => void;
  onSeeAll: () => void;
}

export function FollowUpStrip({ followUps, onPress, onSeeAll }: Props) {
  const { colors } = useTheme();

  if (followUps.length === 0) return null;

  const renderItem = ({ item }: { item: FollowUp }) => (
    <Card
      variant="outlined"
      style={styles.card}
      onPress={() => onPress(item._id)}
    >
      <Text variant="label" color={colors.textPrimary} numberOfLines={1}>
        {item.patient?.name || 'Patient'}
      </Text>
      <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 4 }}>
        {formatDate(item.scheduledAt)} at {formatTime(item.scheduledAt)}
      </Text>
      <View
        style={[
          styles.typeBadge,
          { backgroundColor: withOpacity(colors.primary, 0.08) },
        ]}
      >
        <Text variant="caption" color={colors.primary}>
          {formatStatus(item.type)}
        </Text>
      </View>
    </Card>
  );

  return (
    <View>
      <View style={styles.header}>
        <SectionTitle title="Follow-ups Due" actionLabel="See All" onAction={onSeeAll} />
      </View>
      <FlatList
        data={followUps.slice(0, 5)}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  list: {
    paddingHorizontal: 16,
    gap: 16,
  },
  card: {
    width: 200,
    padding: 16,
    borderRadius: 16,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 10,
  },
});
