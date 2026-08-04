import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput as RNInput, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../../theme/ThemeContext';


interface Props {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  debounceMs?: number;
}

export function SearchBar({ value, onChangeText, placeholder = 'Search...', debounceMs = 300 }: Props) {
  const { colors, typography: t, radius: r, spacing: s } = useTheme();
  const [local, setLocal] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setLocal(value);
  }, [value]);

  const handleChange = (text: string) => {
    setLocal(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onChangeText(text), debounceMs);
  };

  return (
    <View style={[styles.bar, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
      <MaterialCommunityIcons name="magnify" size={20} color={colors.textTertiary} style={{ marginRight: s.sm }} />
      <RNInput
        style={[t.body, styles.input, { color: colors.textPrimary }]}
        placeholder={placeholder}
        placeholderTextColor={colors.textDisabled}
        value={local}
        onChangeText={handleChange}
      />
      {local.length > 0 && (
        <TouchableOpacity onPress={() => { setLocal(''); onChangeText(''); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <MaterialCommunityIcons name="close-circle" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 12 },
  input: { flex: 1, height: '100%', paddingVertical: 0 },
});
