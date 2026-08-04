import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { Colors } from '../../types/theme';

// ── Score color by range ──
function scoreColor(score: number, colors: Colors): string {
  if (score >= 90) return colors.success;
  if (score >= 75) return colors.info;
  if (score >= 60) return colors.warning;
  return colors.error;
}

function scoreLabel(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Fair';
  if (score >= 40) return 'Needs Attention';
  return 'Urgent Care';
}

interface HealthScore {
  overall: number;
  teeth?: number;
  gums?: number;
  alignment?: number;
  hygiene?: number;
  label?: string;
}

interface Props {
  healthScore?: HealthScore | null;
  isHero?: boolean;
}

const SUB_SCORES: { key: keyof HealthScore; label: string; iconName: string }[] = [
  { key: 'teeth', label: 'Teeth', iconName: 'tooth-outline' },
  { key: 'gums', label: 'Gums', iconName: 'water-outline' },
  { key: 'alignment', label: 'Alignment', iconName: 'arrow-left-right' },
  { key: 'hygiene', label: 'Hygiene', iconName: 'auto-fix' },
];

const SIZE = 80;
const STROKE = 7;
const SIZE_HERO = 120;
const STROKE_HERO = 9;

export default function HealthScoreCard({ healthScore, isHero = false }: Props) {
  const { colors } = useTheme();
  if (!healthScore || healthScore.overall == null) return null;

  const overall = Math.round(healthScore.overall);
  const color = scoreColor(overall, colors);
  const label = healthScore.label || scoreLabel(overall);

  const sz = isHero ? SIZE_HERO : SIZE;
  const st = isHero ? STROKE_HERO : STROKE;
  const r = (sz - st) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - overall / 100);

  return (
    <View style={styles.container}>
      {/* Top row: gauge + label */}
      <View style={[styles.topRow, isHero && { gap: 18, marginBottom: 16 }]}>
        <Svg width={sz} height={sz} viewBox={`0 0 ${sz} ${sz}`}>
          <Circle
            cx={sz / 2} cy={sz / 2} r={r}
            fill="none" stroke={colors.borderLight} strokeWidth={st}
          />
          <Circle
            cx={sz / 2} cy={sz / 2} r={r}
            fill="none" stroke={color} strokeWidth={st}
            strokeLinecap="round"
            strokeDasharray={`${circ}`}
            strokeDashoffset={dashOffset}
            rotation={-90}
            origin={`${sz / 2}, ${sz / 2}`}
          />
          <SvgText
            x={sz / 2} y={sz / 2 - (isHero ? 4 : 2)}
            textAnchor="middle" fontSize={isHero ? 24 : 20} fontWeight="700" fill={color}
          >
            {overall}
          </SvgText>
          <SvgText
            x={sz / 2} y={sz / 2 + (isHero ? 16 : 12)}
            textAnchor="middle" fontSize={isHero ? 10 : 8} fill={colors.textTertiary}
          >
            / 100
          </SvgText>
        </Svg>

        <View style={styles.labelCol}>
          <Text variant="label" style={{ color, fontSize: isHero ? 18 : 14 }}>{label}</Text>
          <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 2, fontSize: isHero ? 13 : 11 }}>
            Oral Health Score
          </Text>
        </View>
      </View>

      {/* Sub-score bars */}
      <View style={[styles.bars, isHero && { gap: 10 }]}>
        {SUB_SCORES.map(({ key, label: subLabel, iconName }) => {
          const value = Math.round(Number(healthScore[key]) || 0);
          const barColor = scoreColor(value, colors);
          return (
            <View key={key} style={styles.barRow}>
              <View style={styles.barHeader}>
                <View style={styles.barLabelRow}>
                  <MaterialCommunityIcons name={iconName} size={isHero ? 16 : 14} color={barColor} />
                  <Text style={[styles.barLabel, { color: colors.textSecondary }, isHero && { fontSize: 13 }]}>
                    {subLabel}
                  </Text>
                </View>
                <Text style={[styles.barValue, { color: barColor }, isHero && { fontSize: 13 }]}>{value}</Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: colors.backgroundSecondary }, isHero && { height: 6, borderRadius: 3 }]}>
                <View style={[styles.barFill, { width: `${value}%`, backgroundColor: barColor }, isHero && { height: 6, borderRadius: 3 }]} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  labelCol: {
    flex: 1,
  },
  bars: {
    gap: 8,
  },
  barRow: {},
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  barLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  barLabel: {
    fontSize: 11,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '600',
  },
  barTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: 5,
    borderRadius: 3,
  },
});
