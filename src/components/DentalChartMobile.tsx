import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// ── Tooth color mapping by observation type ──────────────
const TYPE_COLORS: Record<string, string> = {
  cavity: '#ef4444',
  inflammation: '#f97316',
  gum_recession: '#f97316',
  plaque: '#eab308',
  discoloration: '#a855f7',
  misalignment: '#3b82f6',
  other: '#6b7280',
};
const DEFAULT_COLOR = '#e5e7eb';

const CONFIDENCE_OPACITY: Record<string, number> = { high: 1, medium: 0.7, low: 0.5 };

// FDI tooth arrays (ISO 3950) — patient's right on viewer's left
const UPPER_TEETH = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_TEETH = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

const LEGEND_ITEMS = [
  { type: 'cavity', label: 'Cavity' },
  { type: 'inflammation', label: 'Inflammation' },
  { type: 'plaque', label: 'Plaque' },
  { type: 'discoloration', label: 'Discoloration' },
  { type: 'misalignment', label: 'Misalignment' },
  { type: 'other', label: 'Other' },
];

interface Observation {
  type: string;
  toothNumbers?: number[];
  confidence?: string;
}

interface Props {
  observations?: Observation[];
}

function buildToothMap(observations?: Observation[]) {
  const map: Record<number, { color: string; opacity: number }> = {};
  if (!observations) return map;

  for (const obs of observations) {
    const color = TYPE_COLORS[obs.type] || TYPE_COLORS.other;
    const opacity = CONFIDENCE_OPACITY[obs.confidence || 'medium'] || 0.7;
    for (const num of obs.toothNumbers || []) {
      if (!map[num]) {
        map[num] = { color, opacity };
      }
    }
  }
  return map;
}

export default function DentalChartMobile({ observations }: Props) {
  const toothMap = useMemo(() => {
    const map = buildToothMap(observations);
    // Backward compat: if all keys are <= 32, likely legacy US numbering — convert
    const keys = Object.keys(map).map(Number);
    if (keys.length > 0 && keys.every(k => k >= 1 && k <= 32)) {
      const US_TO_FDI: Record<number, number> = {
        1:18,2:17,3:16,4:15,5:14,6:13,7:12,8:11,
        9:21,10:22,11:23,12:24,13:25,14:26,15:27,16:28,
        17:38,18:37,19:36,20:35,21:34,22:33,23:32,24:31,
        25:41,26:42,27:43,28:44,29:45,30:46,31:47,32:48,
      };
      const converted: Record<number, { color: string; opacity: number }> = {};
      for (const [k, v] of Object.entries(map)) {
        const fdi = US_TO_FDI[Number(k)];
        if (fdi) converted[fdi] = v;
      }
      return converted;
    }
    return map;
  }, [observations]);

  const renderTooth = (num: number) => {
    const info = toothMap[num];
    return (
      <View
        key={num}
        style={[
          styles.tooth,
          {
            backgroundColor: info ? info.color : DEFAULT_COLOR,
            opacity: info ? info.opacity : 1,
          },
        ]}
      >
        <Text style={[styles.toothNum, info && styles.toothNumActive]}>
          {num}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dental Chart (FDI)</Text>

      {/* Quadrant labels */}
      <View style={styles.quadrantRow}>
        <Text style={styles.quadrantLabel}>Q1 (UR)</Text>
        <Text style={styles.quadrantLabel}>Q2 (UL)</Text>
      </View>

      {/* Upper arch */}
      <View style={styles.archRow}>
        <Text style={styles.archLabel}>U</Text>
        <View style={styles.teethRow}>
          {UPPER_TEETH.map(renderTooth)}
        </View>
      </View>

      {/* Separator */}
      <View style={styles.separator} />

      {/* Lower arch */}
      <View style={styles.archRow}>
        <Text style={styles.archLabel}>L</Text>
        <View style={styles.teethRow}>
          {LOWER_TEETH.map(renderTooth)}
        </View>
      </View>

      {/* Lower quadrant labels */}
      <View style={styles.quadrantRow}>
        <Text style={styles.quadrantLabel}>Q4 (LR)</Text>
        <Text style={styles.quadrantLabel}>Q3 (LL)</Text>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {LEGEND_ITEMS.map((item) => (
          <View key={item.type} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: TYPE_COLORS[item.type] }]} />
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 8,
  },
  archRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  archLabel: {
    fontSize: 9,
    color: '#9ca3af',
    width: 12,
    textAlign: 'center',
  },
  teethRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
  },
  tooth: {
    flex: 1,
    aspectRatio: 0.85,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: '#d1d5db',
  },
  quadrantRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingLeft: 16,
    marginBottom: 2,
    marginTop: 2,
  },
  quadrantLabel: {
    fontSize: 8,
    color: '#9ca3af',
    flex: 1,
    textAlign: 'center',
  },
  toothNum: {
    fontSize: 6,
    color: '#6b7280',
  },
  toothNumActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: '#d1d5db',
    marginVertical: 6,
    marginLeft: 16,
    opacity: 0.5,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 9,
    color: '#6b7280',
  },
});
