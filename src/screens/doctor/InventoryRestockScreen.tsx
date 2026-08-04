import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Button, TextInput, Spinner, ErrorState, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { inventoryApi } from '../../api/inventory.api';
import type { InventoryItem } from '../../types/models';
import type { InventoryStackParamList } from '../../types/navigation';

type RouteType = RouteProp<InventoryStackParamList, 'InventoryRestock'>;

export function InventoryRestockScreen() {
  const { colors, radius: r } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const { itemId } = route.params;

  const [item, setItem] = useState<InventoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetch = useCallback(async () => {
    try {
      setError('');
      const res = await inventoryApi.getItem(itemId);
      setItem(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load item'); }
  }, [itemId]);

  useEffect(() => {
    setLoading(true);
    fetch().finally(() => setLoading(false));
  }, [fetch]);

  const handleSubmit = async () => {
    const qty = parseInt(quantity, 10);
    if (!qty || qty < 1) {
      Alert.alert('Invalid', 'Enter a valid quantity (at least 1)');
      return;
    }
    setSubmitting(true);
    try {
      await inventoryApi.restockItem(itemId, { quantity: qty, reason: reason || undefined });
      Alert.alert('Success', `Added ${qty} units to stock`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to restock');
    } finally { setSubmitting(false); }
  };

  if (loading) return <SafeScreen><Header title="Restock" /><Spinner fullScreen /></SafeScreen>;
  if (error || !item) return <SafeScreen><Header title="Restock" /><ErrorState error={error || 'Item not found'} onRetry={fetch} /></SafeScreen>;

  return (
    <SafeScreen>
      <Header title="Restock" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
        {/* Current stock info */}
        <Card style={styles.card}>
          <View style={styles.headerRow}>
            <IconContainer icon="package-variant" color={colors.primary} bgColor={colors.primaryLight} size="md" />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text variant="h4">{item.name}</Text>
              <Text variant="caption" color={colors.textTertiary}>{item.code}</Text>
            </View>
          </View>
          <View style={[styles.stockRow, { marginTop: 16 }]}>
            <View style={[styles.stockItem, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <Text variant="h3">{item.currentStock}</Text>
              <Text variant="caption" color={colors.textTertiary}>Current</Text>
            </View>
            <View style={[styles.stockItem, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <Text variant="h3">{item.reservedStock}</Text>
              <Text variant="caption" color={colors.textTertiary}>Reserved</Text>
            </View>
          </View>
        </Card>

        {/* Restock form */}
        <Card style={styles.card}>
          <Text variant="h4" style={{ marginBottom: 16 }}>Add Stock</Text>
          <TextInput
            label="Quantity"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="number-pad"
            placeholder="Enter quantity to add"
          />
          <View style={{ height: 12 }} />
          <TextInput
            label="Reason (optional)"
            value={reason}
            onChangeText={setReason}
            placeholder="e.g. Supplier delivery"
            multiline
          />
          <Button
            title="Confirm Restock"
            onPress={handleSubmit}
            loading={submitting}
            style={{ marginTop: 20 }}
            leftIcon={<MaterialCommunityIcons name="plus-circle" size={18} color="#fff" />}
          />
        </Card>
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, padding: 20, borderRadius: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  stockRow: { flexDirection: 'row', gap: 12 },
  stockItem: { flex: 1, alignItems: 'center', padding: 14 },
});
