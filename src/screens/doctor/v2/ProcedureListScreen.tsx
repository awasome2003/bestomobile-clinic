import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { FilterSheet } from '../../../components/ui/FilterSheet';
import { FilterChipBar } from '../../../components/ui/FilterChipBar';
import { Text, Card, Spinner, EmptyState, ErrorState, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { inventoryApi } from '../../../api/inventory.api';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;
const CATEGORIES = ['all', 'surgery', 'orthodontic', 'prosthetic', 'endodontic', 'periodontic', 'cosmetic', 'other'] as const;

export function ProcedureListScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const [procedures, setProcedures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [tempCategory, setTempCategory] = useState('all');
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async () => {
    try {
      setError('');
      const params: any = {};
      if (category !== 'all') params.category = category;
      const res = await inventoryApi.listProcedures(params);
      setProcedures(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load'); }
  }, [category]);

  useEffect(() => { setLoading(true); fetch().finally(() => setLoading(false)); }, [fetch]);
  const onRefresh = useCallback(async () => { setRefreshing(true); await fetch(); setRefreshing(false); }, [fetch]);

  const activeFilters = category !== 'all' ? [{ key: 'category', label: `Category: ${category}` }] : [];

  const renderItem = ({ item }: { item: any }) => (
    <Card onPress={() => navigation.navigate('ProcedureAvailability', { procedureId: item._id })} style={{ marginBottom: 8, marginHorizontal: 16 }}>
      <View style={styles.row}>
        <IconContainer icon="medical-bag" color={colors.primary} bgColor={colors.primaryLight} size="md" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="body" style={{ fontWeight: '600' }}>{item.name}</Text>
          <Text variant="caption" color={colors.textTertiary}>{item.code} — {item.category}</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            {item.estimatedDuration && <Text variant="caption" color={colors.info}>{item.estimatedDuration}min</Text>}
            {item.requiredMaterials?.length > 0 && <Text variant="caption" color={colors.warning}>{item.requiredMaterials.length} materials</Text>}
          </View>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('ProcedureForm', { procedureId: item._id })} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Procedures" showBack rightActions={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => { setTempCategory(category); setFilterOpen(true); }} style={styles.btn}>
            <MaterialCommunityIcons name="filter-variant" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('ProcedureForm', {})} style={styles.btn}>
            <MaterialCommunityIcons name="plus" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      } />
      <FilterChipBar filters={activeFilters} onRemove={() => setCategory('all')} />
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={fetch} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={procedures} keyExtractor={(i) => i._id} renderItem={renderItem}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={procedures.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="No Procedures" description="No procedures found" />}
        />
      )}
      <FilterSheet isOpen={filterOpen} onClose={() => setFilterOpen(false)} title="Filter Procedures" onApply={() => setCategory(tempCategory)} onReset={() => { setTempCategory('all'); setCategory('all'); }}>
        <Text variant="label" style={{ marginBottom: 8 }}>Category</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity key={c} onPress={() => setTempCategory(c)} style={[styles.optionChip, { backgroundColor: tempCategory === c ? colors.primary : colors.surface, borderColor: tempCategory === c ? colors.primary : colors.border }]}>
              <Text variant="caption" color={tempCategory === c ? '#fff' : colors.textPrimary} style={{ textTransform: 'capitalize' }}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </FilterSheet>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
});
