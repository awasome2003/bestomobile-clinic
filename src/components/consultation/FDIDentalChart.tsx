import React from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { ToothEntry } from '../../types/models';
import { Text } from '../ui/Text';
import { useTheme } from '../../theme/ThemeContext';

const FDI_UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const FDI_LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

const CONDITIONS = ['cavity', 'filling', 'pain', 'missing'] as const;
type Condition = typeof CONDITIONS[number];

const CONDITION_LABELS: Record<Condition, string> = {
  cavity: 'Cavity',
  filling: 'Filling',
  pain: 'Pain',
  missing: 'Missing',
};

interface Props {
  teeth: ToothEntry[];
  onToothPress: (toothNum: number) => void;
  disabled?: boolean;
}

export function FDIDentalChart({ teeth, onToothPress, disabled }: Props) {
  const { colors, radius: r } = useTheme();

  const getCondition = (num: number): Condition | null => {
    const entry = teeth.find((t) => t.tooth === num);
    return (entry?.conditions?.[0] as Condition) || null;
  };

  const conditionColors: Record<Condition, string> = {
    cavity: colors.info,
    filling: colors.success,
    pain: colors.error,
    missing: colors.textDisabled,
  };

  const renderTooth = (num: number) => {
    const condition = getCondition(num);
    const isMissing = condition === 'missing';
    return (
      <TouchableOpacity
        key={num}
        onPress={() => !disabled && onToothPress(num)}
        activeOpacity={0.6}
        style={[
          styles.tooth,
          {
            backgroundColor: condition ? `${conditionColors[condition]}15` : colors.backgroundSecondary,
            borderColor: condition ? conditionColors[condition] : colors.border,
            borderRadius: r.sm,
            opacity: isMissing ? 0.4 : 1,
          },
        ]}
      >
        <Text variant="caption" color={colors.textTertiary} style={styles.toothNumber}>
          {num}
        </Text>
        <View style={styles.toothBody}>
          {condition === 'cavity' && (
            <View style={[styles.conditionDot, { backgroundColor: colors.info }]} />
          )}
          {condition === 'filling' && (
            <MaterialCommunityIcons name="check" size={12} color={colors.success} />
          )}
          {condition === 'pain' && (
            <View style={[styles.painBadge, { backgroundColor: colors.error }]}>
              <Text variant="caption" color="#fff" style={{ fontSize: 8, fontWeight: '700' }}>!</Text>
            </View>
          )}
          {condition === 'missing' && (
            <MaterialCommunityIcons name="close" size={12} color={colors.textDisabled} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const markedTeeth = teeth.filter((t) => t.conditions?.length > 0);

  return (
    <View>
      {/* Upper Jaw */}
      <Text variant="caption" color={colors.textTertiary} style={styles.jawLabel}>Upper Jaw (Maxilla)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.jawRow}>
          {FDI_UPPER.map(renderTooth)}
        </View>
      </ScrollView>

      {/* Midline */}
      <View style={[styles.midline, { borderTopColor: colors.border }]}>
        <Text variant="caption" color={colors.textTertiary}>R</Text>
        <View style={[styles.midlineDot, { backgroundColor: colors.textDisabled }]} />
        <Text variant="caption" color={colors.textTertiary}>L</Text>
      </View>

      {/* Lower Jaw */}
      <Text variant="caption" color={colors.textTertiary} style={styles.jawLabel}>Lower Jaw (Mandible)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.jawRow}>
          {FDI_LOWER.map(renderTooth)}
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={styles.legend}>
        {CONDITIONS.map((c) => (
          <View key={c} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: conditionColors[c] }]} />
            <Text variant="caption" color={colors.textSecondary}>{CONDITION_LABELS[c]}</Text>
          </View>
        ))}
      </View>

      {/* Summary */}
      {markedTeeth.length > 0 && (
        <View style={styles.summary}>
          <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 6 }}>
            {markedTeeth.length} {markedTeeth.length === 1 ? 'tooth' : 'teeth'} marked
          </Text>
          <View style={styles.chipRow}>
            {markedTeeth.map((t) => {
              const cond = t.conditions[0] as Condition;
              return (
                <View
                  key={t.tooth}
                  style={[styles.summaryChip, { backgroundColor: `${conditionColors[cond]}15`, borderColor: conditionColors[cond], borderRadius: r.full }]}
                >
                  <Text variant="caption" color={conditionColors[cond]} style={{ fontWeight: '600' }}>
                    #{t.tooth} | {CONDITION_LABELS[cond]}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  jawLabel: { marginBottom: 6, fontSize: 11, fontWeight: '600' },
  jawRow: { flexDirection: 'row', gap: 4, paddingVertical: 4 },
  tooth: {
    width: 36,
    height: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toothNumber: { fontSize: 9, fontWeight: '600' },
  toothBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  conditionDot: { width: 8, height: 8, borderRadius: 4 },
  painBadge: { width: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  midline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
    marginVertical: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  midlineDot: { width: 6, height: 6, borderRadius: 3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  summary: { marginTop: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  summaryChip: { paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
});
