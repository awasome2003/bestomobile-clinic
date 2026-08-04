import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Card, SectionTitle, IconContainer } from '../../ui';
import { useTheme } from '../../../theme/ThemeContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface QuickAction {
  icon: string;
  label: string;
  color: string;
  bgColor: string;
  onPress: () => void;
}

interface Props {
  navigateTab: (tab: string, screen?: string, params?: any) => void;
  onStartConsultation: () => void;
}

export function QuickActionsGrid({ navigateTab, onStartConsultation }: Props) {
  const { colors, shadows: sh } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  };

  const primaryActions: QuickAction[] = [
    {
      icon: 'stethoscope',
      label: 'Consultation',
      color: colors.primary,
      bgColor: colors.primaryLight,
      onPress: onStartConsultation,
    },
    {
      icon: 'account-group',
      label: 'Patients',
      color: colors.info,
      bgColor: colors.infoLight,
      onPress: () => navigateTab('PatientsTab'),
    },
    {
      icon: 'calendar-month',
      label: 'Schedule',
      color: colors.success,
      bgColor: colors.successLight,
      onPress: () => navigateTab('ScheduleTab'),
    },
  ];

  const secondaryActions: QuickAction[] = [
    {
      icon: 'pill',
      label: 'Prescriptions',
      color: colors.primary,
      bgColor: colors.primaryLight,
      onPress: () => navigateTab('MoreTab', 'PrescriptionList'),
    },
    {
      icon: 'floor-plan',
      label: 'Rooms',
      color: colors.warning,
      bgColor: colors.warningLight,
      onPress: () => navigateTab('MoreTab', 'RoomMonitor'),
    },
    {
      icon: 'chart-line',
      label: 'Analytics',
      color: colors.info,
      bgColor: colors.infoLight,
      onPress: () => navigateTab('MoreTab', 'AnalyticsDashboard'),
    },
  ];

  const tertiaryActions: QuickAction[] = [
    {
      icon: 'human-queue',
      label: 'Queue',
      color: colors.warning,
      bgColor: colors.warningLight,
      onPress: () => navigateTab('HomeTab', 'QueueManagement'),
    },
    {
      icon: 'file-document-multiple',
      label: 'Templates',
      color: colors.primary,
      bgColor: colors.primaryLight,
      onPress: () => navigateTab('MoreTab', 'TemplateList'),
    },
    {
      icon: 'calendar-account',
      label: 'Availability',
      color: colors.success,
      bgColor: colors.successLight,
      onPress: () => navigateTab('MoreTab', 'AvailabilityOverview'),
    },
  ];

  const renderRow = (actions: QuickAction[]) => (
    <View style={styles.gridRow}>
      {actions.map((action) => (
        <Card
          key={action.label}
          variant="elevated"
          style={[styles.actionCard, sh.sm]}
          onPress={action.onPress}
        >
          <IconContainer
            icon={action.icon}
            color={action.color}
            bgColor={action.bgColor}
            size="md"
          />
          <Text
            variant="labelSmall"
            color={colors.textPrimary}
            align="center"
            numberOfLines={1}
            style={{ marginTop: 8 }}
          >
            {action.label}
          </Text>
        </Card>
      ))}
    </View>
  );

  return (
    <View>
      <SectionTitle title="Quick Actions" />
      <View style={styles.grid}>
        {renderRow(primaryActions)}
        {renderRow(secondaryActions)}
        {expanded && renderRow(tertiaryActions)}
      </View>

      <TouchableOpacity
        onPress={toggleExpand}
        activeOpacity={0.7}
        style={styles.toggleBtn}
      >
        <Text variant="labelSmall" color={colors.primary}>
          {expanded ? 'Less' : 'More actions'}
        </Text>
        <MaterialCommunityIcons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={colors.primary}
          style={{ marginLeft: 4 }}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 16,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
  },
  actionCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 8,
    borderRadius: 20,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
});
