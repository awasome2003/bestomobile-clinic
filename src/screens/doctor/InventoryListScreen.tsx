import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, SearchBar, Spinner, EmptyState, ErrorState, IconContainer, Chip, TabBar } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { inventoryApi } from '../../api/inventory.api';
import type { InventoryItem } from '../../types/models';
import type { InventoryStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<InventoryStackParamList, 'InventoryList'>;

const CATEGORIES = [
  { key: '', label: 'All' },
  { key: 'consumables', label: 'Consumables' },
  { key: 'instruments', label: 'Instruments' },
  { key: 'implants', label: 'Implants' },
  { key: 'braces', label: 'Braces' },
  { key: 'surgical_kits', label: 'Surgical' },
];

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'lowStock', label: 'Low Stock' },
  { key: 'expiring', label: 'Expiring' },
];

export function InventoryListScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [tab, setTab] = useState('all');

  const fetchItems = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params: any = { limit: 50 };
      if (search) params.search = search;
      if (category) params.category = category;
      if (tab === 'lowStock') params.lowStock = true;
      if (tab === 'expiring') params.expiring = true;

      const res = await inventoryApi.listItems(params);
      setItems(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load inventory'); }
    finally { setLoading(false); }
  }, [search, category, tab]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const renderItem = ({ item }: { item: InventoryItem }) => {
    const available = item.availableStock ?? (item.currentStock - item.reservedStock);
    const isLow = available <= item.minimumThreshold;

    return (
      <Card
        style={styles.itemCard}
        onPress={() => navigation.navigate('InventoryDetail', { itemId: item._id })}
      >
        <View style={styles.itemRow}>
          <IconContainer
            icon="package-variant"
            color={isLow ? colors.error : colors.primary}
            bgColor={isLow ? colors.errorLight : colors.primaryLight}
            size="md"
          />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text variant="label" numberOfLines={1}>{item.name}</Text>
            <Text variant="caption" color={colors.textTertiary}>{item.code} | {item.category}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="label" color={isLow ? colors.error : colors.textPrimary}>{available}</Text>
            <Text variant="caption" color={colors.textTertiary}>avail.</Text>
          </View>
        </View>
        {isLow && (
          <View style={[styles.warningBanner, { backgroundColor: colors.errorLight, borderRadius: r.sm }]}>
            <MaterialCommunityIcons name="alert-circle" size={14} color={colors.error} />
            <Text variant="caption" color={colors.error} style={{ marginLeft: 6 }}>
              Low stock (threshold: {item.minimumThreshold})
            </Text>
          </View>
        )}
      </Card>
    );
  };

  return (
    <SafeScreen>
      <Header title="Inventory" />

      <View style={{ paddingHorizontal: 20 }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search items..."
        />
      </View>

      <View style={styles.chipRow}>
        {CATEGORIES.map(c => (
          <Chip
            key={c.key}
            label={c.label}
            selected={category === c.key}
            onPress={() => setCategory(c.key)}
            style={{ marginRight: 6, marginBottom: 6 }}
          />
        ))}
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        <TabBar
          tabs={TABS}
          activeTab={tab}
          onTabPress={setTab}
          variant="pill"
        />
      </View>

      {loading ? (
        <Spinner fullScreen />
      ) : error ? (
        <ErrorState error={error} onRetry={fetchItems} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, paddingTop: 12 }}
          ListEmptyComponent={<EmptyState title="No items found" message="Try adjusting your filters" />}
          refreshing={loading}
          onRefresh={fetchItems}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, paddingVertical: 8 },
  itemCard: { marginBottom: 12, padding: 18, borderRadius: 20 },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  warningBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 10, padding: 8, paddingHorizontal: 12 },
});
