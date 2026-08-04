import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { useTheme } from '../../theme/ThemeContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onApply: () => void;
  onReset?: () => void;
  title?: string;
  children: React.ReactNode;
}

export function FilterSheet({ isOpen, onClose, onApply, onReset, title = 'Filters', children }: Props) {
  const { colors } = useTheme();

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={title} snapPoints={['50%', '75%']}>
      <View style={styles.content}>{children}</View>
      <View style={[styles.footer, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
        {onReset && (
          <Button title="Reset" variant="ghost" size="md" onPress={onReset} style={styles.resetBtn} />
        )}
        <Button title="Apply" variant="primary" size="md" onPress={() => { onApply(); onClose(); }} style={styles.applyBtn} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  resetBtn: {
    flex: 1,
  },
  applyBtn: {
    flex: 1,
  },
});
