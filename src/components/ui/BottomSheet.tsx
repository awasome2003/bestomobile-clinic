import React, { useCallback, useMemo, useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  snapPoints?: (string | number)[];
  title?: string;
  children: React.ReactNode;
  enableDynamicSizing?: boolean;
}

export function BottomSheet({
  isOpen,
  onClose,
  snapPoints: snapPointsProp,
  title,
  children,
  enableDynamicSizing = true,
}: BottomSheetProps) {
  const { colors, radius: r } = useTheme();
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  const snapPoints = useMemo(
    () => snapPointsProp || ['40%', '70%'],
    [snapPointsProp],
  );

  useEffect(() => {
    if (isOpen) {
      bottomSheetRef.current?.present();
    } else {
      bottomSheetRef.current?.dismiss();
    }
  }, [isOpen]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.5}
        pressBehavior="close"
      />
    ),
    [],
  );

  const handleDismiss = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      snapPoints={enableDynamicSizing ? undefined : snapPoints}
      enableDynamicSizing={enableDynamicSizing}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      handleIndicatorStyle={{ backgroundColor: colors.textDisabled, width: 40 }}
      backgroundStyle={{
        backgroundColor: colors.surface,
        borderTopLeftRadius: r.xxl,
        borderTopRightRadius: r.xxl,
      }}
    >
      <BottomSheetView style={styles.content}>
        {title && (
          <View style={styles.header}>
            <Text variant="h3" color={colors.textPrimary}>{title}</Text>
            <TouchableOpacity onPress={() => bottomSheetRef.current?.dismiss()} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={24} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        )}
        {children}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
});
