import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text, Avatar, BottomSheet } from '../ui';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../../theme/ThemeContext';
import { usePatientStore, selectIsGuardian } from '../../store/patient.store';
import type { PatientProfile } from '../../types/models';

type ViewState = 'list' | 'confirm';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

export function ProfileSwitcher({ visible, onDismiss }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const patients = usePatientStore((state) => state.patients);
  const activePatientId = usePatientStore((state) => state.activePatientId);
  const switchPatient = usePatientStore((state) => state.switchPatient);
  const isGuardian = usePatientStore(selectIsGuardian);

  const [view, setView] = useState<ViewState>('list');
  const [confirmTarget, setConfirmTarget] = useState<PatientProfile | null>(null);

  // Reset state when sheet closes
  useEffect(() => {
    if (!visible) {
      setView('list');
      setConfirmTarget(null);
    }
  }, [visible]);

  if (!isGuardian) return null;

  const handleSelect = (patient: PatientProfile) => {
    if (patient._id === activePatientId) return;
    setConfirmTarget(patient);
    setView('confirm');
  };

  const handleConfirm = () => {
    if (confirmTarget) {
      switchPatient(confirmTarget._id);
      onDismiss();
    }
  };

  const handleBack = () => {
    setConfirmTarget(null);
    setView('list');
  };

  const renderPatientItem = (item: PatientProfile) => {
    const isActive = item._id === activePatientId;

    return (
      <TouchableOpacity
        key={item._id}
        style={[
          styles.item,
          {
            backgroundColor: isActive ? colors.primaryLight : colors.surface,
            borderRadius: r.md,
            borderWidth: isActive ? 1.5 : 1,
            borderColor: isActive ? colors.primary : colors.borderLight,
            padding: s.md,
            marginBottom: s.sm,
          },
        ]}
        activeOpacity={0.7}
        onPress={() => handleSelect(item)}
        disabled={isActive}
      >
        <Avatar name={item.name} source={item.avatar} size="md" />
        <View style={[styles.info, { marginLeft: s.sm }]}>
          <Text variant="label" numberOfLines={1}>
            {item.name}
          </Text>
          <Text variant="caption" color={colors.textTertiary}>
            ID: {item.patientId}
          </Text>
        </View>
        {isActive && (
          <View style={[styles.activeBadge, { backgroundColor: colors.primaryLight, borderRadius: r.sm }]}>
            <MaterialCommunityIcons name="check-circle" size={20} color={colors.primary} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <BottomSheet
      isOpen={visible}
      onClose={onDismiss}
      title={view === 'list' ? 'Switch Patient' : 'Confirm Switch'}
    >
      {view === 'list' ? (
        <View>
          {patients.length === 0 ? (
            <Text variant="body" color={colors.textTertiary} align="center">
              No patients found
            </Text>
          ) : (
            patients.map(renderPatientItem)
          )}
        </View>
      ) : (
        <View style={styles.confirmContent}>
          <View style={[styles.confirmIcon, { backgroundColor: colors.warningLight, borderRadius: r.xl }]}>
            <MaterialCommunityIcons name="account-switch" size={32} color={colors.warning} />
          </View>
          <Text variant="body" color={colors.textPrimary} align="center" style={{ marginTop: s.md }}>
            Switch active profile to
          </Text>
          <Text variant="h4" color={colors.textPrimary} align="center" style={{ marginTop: s.xs }}>
            {confirmTarget?.name}
          </Text>
          <Text variant="bodySmall" color={colors.textSecondary} align="center" style={{ marginTop: s.xs }}>
            All data will refresh to show this patient's records.
          </Text>

          <View style={[styles.confirmActions, { marginTop: s.lg }]}>
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: colors.backgroundTertiary, borderRadius: r.md }]}
              activeOpacity={0.7}
              onPress={handleBack}
            >
              <Text variant="label" color={colors.textSecondary}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: colors.primary, borderRadius: r.md }]}
              activeOpacity={0.7}
              onPress={handleConfirm}
            >
              <Text variant="label" color={colors.textInverse}>Switch</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  activeBadge: {
    padding: 4,
  },
  confirmContent: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  confirmIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
