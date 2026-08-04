import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { Text, Card, SearchBar, Spinner, EmptyState, ErrorState, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { inventoryApi } from '../../../api/inventory.api';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;
const TABS = ['all', 'lowStock', 'expiring'] as const;
type Tab = typeof TABS[number];

export function InventoryListScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [tempTab, setTempTab] = useState<Tab>('all');
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async (q: string, t: Tab) => {
    try {
      setError('');
      const params: any = { search: q };
      if (t === 'lowStock') params.lowStock = true;
      if (t === 'expiring') params.expiring = true;
      const res = await inventoryApi.listItems(params);
      setItems(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load'); }
  }, []);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setLoading(true); fetch(search, tab).finally(() => setLoading(false)); }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, tab, fetch]);

  const onRefresh = useCallback(async () => { setRefreshing(true); await fetch(search, tab); setRefreshing(false); }, [search, tab, fetch]);

  const activeFilters = tab !== 'all' ? [{ key: 'tab', label: tab === 'lowStock' ? 'Low Stock' : 'Expiring Soon' }] : [];

  const renderItem = ({ item }: { item: any }) => {
    const isLow = item.availableStock <= (item.minimumStock || 5);
    return (
      <Card onPress={() => navigation.navigate('InventoryDetail', { itemId: item._id })} style={{ marginBottom: 8, marginHorizontal: 16 }}>
        <View style={styles.row}>
          <IconContainer icon="package-variant-closed" color={isLow ? colors.error : colors.primary} bgColor={isLow ? colors.errorLight : colors.primaryLight} size="md" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="body" style={{ fontWeight: '600' }}>{item.name}</Text>
            <Text variant="caption" color={colors.textTertiary}>{item.category}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Text variant="caption" color={isLow ? colors.error : colors.success} style={{ fontWeight: '600' }}>
                Stock: {item.availableStock}
              </Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
        </View>
      </Card>
    );
  };

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Inventory" showBack rightActions={
        <TouchableOpacity onPress={() => { setTempTab(tab); setFilterOpen(true); }} style={styles.btn}>
          <MaterialCommunityIcons name="filter-variant" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      } />
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search inventory..." />
      </View>
      <FilterChipBar filters={activeFilters} onRemove={() => setTab('all')} />
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={() => fetch(search, tab)} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={items} keyExtractor={(i) => i._id} renderItem={renderItem}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={items.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="No Items" description={search ? `No results for "${search}"` : 'Inventory is empty'} />}
        />
      )}
      <FilterSheet isOpen={filterOpen} onClose={() => setFilterOpen(false)} title="Filter Inventory" onApply={() => setTab(tempTab)} onReset={() => { setTempTab('all'); setTab('all'); }}>
        <Text variant="label" style={{ marginBottom: 8 }}>View</Text>
        <View style={styles.chipRow}>
          {[{ key: 'all', label: 'All Items' }, { key: 'lowStock', label: 'Low Stock' }, { key: 'expiring', label: 'Expiring Soon' }].map((t) => (
            <TouchableOpacity key={t.key} onPress={() => setTempTab(t.key as Tab)} style={[styles.optionChip, { backgroundColor: tempTab === t.key ? colors.primary : colors.surface, borderColor: tempTab === t.key ? colors.primary : colors.border }]}>
              <Text variant="caption" color={tempTab === t.key ? '#fff' : colors.textPrimary}>{t.label}</Text>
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
