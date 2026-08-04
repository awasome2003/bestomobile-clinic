import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, TouchableOpacity, TextInput,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorScheduleStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Button, Card, Chip, Spinner } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { inventoryApi } from '../../api/inventory.api';

type Props = NativeStackScreenProps<DoctorScheduleStackParamList, 'ProcedureForm'>;

const CATEGORIES = [
  'surgery', 'orthodontic', 'prosthetic', 'endodontic',
  'periodontal', 'cosmetic', 'diagnostic', 'other',
];

interface MaterialEntry {
  item: string;
  quantity: string;
}

const emptyMaterial = (): MaterialEntry => ({ item: '', quantity: '1' });

export function ProcedureFormScreen({ navigation, route }: Props) {
  const { colors, spacing: s, radius: r } = useTheme();
  const procedureId = (route.params as any)?.procedureId;
  const isEditMode = !!procedureId;

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('other');
  const [materials, setMaterials] = useState<MaterialEntry[]>([emptyMaterial()]);
  const [estimatedDuration, setEstimatedDuration] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [prefilling, setPrefilling] = useState(isEditMode);
  const [error, setError] = useState('');

  // Edit mode: fetch and prefill
  useEffect(() => {
    if (!procedureId) return;
    inventoryApi.listProcedures({ limit: 100 })
      .then((res) => {
        const proc = res.data.find((p: any) => p._id === procedureId);
        if (proc) {
          setName(proc.name || '');
          setCode(proc.code || '');
          setCategory(proc.category || 'other');
          if (proc.requiredMaterials?.length) {
            setMaterials(proc.requiredMaterials.map((m: any) => ({
              item: m.item?.name || m.item || '',
              quantity: String(m.quantity || 1),
            })));
          }
          setEstimatedDuration(proc.estimatedDuration ? String(proc.estimatedDuration) : '');
          setEstimatedCost(proc.estimatedCost !== undefined ? String(proc.estimatedCost) : '');
        }
      })
      .catch(() => {})
      .finally(() => setPrefilling(false));
  }, [procedureId]);

  const updateMaterial = (index: number, field: keyof MaterialEntry, value: string) => {
    setMaterials((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addMaterial = () => setMaterials((prev) => [...prev, emptyMaterial()]);
  const removeMaterial = (index: number) => {
    if (materials.length <= 1) return;
    setMaterials((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    if (!name.trim()) { setError('Name is required'); return false; }
    if (!code.trim()) { setError('Code is required'); return false; }
    return true;
  };

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setError('');
    setSubmitting(true);
    try {
      const validMaterials = materials
        .filter((m) => m.item.trim())
        .map((m) => ({ item: m.item.trim(), quantity: parseInt(m.quantity, 10) || 1 }));

      const payload = {
        name: name.trim(),
        code: code.trim(),
        category,
        requiredMaterials: validMaterials.length > 0 ? validMaterials : undefined,
        estimatedDuration: estimatedDuration ? parseInt(estimatedDuration, 10) : undefined,
        estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
      };

      if (isEditMode) {
        await inventoryApi.updateProcedure(procedureId, payload);
      } else {
        await inventoryApi.createProcedure(payload as any);
      }

      Alert.alert('Success', `Procedure ${isEditMode ? 'updated' : 'created'}.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      setError(err.message || `Failed to ${isEditMode ? 'update' : 'create'} procedure`);
    } finally {
      setSubmitting(false);
    }
  }, [name, code, category, materials, estimatedDuration, estimatedCost, isEditMode, procedureId, navigation]);

  if (prefilling) {
    return <SafeScreen><Header title="Loading..." /><Spinner fullScreen /></SafeScreen>;
  }

  return (
    <SafeScreen>
      <Header title={isEditMode ? 'Edit Procedure' : 'New Procedure'} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: s.md, paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <Card style={{ marginBottom: s.md, padding: 12, borderRadius: 12, backgroundColor: colors.errorLight }}>
            <Text variant="bodySmall" color={colors.error}>{error}</Text>
          </Card>
        ) : null}

        {/* Name */}
        <Text variant="label" style={{ marginBottom: 6 }}>Name</Text>
        <View style={[styles.inputBox, { borderColor: colors.border, borderRadius: r.md, marginBottom: s.md }]}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Procedure name"
            placeholderTextColor={colors.textTertiary}
            style={[styles.input, { color: colors.text }]}
          />
        </View>

        {/* Code */}
        <Text variant="label" style={{ marginBottom: 6 }}>Code</Text>
        <View style={[styles.inputBox, { borderColor: colors.border, borderRadius: r.md, marginBottom: s.md }]}>
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="e.g., PROC-001"
            placeholderTextColor={colors.textTertiary}
            style={[styles.input, { color: colors.text }]}
            autoCapitalize="characters"
          />
        </View>

        {/* Category */}
        <Text variant="label" style={{ marginBottom: 6 }}>Category</Text>
        <View style={[styles.chipRow, { marginBottom: s.md }]}>
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={c.charAt(0).toUpperCase() + c.slice(1)}
              selected={category === c}
              onPress={() => setCategory(c)}
              style={{ marginRight: 6, marginBottom: 6 }}
            />
          ))}
        </View>

        {/* Duration & Cost */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: s.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="label" style={{ marginBottom: 6 }}>Duration (min)</Text>
            <View style={[styles.inputBox, { borderColor: colors.border, borderRadius: r.md }]}>
              <TextInput
                value={estimatedDuration}
                onChangeText={setEstimatedDuration}
                placeholder="e.g., 45"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.text }]}
                keyboardType="numeric"
              />
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="label" style={{ marginBottom: 6 }}>Cost (INR)</Text>
            <View style={[styles.inputBox, { borderColor: colors.border, borderRadius: r.md }]}>
              <TextInput
                value={estimatedCost}
                onChangeText={setEstimatedCost}
                placeholder="e.g., 5000"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.text }]}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        {/* Required Materials */}
        <Text variant="label" style={{ marginBottom: 8 }}>Required Materials</Text>
        {materials.map((mat, index) => (
          <View key={index} style={[styles.materialRow, { marginBottom: 8 }]}>
            <View style={[styles.inputBox, { borderColor: colors.border, borderRadius: r.md, flex: 2 }]}>
              <TextInput
                value={mat.item}
                onChangeText={(val) => updateMaterial(index, 'item', val)}
                placeholder="Material name"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.text }]}
              />
            </View>
            <View style={[styles.inputBox, { borderColor: colors.border, borderRadius: r.md, flex: 1, marginLeft: 8 }]}>
              <TextInput
                value={mat.quantity}
                onChangeText={(val) => updateMaterial(index, 'quantity', val)}
                placeholder="Qty"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.text, textAlign: 'center' }]}
                keyboardType="numeric"
              />
            </View>
            {materials.length > 1 && (
              <TouchableOpacity onPress={() => removeMaterial(index)} style={{ marginLeft: 8, padding: 8 }}>
                <MaterialCommunityIcons name="close-circle-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        ))}
        <TouchableOpacity onPress={addMaterial} style={styles.addBtn}>
          <MaterialCommunityIcons name="plus-circle-outline" size={18} color={colors.primary} />
          <Text variant="label" color={colors.primary} style={{ marginLeft: 6 }}>Add Material</Text>
        </TouchableOpacity>

        {/* Submit */}
        <Button
          title={isEditMode ? 'Update Procedure' : 'Create Procedure'}
          onPress={handleSubmit}
          loading={submitting}
          fullWidth
          style={{ marginTop: s.lg, borderRadius: r.full }}
          leftIcon={
            <MaterialCommunityIcons
              name={isEditMode ? 'pencil-outline' : 'plus-circle-outline'}
              size={18}
              color={colors.textInverse}
            />
          }
        />
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  inputBox: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  input: {
    fontSize: 14,
    padding: 0,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  materialRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 8,
  },
});
