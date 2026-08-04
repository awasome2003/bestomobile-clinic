import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  Linking,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Button } from '../ui';
import { useTheme } from '../../theme/ThemeContext';

export type LocationErrorType = 'permission' | 'unavailable' | null;

interface LocationErrorSheetProps {
  visible: boolean;
  errorType: LocationErrorType;
  onClose: () => void;
  onTryAgain: () => void;
  onChooseManually: () => void;
  onOpenSettings?: () => void;
}

export function LocationErrorSheet({
  visible,
  errorType,
  onClose,
  onTryAgain,
  onChooseManually,
  onOpenSettings,
}: LocationErrorSheetProps) {
  const { colors } = useTheme();

  if (!errorType) return null;

  const isPermission = errorType === 'permission';

  const handleOpenSettings = () => {
    onOpenSettings?.();
    Linking.openSettings();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
              {/* Handle bar */}
              <View style={[styles.handleBar, { backgroundColor: colors.borderLight }]} />

              {/* Icon */}
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: isPermission
                      ? colors.warningLight
                      : colors.primaryLight,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={isPermission ? 'shield-lock-outline' : 'map-marker-off-outline'}
                  size={32}
                  color={isPermission ? colors.warning : colors.primary}
                />
              </View>

              {/* Title */}
              <Text variant="h3" align="center" style={{ marginTop: 16 }}>
                {isPermission ? 'Location Access Needed' : 'Couldn\'t Get Location'}
              </Text>

              {/* Description */}
              <Text
                variant="body"
                color={colors.textSecondary}
                align="center"
                style={{ marginTop: 8, maxWidth: 280, lineHeight: 20 }}
              >
                {isPermission
                  ? 'Allow location access so we can find clinics near you. You can change this anytime in Settings.'
                  : 'We weren\'t able to detect your location. Make sure Location Services are turned on, then try again.'}
              </Text>

              {/* Primary action */}
              <Button
                title={isPermission ? 'Open Settings' : 'Try Again'}
                onPress={isPermission ? handleOpenSettings : onTryAgain}
                fullWidth
                style={{ marginTop: 24 }}
              />

              {/* Secondary action */}
              <TouchableOpacity
                onPress={onChooseManually}
                activeOpacity={0.7}
                style={styles.secondaryBtn}
              >
                <MaterialCommunityIcons
                  name="magnify"
                  size={16}
                  color={colors.primary}
                />
                <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>
                  Choose Location Manually
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 36,
    alignItems: 'center',
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 20,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
});
