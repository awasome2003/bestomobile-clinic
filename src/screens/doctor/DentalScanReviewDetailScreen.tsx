import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Image, TextInput as RNTextInput, Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import {
  Text, Card, StatusBadge, Spinner, ErrorState, IconContainer, Button, Chip,
} from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { dentalScanApi } from '../../api/dentalScan.api';
import type {
  DentalScan, DentalScanResult, Observation, ReviewVerdict, ReviewUrgency,
} from '../../types/models';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import { formatDate } from '../../utils/date';
import { getImageUrl } from '../../utils/imageUrl';

type RouteType = RouteProp<DoctorScheduleStackParamList, 'DentalScanReviewDetail'>;

const CONFIDENCE_CONFIG: Record<string, { icon: string; color: string }> = {
  low:    { icon: 'alert-circle-outline', color: 'warning' },
  medium: { icon: 'alert-outline',        color: 'info' },
  high:   { icon: 'alert-circle',         color: 'error' },
};

const OBS_TYPE_LABELS: Record<string, string> = {
  plaque: 'Plaque', inflammation: 'Inflammation', discoloration: 'Discoloration',
  misalignment: 'Misalignment', cavity: 'Cavity', gum_recession: 'Gum Recession', other: 'Other',
};

const VERDICT_OPTIONS: { label: string; value: ReviewVerdict; icon: string }[] = [
  { label: 'Confirm', value: 'confirmed', icon: 'check-circle' },
  { label: 'Modify',  value: 'modified',  icon: 'pencil-circle' },
  { label: 'Reject',  value: 'rejected',  icon: 'close-circle' },
];

const URGENCY_OPTIONS: { label: string; value: ReviewUrgency }[] = [
  { label: 'None',    value: 'none' },
  { label: 'Routine', value: 'routine' },
  { label: 'Soon',    value: 'soon' },
  { label: 'Urgent',  value: 'urgent' },
];

