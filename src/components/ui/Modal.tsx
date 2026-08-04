import React from 'react';
import { Modal as RNModal, View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  visible: boolean;
  onDismiss: () => void;
  title?: string;
  children: React.ReactNode;
}

export function Modal({ visible, onDismiss, title, children }: Props) {
  const { colors, radius: r, spacing: s, shadows: sh } = useTheme();
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <TouchableOpacity style={[styles.overlay, { backgroundColor: colors.overlay }]} activeOpacity={1} onPress={onDismiss}>
        <TouchableOpacity activeOpacity={1} style={[styles.content, { backgroundColor: colors.surface, borderRadius: r.xl }, sh.xl]}>
          {title && <Text variant="h3" style={{ marginBottom: s.md }}>{title}</Text>}
          {children}
        </TouchableOpacity>
      </TouchableOpacity>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  content: { padding: 24, maxHeight: Dimensions.get('window').height * 0.8 },
});
