import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, StyleSheet, Image, ScrollView, Animated,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import {
  Text, Card, StatusBadge, Spinner, ErrorState,
  IconContainer, Button, SectionCard,
} from '../../components/ui';
import { DetailSkeleton } from '../../components/skeleton/DetailSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { dentalScanApi } from '../../api/dentalScan.api';
import HealthScoreCard from '../../components/dental/HealthScoreCard';
import DentalChartMobile from '../../components/DentalChartMobile';
import type { DentalScan, DentalScanResult, Observation, DoctorRecommendation } from '../../types/models';
import type { ModalParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { getImageUrl } from '../../utils/imageUrl';

type RouteType = RouteProp<ModalParamList, 'DentalScanResult'>;
type Nav = NativeStackNavigationProp<ModalParamList, 'DentalScanResult'>;

const STATUS_LABELS: Record<string, { label: string; colorKey: string }> = {
  capturing:  { label: 'Capturing',    colorKey: 'default' },
  processing: { label: 'Analyzing...', colorKey: 'info' },
  completed:  { label: 'Completed',    colorKey: 'success' },
  failed:     { label: 'Failed',       colorKey: 'error' },
};

const OBS_TYPE_LABELS: Record<string, string> = {
  plaque: 'Plaque', inflammation: 'Inflammation', discoloration: 'Discoloration',
  misalignment: 'Misalignment', cavity: 'Cavity', gum_recession: 'Gum Recession', other: 'Other',
};

/** Detect tongue/soft-tissue findings — area-based, not type-based */
const isTongueFinding = (obs: Observation): boolean => {
  const areaLower = (obs.area || '').toLowerCase();
  return areaLower.includes('tongue') || areaLower.includes('soft tissue');
};

const CONFIDENCE_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  low:    { icon: 'alert-circle-outline', color: 'warning', label: 'Low' },
  medium: { icon: 'alert-outline',        color: 'info',    label: 'Medium' },
  high:   { icon: 'alert-circle',         color: 'error',   label: 'High' },
};

/* ── AnimatedSection ── */

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

/* ── Main Screen ── */

