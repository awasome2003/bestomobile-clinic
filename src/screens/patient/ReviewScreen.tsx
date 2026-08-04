import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, Switch, Animated } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { KeyboardAwareView } from '../../components/layout/KeyboardAwareView';
import { Text, Button, TextInput, Card, IconContainer, SectionCard, GradientHeader } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { SubmitReviewPayload } from '../../types/models';
import type { PatientProfileStackParamList } from '../../types/navigation';
import { stripDrPrefix } from '../../utils/doctorName';

type RouteType = RouteProp<PatientProfileStackParamList, 'Review'>;

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
const RATING_COLORS = ['', 'error', 'warning', 'warning', 'success', 'success'];
const MAX_COMMENT_LENGTH = 500;

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function ReviewScreen() {
  const { colors, radius: r, spacing: s } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteType>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const hasMissingParams = !route.params?.appointmentId || !route.params?.doctorId;

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (rating === 0) errs.rating = 'Please select a rating';
    if (!route.params?.appointmentId) errs.appointmentId = 'Appointment ID is required';
    if (!route.params?.doctorId) errs.doctorId = 'Doctor ID is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !activePatientId) return;
    setLoading(true);
    try {
      const payload: SubmitReviewPayload = {
        appointmentId: route.params!.appointmentId!,
        doctor: route.params!.doctorId!,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim() || undefined,
        isAnonymous,
      };
      await portalApi.submitReview(activePatientId, payload);
      Alert.alert('Thank You', 'Your review has been submitted successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  const ratingColorKey = rating > 0 ? RATING_COLORS[rating] : 'textTertiary';
  const ratingColor = (colors as any)[ratingColorKey] || colors.textTertiary;
  const ratingBg = (colors as any)[`${ratingColorKey}Light`] || colors.backgroundTertiary;

  return (
    <SafeScreen noPadding>
      <KeyboardAwareView>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <GradientHeader height={140}>
            <View style={styles.headerContent}>
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
              </TouchableOpacity>
              <Text variant="h2" color="#fff">Write a Review</Text>
            </View>
          </GradientHeader>
          <View style={{ paddingHorizontal: 20 }}>
          {/* Doctor info if available */}
          {route.params?.doctorName && (
            <AnimatedSection delay={0}>
              <Card style={styles.doctorCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <IconContainer icon="doctor" color={colors.primary} bgColor={colors.primaryLight} size="md" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text variant="label">Dr. {stripDrPrefix(route.params.doctorName)}</Text>
                    {route.params.doctorSpecialization && (
                      <Text variant="caption" color={colors.textTertiary}>{route.params.doctorSpecialization}</Text>
                    )}
                  </View>
                </View>
              </Card>
            </AnimatedSection>
          )}

          {/* Rating Card */}
          <AnimatedSection delay={50}>
            <SectionCard
              icon="star-outline"
              iconColor={colors.warning}
              iconBg={colors.warningLight}
              title="Your Rating"
              style={{ marginBottom: s.md, alignItems: 'center' as const }}
            >
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => setRating(star)}
                    activeOpacity={0.7}
                    style={styles.starBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  >
                    <MaterialCommunityIcons
                      name={star <= rating ? 'star' : 'star-outline'}
                      size={40}
                      color={star <= rating ? colors.warning : colors.border}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              {rating > 0 && (
                <View style={[styles.ratingLabel, { backgroundColor: ratingBg, borderRadius: r.full }]}>
                  <Text variant="labelSmall" color={ratingColor}>{RATING_LABELS[rating]}</Text>
                </View>
              )}
              {errors.rating && (
                <Text variant="caption" color={colors.error} style={{ marginTop: 8 }}>{errors.rating}</Text>
              )}
            </SectionCard>
          </AnimatedSection>

          {/* Missing params warning */}
          {hasMissingParams && (
            <AnimatedSection delay={100}>
              <Card style={{ ...styles.warningCard, borderLeftWidth: 4, borderLeftColor: colors.error }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <IconContainer icon="alert-circle-outline" color={colors.error} bgColor={colors.errorLight} size="sm" />
                  <Text variant="bodySmall" color={colors.error} style={{ marginLeft: 12, flex: 1 }}>
                    This review requires an appointment context. Please navigate here from an appointment.
                  </Text>
                </View>
              </Card>
            </AnimatedSection>
          )}

          {/* Title & Comment */}
          <AnimatedSection delay={150}>
            <SectionCard
              icon="text-box-outline"
              iconColor={colors.primary}
              iconBg={colors.primaryLight}
              title="Your Feedback"
              style={{ marginBottom: s.md }}
            >
              <TextInput
                label="Title (optional)"
                placeholder="Give your review a title"
                value={title}
                onChangeText={setTitle}
              />
              <TextInput
                label="Comment (optional)"
                placeholder="Share your experience in detail..."
                value={comment}
                onChangeText={(text) => setComment(text.slice(0, MAX_COMMENT_LENGTH))}
                multiline
                numberOfLines={5}
                style={{ height: 120, textAlignVertical: 'top' }}
              />
              <View style={styles.charCountRow}>
                <Text
                  variant="caption"
                  color={comment.length >= MAX_COMMENT_LENGTH ? colors.error : colors.textTertiary}
                >
                  {comment.length}/{MAX_COMMENT_LENGTH}
                </Text>
              </View>
            </SectionCard>
          </AnimatedSection>

          {/* Privacy */}
          <AnimatedSection delay={250}>
            <SectionCard
              icon="shield-account-outline"
              iconColor={colors.info}
              iconBg={colors.infoLight}
              title="Privacy"
              style={{ marginBottom: s.md }}
            >
              <View style={styles.toggleRow}>
                <View style={{ flex: 1, marginRight: 16 }}>
                  <Text variant="label">Submit Anonymously</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    Your name will not be shown with the review
                  </Text>
                </View>
                <Switch
                  value={isAnonymous}
                  onValueChange={setIsAnonymous}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={isAnonymous ? colors.primary : colors.textDisabled}
                />
              </View>
            </SectionCard>
          </AnimatedSection>

          {/* Submit */}
          <AnimatedSection delay={350}>
            <Button
              title="Submit Review"
              onPress={handleSubmit}
              loading={loading}
              disabled={loading || rating === 0 || hasMissingParams}
              fullWidth
              style={{ marginTop: 8, borderRadius: r.full }}
              leftIcon={<MaterialCommunityIcons name="send" size={18} color="#fff" />}
            />
          </AnimatedSection>
          </View>
        </ScrollView>
      </KeyboardAwareView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginBottom: 8,
  },
  doctorCard: { marginBottom: 16, padding: 16, borderRadius: 20 },
  starsRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 4 },
  starBtn: { marginHorizontal: 4 },
  ratingLabel: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 4 },
  warningCard: { marginBottom: 16, padding: 16, borderRadius: 20 },
  charCountRow: { alignItems: 'flex-end', marginTop: -8 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
