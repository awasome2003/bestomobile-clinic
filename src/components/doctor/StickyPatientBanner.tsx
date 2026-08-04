import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Avatar } from '../ui';
import { useTheme } from '../../theme/ThemeContext';

interface Patient {
  name: string;
  age?: number;
  gender?: string;
  allergies?: string[];
  avatar?: string;
}

interface Props {
  patient: Patient;
  onViewRecord?: () => void;
}

export function StickyPatientBanner({ patient, onViewRecord }: Props) {
  const { colors, radius: r, shadows } = useTheme();

  const ageGender = [
    patient.age ? `${patient.age}y` : null,
    patient.gender ? patient.gender.charAt(0).toUpperCase() : null,
  ]
    .filter(Boolean)
    .join(' / ');

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.surface,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
          ...shadows.sm,
        },
      ]}
    >
      <Avatar name={patient.name} source={patient.avatar} size="sm" />

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>
            {patient.name}
          </Text>
          {ageGender ? (
            <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8 }}>
              {ageGender}
            </Text>
          ) : null}
        </View>

        {/* Allergy chips */}
        {patient.allergies && patient.allergies.length > 0 && (
          <View style={styles.allergyRow}>
            <MaterialCommunityIcons name="alert-circle" size={12} color={colors.error} />
            {patient.allergies.slice(0, 3).map((a, i) => (
              <View
                key={`${a}-${i}`}
                style={[styles.allergyChip, { backgroundColor: colors.errorLight, borderRadius: r.sm }]}
              >
                <Text variant="caption" color={colors.error} style={{ fontSize: 10, fontWeight: '600' }}>
                  {a}
                </Text>
              </View>
            ))}
            {patient.allergies.length > 3 && (
              <Text variant="caption" color={colors.error} style={{ fontSize: 10 }}>
                +{patient.allergies.length - 3}
              </Text>
            )}
          </View>
        )}
      </View>

      {onViewRecord && (
        <TouchableOpacity onPress={onViewRecord} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
            Record
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  allergyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  allergyChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
});