export function DentalScanReviewDetailScreen() {
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const { scanId } = route.params;
  const { colors, spacing: s, radius: r } = useTheme();

  const [scan, setScan] = useState<DentalScan | null>(null);
  const [result, setResult] = useState<DentalScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Review form state
  const [verdict, setVerdict] = useState<ReviewVerdict>('confirmed');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [urgency, setUrgency] = useState<ReviewUrgency>('routine');

  const fetchScan = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dentalScanApi.getById(scanId);
      setScan(res.data);

      // Fetch AI result
      if (res.data.status === 'completed') {
        try {
          const resultRes = await dentalScanApi.getResult(scanId);
          setResult(resultRes.data);
        } catch { /* no result yet */ }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load scan');
    } finally {
      setLoading(false);
    }
  }, [scanId]);

  useEffect(() => { fetchScan(); }, [fetchScan]);

  const handleSubmitReview = async () => {
    if (!clinicalNotes.trim()) {
      Alert.alert('Required', 'Please add clinical notes before submitting.');
      return;
    }
    try {
      setSubmitting(true);
      await dentalScanApi.review(scanId, {
        verdict,
        clinicalNotes: clinicalNotes.trim(),
        recommendations: recommendations.trim() || undefined,
        urgency,
      });
      Alert.alert('Success', 'Review submitted successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <SafeScreen><Header title="Review Scan" /><Spinner fullScreen /></SafeScreen>;
  if (error || !scan) return <SafeScreen><Header title="Review Scan" /><ErrorState error={error || 'Scan not found'} onRetry={fetchScan} /></SafeScreen>;

  const isAlreadyReviewed = !!scan.doctorReview?.verdict;
  const canReview = scan.status === 'completed' && !isAlreadyReviewed;

  return (
    <SafeScreen>
      <Header title="Review Scan" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Scan images */}
        {scan.images.length > 0 && (
          <Card style={{ marginBottom: s.md, padding: 0, borderRadius: 20, overflow: 'hidden' }}>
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
        )}

        {/* Patient info */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="account" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Patient</Text>
          </View>
          {typeof scan.patient === 'object' && (
            <>
              <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                <Text variant="bodySmall" color={colors.textSecondary}>Name</Text>
                <Text variant="label">{scan.patient.name || 'Unknown'}</Text>
              </View>
              {scan.patient.patientId && (
                <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
                  <Text variant="bodySmall" color={colors.textSecondary}>Patient ID</Text>
                  <Text variant="label">{scan.patient.patientId}</Text>
                </View>
              )}
            </>
          )}
          <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
            <Text variant="bodySmall" color={colors.textSecondary}>Scan Date</Text>
            <Text variant="label">{formatDate(scan.createdAt)}</Text>
          </View>
        </Card>

        {/* AI Observations */}
        {result && (
          <>
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <IconContainer icon="brain" color={colors.info} bgColor={colors.infoLight} size="sm" />
                <Text variant="h4" style={{ marginLeft: 12 }}>AI Analysis</Text>
              </View>
              <Text variant="body" color={colors.textSecondary}>{result.overallSummary}</Text>
            </Card>

            {result.observations.map((obs: Observation, idx: number) => {
              const cfg = CONFIDENCE_CONFIG[obs.confidence] || CONFIDENCE_CONFIG.low;
              return (
                <Card key={idx} style={styles.sectionCard}>
                  <View style={styles.findingRow}>
                    <IconContainer
                      icon={cfg.icon}
                      color={(colors as any)[cfg.color]}
                      bgColor={(colors as any)[`${cfg.color}Light`]}
                      size="sm"
                    />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text variant="label">{OBS_TYPE_LABELS[obs.type] || obs.type}</Text>
                      {obs.area && <Text variant="caption" color={colors.textTertiary}>{obs.area}</Text>}
                    </View>
                    <Text variant="caption" color={colors.textTertiary}>{obs.confidence}</Text>
                  </View>
                  <Text variant="bodySmall" color={colors.textSecondary} style={{ marginTop: s.sm }}>
                    {obs.description}
                  </Text>
                  {obs.toothNumbers && obs.toothNumbers.length > 0 && (
                    <Text variant="caption" color={colors.textTertiary} style={{ marginTop: 4 }}>
                      Teeth: {obs.toothNumbers.join(', ')}
                    </Text>
                  )}
                </Card>
              );
            })}
          </>
        )}

        {/* Already reviewed */}
        {isAlreadyReviewed && scan.doctorReview && (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="check-decagram" color={colors.success} bgColor={colors.successLight} size="sm" />
              <Text variant="h4" style={{ marginLeft: 12 }}>Review Submitted</Text>
            </View>
            <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <Text variant="bodySmall" color={colors.textSecondary}>Verdict</Text>
              <Text variant="label">{scan.doctorReview.verdict}</Text>
            </View>
            {scan.doctorReview.clinicalNotes && (
              <View style={{ marginTop: s.md }}>
                <Text variant="labelSmall" color={colors.textTertiary}>Clinical Notes</Text>
                <Text variant="body" style={{ marginTop: s.xs }}>{scan.doctorReview.clinicalNotes}</Text>
              </View>
            )}
            {scan.doctorReview.recommendations && (
              <View style={{ marginTop: s.md }}>
                <Text variant="labelSmall" color={colors.textTertiary}>Recommendations</Text>
                <Text variant="body" style={{ marginTop: s.xs }}>{scan.doctorReview.recommendations}</Text>
              </View>
            )}
          </Card>
        )}

        {/* Review form */}
        {canReview && (
          <>
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <IconContainer icon="clipboard-check-outline" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
                <Text variant="h4" style={{ marginLeft: 12 }}>Your Review</Text>
              </View>

              <Text variant="labelSmall" color={colors.textTertiary} style={{ marginBottom: s.sm }}>Verdict</Text>
              <View style={styles.chipRow}>
                {VERDICT_OPTIONS.map(opt => (
                  <Chip key={opt.value} label={opt.label} selected={verdict === opt.value}
                    onPress={() => setVerdict(opt.value)} style={{ marginRight: s.xs, marginBottom: s.xs }} />
                ))}
              </View>

              <Text variant="labelSmall" color={colors.textTertiary} style={{ marginTop: s.md, marginBottom: s.xs }}>
                Clinical Notes *
              </Text>
              <RNTextInput
                value={clinicalNotes} onChangeText={setClinicalNotes}
                placeholder="Add your professional assessment..."
                placeholderTextColor={colors.textTertiary} multiline numberOfLines={4}
                style={[styles.textArea, { borderColor: colors.backgroundTertiary, color: colors.textPrimary, backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}
                textAlignVertical="top"
              />

              <Text variant="labelSmall" color={colors.textTertiary} style={{ marginTop: s.md, marginBottom: s.xs }}>
                Recommendations
              </Text>
              <RNTextInput
                value={recommendations} onChangeText={setRecommendations}
                placeholder="Treatment recommendations for the patient..."
                placeholderTextColor={colors.textTertiary} multiline numberOfLines={3}
                style={[styles.textArea, { borderColor: colors.backgroundTertiary, color: colors.textPrimary, backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}
                textAlignVertical="top"
              />

              <Text variant="labelSmall" color={colors.textTertiary} style={{ marginTop: s.md, marginBottom: s.sm }}>Urgency</Text>
              <View style={styles.chipRow}>
                {URGENCY_OPTIONS.map(opt => (
                  <Chip key={opt.value} label={opt.label} selected={urgency === opt.value}
                    onPress={() => setUrgency(opt.value)} style={{ marginRight: s.xs, marginBottom: s.xs }} />
                ))}
              </View>
            </Card>

            <Button title="Submit Review" onPress={handleSubmitReview} loading={submitting} disabled={submitting} style={{ marginBottom: s.lg }} />
          </>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  imageThumb: { width: 160, height: 120, marginRight: 2, position: 'relative' },
  scanImage: { width: '100%', height: '100%' },
  angleBadge: { position: 'absolute', bottom: 6, left: 6, paddingHorizontal: 8, paddingVertical: 2 },
  sectionCard: { marginBottom: 16, padding: 20, borderRadius: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  findingRow: { flexDirection: 'row', alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  textArea: { borderWidth: 1, padding: 12, minHeight: 100, fontSize: 14 },
});
