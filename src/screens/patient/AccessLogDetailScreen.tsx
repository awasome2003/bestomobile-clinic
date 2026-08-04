import React from 'react';
import { View, ScrollView, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, IconContainer, SectionCard, InfoRow, ErrorState } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useEntranceAnimation } from '../../hooks/useEntranceAnimation';
import type { PatientProfileStackParamList } from '../../types/navigation';
import { formatDateTime, timeAgo } from '../../utils/date';
import { formatStatus } from '../../utils/status-colors';
import { stripDrPrefix } from '../../utils/doctorName';

type Props = NativeStackScreenProps<PatientProfileStackParamList, 'AccessLogDetail'>;

const ACCESS_TYPE_CONFIG: Record<string, { icon: string; colorKey: string; bgKey: string; label: string }> = {
  view: { icon: 'eye-outline', colorKey: 'info', bgKey: 'infoLight', label: 'Viewed' },
  download: { icon: 'download-outline', colorKey: 'primary', bgKey: 'primaryLight', label: 'Downloaded' },
  share: { icon: 'share-variant-outline', colorKey: 'warning', bgKey: 'warningLight', label: 'Shared' },
  export: { icon: 'export-variant', colorKey: 'success', bgKey: 'successLight', label: 'Exported' },
};

function AnimatedSection({ delay, children }: { delay: number; children: React.ReactNode }) {
  const anim = useEntranceAnimation(delay);
  return <Animated.View style={anim}>{children}</Animated.View>;
}

export function AccessLogDetailScreen({ route, navigation }: Props) {
  const { colors, radius: r, spacing: s } = useTheme();
  const entry = route.params?.entry;

  if (!entry) {
    return (
      <SafeScreen noPadding>
        <GradientHeader height={140}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text variant="h2" color="#fff">Access Detail</Text>
          </View>
        </GradientHeader>
        <ErrorState error="Missing access log entry. Please navigate here from the Access Log list." onRetry={() => navigation.goBack()} />
      </SafeScreen>
    );
  }

  const cfg = ACCESS_TYPE_CONFIG[entry.accessType] || {
    icon: 'circle-outline',
    colorKey: 'textTertiary',
    bgKey: 'backgroundTertiary',
    label: 'Unknown',
  };
  const accentColor = (colors as any)[cfg.colorKey] || colors.textTertiary;
  const accentBg = (colors as any)[cfg.bgKey] || colors.backgroundTertiary;

  const accessorName = entry.accessedBy ? `Dr. ${stripDrPrefix(entry.accessedBy.name)}` : entry.shareToken ? 'Share Link' : 'Unknown';

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">Access Detail</Text>
        </View>
      </GradientHeader>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 }}
      >
        {/* Hero Card */}
        <AnimatedSection delay={0}>
          <Card style={{ ...styles.heroCard, borderTopWidth: 4, borderTopColor: accentColor }}>
            <View style={styles.heroRow}>
              <IconContainer icon={cfg.icon} color={accentColor} bgColor={accentBg} size="lg" />
              <View style={{ marginLeft: 16, flex: 1 }}>
                <Text variant="h3">{cfg.label}</Text>
                <Text variant="bodySmall" color={colors.textTertiary}>
                  {timeAgo(entry.createdAt)}
                </Text>
              </View>
              <View style={[styles.typeBadge, { backgroundColor: accentBg, borderRadius: r.full }]}>
                <Text variant="caption" color={accentColor}>
                  {formatStatus(entry.accessType)}
                </Text>
              </View>
            </View>
          </Card>
        </AnimatedSection>

        {/* Accessed By */}
        <AnimatedSection delay={100}>
          <SectionCard
            icon="account-outline"
            iconColor={colors.primary}
            iconBg={colors.primaryLight}
            title="Accessed By"
            style={{ marginBottom: s.md }}
          >
            <InfoRow
              icon={entry.accessedBy ? 'doctor' : 'link-variant'}
              iconColor={accentColor}
              label="Name"
              value={accessorName}
              variant="highlighted"
            />
            {entry.accessedBy?.specialization && (
              <InfoRow
                icon="stethoscope"
                iconColor={colors.textTertiary}
                label="Specialization"
                value={formatStatus(entry.accessedBy.specialization)}
              />
            )}
          </SectionCard>
        </AnimatedSection>

        {/* Resource Details */}
        <AnimatedSection delay={200}>
          <SectionCard
            icon="folder-outline"
            iconColor={colors.info}
            iconBg={colors.infoLight}
            title="Resource"
            style={{ marginBottom: s.md }}
          >
            <InfoRow icon="file-document-outline" iconColor={colors.info} label="Type" value={formatStatus(entry.resource)} variant="highlighted" />
          </SectionCard>
        </AnimatedSection>

        {/* Timestamp */}
        <AnimatedSection delay={300}>
          <SectionCard
            icon="clock-outline"
            iconColor={colors.success}
            iconBg={colors.successLight}
            title="Timestamp"
            style={{ marginBottom: s.md }}
          >
            <InfoRow icon="calendar" iconColor={colors.success} label="Date & Time" value={formatDateTime(entry.createdAt)} variant="highlighted" />
          </SectionCard>
        </AnimatedSection>

        {/* Network Info */}
        {(entry.ipAddress || entry.userAgent) && (
          <AnimatedSection delay={400}>
            <SectionCard
              icon="web"
              iconColor={colors.warning}
              iconBg={colors.warningLight}
              title="Network Info"
              style={{ marginBottom: s.md }}
            >
              {entry.ipAddress && (
                <InfoRow icon="ip-network" iconColor={colors.warning} label="IP Address" value={entry.ipAddress} variant="highlighted" />
              )}
              {entry.userAgent && (
                <View style={[styles.uaBox, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
                  <Text variant="caption" color={colors.textTertiary}>User Agent</Text>
                  <Text variant="caption" color={colors.textSecondary} numberOfLines={3} style={{ marginTop: 4 }}>
                    {entry.userAgent}
                  </Text>
                </View>
              )}
            </SectionCard>
          </AnimatedSection>
        )}

        {/* Share Link Indicator */}
        {entry.shareToken && (
          <AnimatedSection delay={500}>
            <Card style={{ ...styles.shareLinkCard, borderLeftWidth: 4, borderLeftColor: colors.warning }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <IconContainer icon="link-variant" color={colors.warning} bgColor={colors.warningLight} size="sm" />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text variant="label" color={colors.warning}>Accessed via Share Link</Text>
                </View>
              </View>
            </Card>
          </AnimatedSection>
        )}
      </ScrollView>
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
  heroCard: { marginBottom: 16, padding: 20, borderRadius: 20 },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4 },
  uaBox: { padding: 12, marginTop: 8 },
  shareLinkCard: { marginBottom: 16, padding: 20, borderRadius: 20 },
});