export function DentalScanResultScreen() {
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const scanId = route.params?.scanId;
  const { colors, spacing: s, radius: r } = useTheme();

  // All hooks must be called unconditionally (Rules of Hooks)
  const [scan, setScan] = useState<DentalScan | null>(null);
  const [result, setResult] = useState<DentalScanResult | null>(null);
  const [recommendations, setRecommendations] = useState<DoctorRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchScan = useCallback(async (silent = false) => {
    if (!scanId) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const scanRes = await dentalScanApi.getById(scanId);
      setScan(scanRes.data);

      if (scanRes.data.status === 'completed') {
        try {
          const resultRes = await dentalScanApi.getResult(scanId);
          setResult(resultRes.data);
        } catch { /* result may not exist yet */ }
        try {
          const recRes = await dentalScanApi.getRecommendations(scanId);
          setRecommendations(recRes.data || []);
        } catch { /* recommendations optional */ }
      }

      if (['completed', 'failed'].includes(scanRes.data.status)) {
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load scan');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scanId]);

  useEffect(() => { fetchScan(); }, [fetchScan]);

  // Poll while processing
  useEffect(() => {
    if (scan && ['capturing', 'processing'].includes(scan.status)) {
      pollRef.current = setInterval(() => fetchScan(true), 8000);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [scan?.status, fetchScan]);

  const onRefresh = () => { setRefreshing(true); fetchScan(true); };

  if (!scanId) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h1">Scan Results</Text>
        </View>
        <ErrorState error="Missing scan ID. Please navigate here from the Dental Scan list." onRetry={() => navigation.goBack()} />
      </SafeScreen>
    );
  }

  if (loading) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h1">Scan Results</Text>
        </View>
        <DetailSkeleton sections={3} />
      </SafeScreen>
    );
  }

  if (error || !scan) {
    return (
      <SafeScreen noPadding>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h1">Scan Results</Text>
        </View>
        <ErrorState error={error || 'Scan not found'} onRetry={fetchScan} />
      </SafeScreen>
    );
  }

  const statusCfg = STATUS_LABELS[scan.status] || STATUS_LABELS.capturing;
  const isProcessing = ['capturing', 'processing'].includes(scan.status);
  const hasObservations = result?.observations && result.observations.length > 0;
  const healthScore = result?.healthScore?.overall;
  const scoreColor = healthScore != null
    ? healthScore >= 80 ? colors.success : healthScore >= 50 ? colors.warning : colors.error
    : colors.primary;
  const scoreGradient = healthScore != null
    ? healthScore >= 80 ? ['#059669', '#10B981', '#34D399'] : healthScore >= 50 ? ['#D97706', '#F59E0B', '#FCD34D'] : ['#DC2626', '#EF4444', '#FCA5A5']
    : [colors.primary, colors.primary];

  return (
    <SafeScreen noPadding>
      {/* Health-score themed gradient header */}
      {scan.status === 'completed' && healthScore != null ? (
        <LinearGradient colors={scoreGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientHeader}>
          <View style={styles.gradientTopRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.gradientBackBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <StatusBadge status={statusCfg.label} colorKey={statusCfg.colorKey} />
          </View>
          <View style={{ alignItems: 'center', marginTop: 12 }}>
            <Text variant="h1" color="#fff" style={{ fontSize: 48 }}>{healthScore}</Text>
            <Text variant="body" color="rgba(255,255,255,0.85)" style={{ marginTop: 4 }}>
              {healthScore >= 80 ? 'Great oral health!' : healthScore >= 50 ? 'Needs some attention' : 'Consult your dentist'}
            </Text>
            <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ marginTop: 4 }}>
              {formatDate(scan.createdAt)} · {scan.images.length}/{scan.scanMode === 'classic_5angle' ? 5 : 3} positions
            </Text>
          </View>
        </LinearGradient>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="h1">Scan Results</Text>
            <Text variant="bodySmall" color={colors.textSecondary}>
              {formatDate(scan.createdAt)} · {statusCfg.label}
            </Text>
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, paddingTop: scan.status === 'completed' && healthScore != null ? 0 : 8 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Health Score Card (overlapping gradient) */}
        {result?.healthScore?.overall != null && (
          <AnimatedSection delay={0}>
            <Card variant="elevated" style={{ ...styles.overlappingCard, borderRadius: r.xl }}>
              <HealthScoreCard healthScore={result.healthScore} />
            </Card>
          </AnimatedSection>
        )}

        {/* Image gallery */}
        {scan.images.length > 0 && (
          <AnimatedSection delay={100}>
            <Card variant="elevated" style={{ marginBottom: 16, padding: 0, borderRadius: r.xl, overflow: 'hidden' }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {scan.images.map((img, i) => (
                  <View key={i} style={styles.imageThumb}>
                    <Image source={{ uri: getImageUrl(img.fileUrl) }} style={styles.scanImage} resizeMode="cover" />
                    <View style={[styles.angleBadge, { backgroundColor: colors.primaryLight, borderRadius: r.sm }]}>
                      <Text variant="caption" color={colors.primary}>{img.angle}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </Card>
          </AnimatedSection>
        )}

        {/* Processing */}
        {isProcessing && (
          <AnimatedSection delay={150}>
            <Card variant="elevated" style={{ marginBottom: 16, borderRadius: r.xl }}>
              <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                <Spinner />
                <Text variant="h4" style={{ marginTop: 16 }}>
                  {scan.status === 'capturing' ? 'Waiting for all images...' : 'Analyzing your scan...'}
                </Text>
                <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center' }}>
                  {scan.status === 'processing'
                    ? 'Our AI is examining your dental images. This usually takes a few seconds.'
                    : 'Complete all position captures to begin analysis.'}
                </Text>
              </View>
            </Card>
          </AnimatedSection>
        )}

        {/* Failed */}
        {scan.status === 'failed' && (
          <AnimatedSection delay={150}>
            <Card variant="elevated" style={{ marginBottom: 16, borderRadius: r.xl }}>
              <View style={styles.row}>
                <IconContainer icon="alert-circle" color={colors.error} bgColor={colors.errorLight} size="sm" />
                <Text variant="label" style={{ marginLeft: 12 }}>Analysis Failed</Text>
              </View>
              <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 8 }}>
                {scan.failureReason || 'The AI could not analyze these images. Please try again.'}
              </Text>
              <Button title="Try Again" variant="outline" onPress={() => navigation.replace('DentalScanCamera')} style={{ marginTop: 16, borderRadius: r.full }} />
            </Card>
          </AnimatedSection>
        )}

        {/* AI Summary */}
        {result?.overallSummary && (
          <AnimatedSection delay={200}>
            <SectionCard
              icon="brain"
              iconColor={colors.info}
              iconBg={colors.infoLight}
              title="AI Summary"
              style={{ marginBottom: 16 }}
            >
              <Text variant="body" color={colors.textSecondary}>{result.overallSummary}</Text>
              {result.recommendedSpecs?.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Text variant="caption" color={colors.textTertiary}>Recommended specializations:</Text>
                  <Text variant="bodySmall" color={colors.primary} style={{ marginTop: 4 }}>{result.recommendedSpecs.join(', ')}</Text>
                </View>
              )}
            </SectionCard>
          </AnimatedSection>
        )}

        {/* Per-Angle Analysis */}
        {result?.angleAnalysis && result.angleAnalysis.length > 0 && (
          <AnimatedSection delay={250}>
            <SectionCard
              icon="camera-iris"
              iconColor={colors.info}
              iconBg={colors.infoLight}
              title="Analysis by Position"
              style={{ marginBottom: 16 }}
            >
              <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 12 }}>
                Breakdown of findings per capture angle
              </Text>
              <View style={{ gap: 12 }}>
                {result.angleAnalysis.map((angleData, idx) => {
                  const angleLabel = angleData.angle.charAt(0).toUpperCase() + angleData.angle.slice(1);
                  const angleIcon =
                    angleData.angle === 'left' ? 'arrow-left-circle' :
                    angleData.angle === 'right' ? 'arrow-right-circle' :
                    angleData.angle === 'tongue' ? 'oral' :
                    'tooth-outline';

                  return (
                    <View key={idx} style={[styles.angleCard, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                      <View style={styles.row}>
                        <MaterialCommunityIcons name={angleIcon} size={20} color={colors.primary} />
                        <Text variant="label" style={{ marginLeft: 8 }}>{angleLabel} Position</Text>
                      </View>

                      <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        <View style={[styles.angleStat, { backgroundColor: colors.background, borderRadius: r.sm }]}>
                          <Text variant="caption" color={colors.textTertiary}>Teeth visible</Text>
                          <Text variant="label" color={colors.primary}>{angleData.teethVisible.length}</Text>
                        </View>
                        <View style={[styles.angleStat, { backgroundColor: colors.background, borderRadius: r.sm }]}>
                          <Text variant="caption" color={colors.textTertiary}>Quadrants</Text>
                          <Text variant="label" color={colors.primary}>{angleData.quadrants.join(', ') || 'None'}</Text>
                        </View>
                        <View style={[styles.angleStat, { backgroundColor: colors.background, borderRadius: r.sm }]}>
                          <Text variant="caption" color={colors.textTertiary}>Findings</Text>
                          <Text variant="label" color={angleData.observations.length > 0 ? colors.warning : colors.success}>
                            {angleData.observations.length}
                          </Text>
                        </View>
                      </View>

                      {angleData.teethVisible.length > 0 && (
                        <View style={{ marginTop: 8 }}>
                          <Text variant="caption" color={colors.textTertiary}>Detected teeth (FDI):</Text>
                          <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 2 }}>
                            {angleData.teethVisible.join(', ')}
                          </Text>
                        </View>
                      )}

                      {angleData.observations.length > 0 && (
                        <View style={{ marginTop: 8 }}>
                          <Text variant="caption" color={colors.textTertiary}>Observations:</Text>
                          {angleData.observations.map((obs, obsIdx) => (
                            <View key={obsIdx} style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center' }}>
                              <View style={[styles.obsBullet, { backgroundColor: colors.primary }]} />
                              <Text variant="bodySmall" color={colors.textSecondary} style={{ flex: 1 }}>
                                {OBS_TYPE_LABELS[obs.type] || obs.type}
                                {obs.toothNumbers?.length ? ` (${obs.toothNumbers.join(', ')})` : ''}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </SectionCard>
          </AnimatedSection>
        )}

        {/* Dental Chart */}
        {hasObservations && (
          <AnimatedSection delay={280}>
            <Card variant="elevated" style={{ marginBottom: 16, padding: 16, borderRadius: r.xl }}>
              <DentalChartMobile observations={result!.observations} />
            </Card>
          </AnimatedSection>
        )}

        {/* Observations */}
        {hasObservations && (
          <AnimatedSection delay={300}>
            <View style={[styles.row, { marginBottom: 12 }]}>
              <IconContainer icon="tooth-outline" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
              <Text variant="h3" style={{ marginLeft: 12 }}>Observations ({result!.observations.length})</Text>
            </View>
            {result!.observations.map((obs: Observation, idx: number) => {
              const cfg = CONFIDENCE_CONFIG[obs.confidence] || CONFIDENCE_CONFIG.low;
              const isTongue = isTongueFinding(obs);
              const rawLabel = OBS_TYPE_LABELS[obs.type] || obs.type;
              // For tongue findings: keep type label (e.g. 'Discoloration', 'Inflammation') unless it's 'Other'
              const typeLabel = isTongue && obs.type === 'other' ? 'Soft Tissue' : rawLabel;
              return (
                <Card key={idx} variant="elevated" style={{ marginBottom: 12, borderRadius: r.xl }}>
                  <View style={styles.row}>
                    <IconContainer
                      icon={isTongue ? 'oral' : cfg.icon}
                      color={(colors as any)[cfg.color]}
                      bgColor={(colors as any)[`${cfg.color}Light`]}
                      size="sm"
                    />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text variant="label">{typeLabel}</Text>
                        {isTongue && (
                          <View style={{ backgroundColor: colors.backgroundSecondary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: r.sm }}>
                            <Text variant="caption" color={colors.textTertiary}>Tongue</Text>
                          </View>
                        )}
                      </View>
                      {obs.area && <Text variant="caption" color={colors.textTertiary}>{obs.area}</Text>}
                    </View>
                    <StatusBadge status={cfg.label} colorKey={cfg.color} />
                  </View>
                  <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 10 }}>{obs.description}</Text>
                  {(obs.toothNumbers?.length ?? 0) > 0 && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>
                      Teeth: {obs.toothNumbers!.join(', ')}
                    </Text>
                  )}
                </Card>
              );
            })}
          </AnimatedSection>
        )}

        {/* No issues */}
        {!isProcessing && scan.status !== 'failed' && result && !hasObservations && (
          <AnimatedSection delay={300}>
            <Card variant="elevated" style={{ borderRadius: r.xl, alignItems: 'center' }}>
              <IconContainer icon="check-circle" color={colors.success} bgColor={colors.successLight} size="lg" />
              <Text variant="h4" style={{ marginTop: 12 }}>No Issues Found</Text>
              <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: 8, textAlign: 'center' }}>
                The AI did not detect any dental issues. Regular check-ups are still recommended.
              </Text>
            </Card>
          </AnimatedSection>
        )}

        {/* Doctor Review */}
        {scan.doctorReview?.verdict && (
          <AnimatedSection delay={350}>
            <SectionCard
              icon="doctor"
              iconColor={colors.success}
              iconBg={colors.successLight}
              title="Doctor Review"
              style={{ marginBottom: 16, marginTop: 8 }}
            >
              {scan.doctorReview.reviewedAt && (
                <Text variant="caption" color={colors.textTertiary} style={{ marginBottom: 8 }}>
                  {formatDate(scan.doctorReview.reviewedAt)}
                </Text>
              )}
              <View style={[styles.verdictRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                <Text variant="bodySmall" color={colors.textSecondary}>Verdict</Text>
                <Text variant="label">{scan.doctorReview.verdict}</Text>
              </View>
              {scan.doctorReview.clinicalNotes && (
                <View style={{ marginTop: 12 }}>
                  <Text variant="labelSmall" color={colors.textTertiary}>Clinical Notes</Text>
                  <Text variant="body" style={{ marginTop: 4 }}>{scan.doctorReview.clinicalNotes}</Text>
                </View>
              )}
              {scan.doctorReview.recommendations && (
                <View style={{ marginTop: 12 }}>
                  <Text variant="labelSmall" color={colors.textTertiary}>Recommendations</Text>
                  <Text variant="body" style={{ marginTop: 4 }}>{scan.doctorReview.recommendations}</Text>
                </View>
              )}
              {scan.doctorReview.urgency && scan.doctorReview.urgency !== 'none' && (
                <View style={[styles.urgencyBadge, { backgroundColor: colors.warningLight, borderRadius: r.md }]}>
                  <MaterialCommunityIcons name="alert-outline" size={16} color={colors.warning} />
                  <Text variant="labelSmall" color={colors.warning} style={{ marginLeft: 6 }}>
                    Urgency: {scan.doctorReview.urgency.charAt(0).toUpperCase() + scan.doctorReview.urgency.slice(1)}
                  </Text>
                </View>
              )}
            </SectionCard>
          </AnimatedSection>
        )}

        {/* Doctor Recommendations */}
        {recommendations.length > 0 && (
          <AnimatedSection delay={400}>
            <View style={[styles.row, { marginBottom: 12 }]}>
              <IconContainer icon="doctor" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
              <Text variant="h3" style={{ marginLeft: 12 }}>Recommended Doctors</Text>
            </View>
            {recommendations.map((rec, idx) => (
              <Card key={idx} variant="elevated" style={{ marginBottom: 12, borderRadius: r.xl }}>
                <Text variant="label">{rec.doctor?.name || 'Unknown Doctor'}</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  {rec.doctor?.specialization || 'General'}{rec.doctor?.consultationFee ? ` — Rs. ${rec.doctor.consultationFee}` : ''}
                </Text>
                <View style={[styles.scoreBar, { marginTop: 8, backgroundColor: colors.backgroundTertiary, borderRadius: r.full }]}>
                  <View style={[styles.scoreFill, { width: `${Math.round(rec.relevanceScore * 100)}%`, backgroundColor: colors.primary, borderRadius: r.full }]} />
                </View>
                <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>
                  Relevance: {Math.round(rec.relevanceScore * 100)}%
                </Text>
              </Card>
            ))}
          </AnimatedSection>
        )}

        {/* Disclaimer */}
        {result && (
          <AnimatedSection delay={450}>
            <View style={[styles.disclaimerBox, { backgroundColor: colors.backgroundTertiary, borderRadius: r.lg }]}>
              <MaterialCommunityIcons name="information-outline" size={16} color={colors.textTertiary} />
              <Text variant="caption" color={colors.textTertiary} style={{ flex: 1, marginLeft: 8 }}>
                {result.disclaimer || 'This is an AI-assisted preliminary screening, not a clinical diagnosis. Please consult a qualified dental professional for treatment decisions.'}
              </Text>
            </View>
          </AnimatedSection>
        )}

        {/* Close */}
        {scan.status === 'completed' && (
          <AnimatedSection delay={500}>
            <Button
              title="Close"
              onPress={() => navigation.goBack()}
              fullWidth
              variant="outline"
              style={{ borderRadius: r.full, marginTop: 16 }}
            />
          </AnimatedSection>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 8,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientHeader: {
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  gradientTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gradientBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  overlappingCard: {
    marginTop: -20,
    marginBottom: 16,
  },
  imageThumb: {
    width: 160,
    height: 120,
    marginRight: 2,
    position: 'relative',
  },
  scanImage: {
    width: '100%',
    height: '100%',
  },
  angleBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  angleCard: {
    padding: 14,
  },
  angleStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  obsBullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginRight: 6,
  },
  verdictRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  urgencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    marginTop: 12,
  },
  scoreBar: {
    height: 6,
  },
  scoreFill: {
    height: 6,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    marginTop: 8,
  },
});
