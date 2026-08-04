import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Button, Spinner, ErrorState, IconContainer, SectionTitle } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { inventoryApi } from '../../api/inventory.api';
import type { InventoryItem, InventoryTransaction } from '../../types/models';
import type { InventoryStackParamList } from '../../types/navigation';
import { formatDate, formatDateTime } from '../../utils/date';

type RouteType = RouteProp<InventoryStackParamList, 'InventoryDetail'>;
type Nav = NativeStackNavigationProp<InventoryStackParamList, 'InventoryDetail'>;

const TRANSACTION_ICONS: Record<string, { icon: string; color: string }> = {
  stock_in: { icon: 'arrow-down-circle', color: 'success' },
  stock_out: { icon: 'arrow-up-circle', color: 'error' },
  reserved: { icon: 'lock', color: 'warning' },
  released: { icon: 'lock-open', color: 'info' },
  adjustment: { icon: 'pencil-circle', color: 'primary' },
  expired: { icon: 'calendar-remove', color: 'error' },
  damaged: { icon: 'alert-circle', color: 'error' },
};

export function InventoryDetailScreen() {
  const { colors, spacing: s, radius: r } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<Nav>();
  const { itemId } = route.params;

  const [item, setItem] = useState<InventoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetch();
    setRefreshing(false);
  }, [fetch]);

  if (loading) return <SafeScreen><Header title="Item Details" /><Spinner fullScreen /></SafeScreen>;
  if (error || !item) return <SafeScreen><Header title="Item Details" /><ErrorState error={error || 'Item not found'} onRetry={fetch} /></SafeScreen>;

  const available = item.availableStock ?? (item.currentStock - item.reservedStock);
  const isLow = available <= item.minimumThreshold;

  return (
    <SafeScreen>
      <Header title="Item Details" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingHorizontal: s.md, paddingBottom: 100 }}
      >
        {/* Item Info */}
        <Card style={{ ...styles.card, borderTopWidth: 4, borderTopColor: isLow ? colors.error : colors.primary }}>
          <Text variant="h3">{item.name}</Text>
          <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 4 }}>{item.code} | {item.category}</Text>
          {item.description && <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8 }}>{item.description}</Text>}
          <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 16 }]}>
            <Text variant="bodySmall" color={colors.textSecondary}>Unit</Text>
            <Text variant="label">{item.unit}</Text>
          </View>
          {item.costPerUnit !== undefined && (
            <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
              <Text variant="bodySmall" color={colors.textSecondary}>Cost</Text>
              <Text variant="label">{item.currency} {item.costPerUnit}</Text>
            </View>
          )}
          {item.branch && (
            <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
              <Text variant="bodySmall" color={colors.textSecondary}>Branch</Text>
              <Text variant="label">{item.branch.name}</Text>
            </View>
          )}
        </Card>

        {/* Stock Card */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="package-variant" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Stock</Text>
          </View>
          <View style={styles.stockGrid}>
            <View style={[styles.stockItem, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <Text variant="h3">{item.currentStock}</Text>
              <Text variant="caption" color={colors.textTertiary}>Current</Text>
            </View>
            <View style={[styles.stockItem, { backgroundColor: colors.warningLight, borderRadius: r.md }]}>
              <Text variant="h3" color={colors.warning}>{item.reservedStock}</Text>
              <Text variant="caption" color={colors.warning}>Reserved</Text>
            </View>
            <View style={[styles.stockItem, { backgroundColor: isLow ? colors.errorLight : colors.successLight, borderRadius: r.md }]}>
              <Text variant="h3" color={isLow ? colors.error : colors.success}>{available}</Text>
              <Text variant="caption" color={isLow ? colors.error : colors.success}>Available</Text>
            </View>
          </View>
          {isLow && (
            <View style={[styles.warningBanner, { backgroundColor: colors.errorLight, borderRadius: r.sm }]}>
              <MaterialCommunityIcons name="alert-circle" size={14} color={colors.error} />
              <Text variant="caption" color={colors.error} style={{ marginLeft: 6 }}>
                Below minimum threshold ({item.minimumThreshold})
              </Text>
            </View>
          )}
          <Button
            title="Restock"
            onPress={() => navigation.navigate('InventoryRestock', { itemId: item._id })}
            style={{ marginTop: 16 }}
            leftIcon={<MaterialCommunityIcons name="plus-circle" size={18} color="#fff" />}
          />
        </Card>

        {/* Expiry */}
        {item.expiryDate && (
          <Card style={styles.card}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="calendar-clock" color={colors.warning} bgColor={colors.warningLight} size="sm" />
              <Text variant="h4" style={{ marginLeft: 12 }}>Expiry</Text>
            </View>
            <Text variant="label">{formatDate(item.expiryDate)}</Text>
          </Card>
        )}

        {/* Supplier */}
        {item.supplier?.name && (
          <Card style={styles.card}>
            <View style={styles.sectionHeader}>
              <IconContainer icon="truck-delivery" color={colors.info} bgColor={colors.infoLight} size="sm" />
              <Text variant="h4" style={{ marginLeft: 12 }}>Supplier</Text>
            </View>
            <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
              <Text variant="bodySmall" color={colors.textSecondary}>Name</Text>
              <Text variant="label">{item.supplier.name}</Text>
            </View>
            {item.supplier.contactPhone && (
              <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
                <Text variant="bodySmall" color={colors.textSecondary}>Phone</Text>
                <Text variant="label">{item.supplier.contactPhone}</Text>
              </View>
            )}
            {item.supplier.contactEmail && (
              <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
                <Text variant="bodySmall" color={colors.textSecondary}>Email</Text>
                <Text variant="label">{item.supplier.contactEmail}</Text>
              </View>
            )}
            {item.supplier.leadTimeDays !== undefined && (
              <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 8 }]}>
                <Text variant="bodySmall" color={colors.textSecondary}>Lead Time</Text>
                <Text variant="label">{item.supplier.leadTimeDays} days</Text>
              </View>
            )}
          </Card>
        )}

        {/* Recent Transactions */}
        {item.recentTransactions && item.recentTransactions.length > 0 && (
          <View>
            <SectionTitle title="Recent Transactions" />
            {item.recentTransactions.map((tx: InventoryTransaction) => {
              const cfg = TRANSACTION_ICONS[tx.type] || { icon: 'circle', color: 'textTertiary' };
              return (
                <Card key={tx._id} variant="outlined" style={{ marginBottom: 8 }}>
                  <View style={styles.txRow}>
                    <IconContainer
                      icon={cfg.icon}
                      color={(colors as any)[cfg.color]}
                      bgColor={(colors as any)[cfg.color + 'Light'] || colors.backgroundTertiary}
                      size="sm"
                    />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text variant="label">{tx.type.replace('_', ' ')} ({tx.quantity})</Text>
                      <Text variant="caption" color={colors.textTertiary}>
                        {tx.previousStock} → {tx.newStock} | {formatDateTime(tx.createdAt)}
                      </Text>
                      {tx.reason && <Text variant="caption" color={colors.textTertiary}>{tx.reason}</Text>}
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, padding: 20, borderRadius: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  stockGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  stockItem: { flex: 1, alignItems: 'center', padding: 14 },
  warningBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 12, padding: 8, paddingHorizontal: 12 },
  txRow: { flexDirection: 'row', alignItems: 'center' },
});
