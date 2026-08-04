import React, { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Alert, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { PatientProfileStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Chip, Button, StatusBadge, EmptyState, ErrorState, IconContainer } from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { portalApi } from '../../api/portal.api';
import { usePatientStore } from '../../store/patient.store';
import type { Invoice, InvoiceStatus } from '../../types/models';
import { formatDate } from '../../utils/date';
import { formatINR } from '../../utils/currency';
import { getInvoiceStatusColor } from '../../utils/status-colors';
import { stripDrPrefix } from '../../utils/doctorName';

const FILTERS: Array<{ label: string; value: InvoiceStatus | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'sent' },
  { label: 'Paid', value: 'paid' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Refunded', value: 'refunded' },
];

const STATUS_ICONS: Record<string, string> = {
  draft: 'file-document-edit-outline',
  sent: 'clock-outline',
  paid: 'check-circle-outline',
  overdue: 'alert-circle-outline',
  cancelled: 'close-circle-outline',
  refunded: 'cash-refund',
};

const PAYMENT_METHOD_ICONS: Record<string, string> = {
  cash: 'cash',
  card: 'credit-card-outline',
  upi: 'cellphone',
  netbanking: 'bank',
  wallet: 'wallet',
};

export function PaymentHistoryScreen() {
  const { colors, radius: r } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<PatientProfileStackParamList>>();
  const activePatientId = usePatientStore((st) => st.activePatientId);

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<InvoiceStatus | 'all'>('all');
  const [payingId, setPayingId] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchPayments = useCallback(async (silent = false) => {
    if (!activePatientId) {
      setError('No patient profile selected');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await portalApi.listPayments(activePatientId);
      const items = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
      setInvoices(items);
    } catch (err: any) {
      setError(err.message || 'Failed to load payments');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  useEffect(() => {
    if (!loading) {
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }
  }, [loading, fadeAnim]);

  const onRefresh = () => { setRefreshing(true); fetchPayments(true); };

  const payingRef = useRef(false);

  const handlePay = async (invoiceId: string) => {
    if (!activePatientId || payingRef.current) return;
    payingRef.current = true;
    setPayingId(invoiceId);
    try {
      // 1. Create Razorpay order via backend
      const res = await portalApi.initiatePayment(activePatientId, invoiceId);
      const payData = res.data || res;

      if (!payData.orderId) {
        Alert.alert('Error', 'Payment order could not be created');
        return;
      }

      // 2. Open Razorpay checkout
      const { openPaymentCheckout } = require('../../services/razorpay.service');
      const rzResult = await openPaymentCheckout({
        orderId: payData.orderId,
        amount: payData.amount,
        currency: payData.currency || 'INR',
        description: `Invoice ${payData.invoiceNumber || ''}`,
        prefill: {
          name: payData.patientName || '',
          email: payData.patientEmail || '',
          contact: payData.patientPhone || '',
        },
      });

      // 3. Verify payment with backend
      await portalApi.verifyInvoicePayment({
        razorpay_order_id: rzResult.razorpay_order_id,
        razorpay_payment_id: rzResult.razorpay_payment_id,
        razorpay_signature: rzResult.razorpay_signature,
        invoiceId,
        patientId: activePatientId,
      });

      Alert.alert('Payment Successful', 'Your payment has been processed.');
      fetchPayments(true);
    } catch (err: any) {
      if (err?.code === 2) {
        Alert.alert('Cancelled', 'Payment was cancelled.');
      } else {
        Alert.alert('Error', err.message || err.description || 'Payment failed');
      }
    } finally {
      setPayingId(null);
      payingRef.current = false;
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: invoices.length };
    for (const inv of invoices) {
      c[inv.status] = (c[inv.status] || 0) + 1;
    }
    return c;
  }, [invoices]);

  const filteredInvoices = filter === 'all'
    ? invoices
    : invoices.filter((inv) => inv.status === filter);

  const pendingTotal = useMemo(() => {
    return invoices
      .filter((inv) => inv.status === 'sent' || inv.status === 'overdue')
      .reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
  }, [invoices]);

  const paidTotal = useMemo(() => {
    return invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
  }, [invoices]);

  const billedTotal = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
  }, [invoices]);

  const getStatusColors = (status: string) => {
    if (status === 'paid') return { bg: colors.successLight, fg: colors.success };
    if (status === 'overdue') return { bg: colors.errorLight, fg: colors.error };
    if (status === 'cancelled') return { bg: colors.backgroundTertiary, fg: colors.textTertiary };
    if (status === 'refunded') return { bg: colors.infoLight, fg: colors.info };
    return { bg: colors.warningLight, fg: colors.warning };
  };

  const renderItem = ({ item }: { item: Invoice }) => {
    const canPay = item.status === 'sent' || item.status === 'overdue';
    const isOverdue = item.status === 'overdue';
    const sc = getStatusColors(item.status);

    const items = (item as any).items as Array<{ description: string }> | undefined;
    const itemsPreview = items?.slice(0, 2).map(i => i.description).join(', ') || '';
    const moreItems = (items?.length || 0) > 2 ? ` +${(items?.length || 0) - 2} more` : '';

    const paymentMethod = (item as any).paymentMethod as string | undefined;
    const methodIcon = paymentMethod ? PAYMENT_METHOD_ICONS[paymentMethod.toLowerCase()] || 'cash' : null;

    let daysOverdue = 0;
    if (isOverdue && item.dueDate) {
      daysOverdue = Math.max(0, Math.ceil((Date.now() - new Date(item.dueDate).getTime()) / (24 * 60 * 60 * 1000)));
    }

    return (
      <Card style={{
        ...styles.card,
        ...(isOverdue ? { backgroundColor: colors.errorLight } : {}),
      }}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <IconContainer
              icon={STATUS_ICONS[item.status] || 'circle'}
              color={sc.fg}
              bgColor={sc.bg}
              size="md"
            />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text variant="caption" color={colors.textTertiary}>{item.invoiceNumber}</Text>
              {item.doctor && (
                <Text variant="label" color={colors.textPrimary}>Dr. {stripDrPrefix(item.doctor.name)}</Text>
              )}
            </View>
          </View>
          <StatusBadge status={item.status} colorKey={getInvoiceStatusColor(item.status)} />
        </View>

        {itemsPreview && (
          <View style={[styles.itemsPreview, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md }]}>
            <MaterialCommunityIcons name="format-list-bulleted" size={14} color={colors.textTertiary} />
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginLeft: 6, flex: 1 }}>
              {itemsPreview}{moreItems}
            </Text>
          </View>
        )}

        <View style={styles.cardFooter}>
          <View>
            <Text variant="h1" color={isOverdue ? colors.error : colors.primary}>
              {formatINR(item.totalAmount)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              {item.dueDate && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons
                    name="clock-alert-outline"
                    size={13}
                    color={isOverdue ? colors.error : colors.textTertiary}
                  />
                  <Text
                    variant="caption"
                    color={isOverdue ? colors.error : colors.textTertiary}
                    style={{ marginLeft: 4 }}
                  >
                    Due: {formatDate(item.dueDate)}
                  </Text>
                </View>
              )}
              {isOverdue && daysOverdue > 0 && (
                <View style={[styles.overdueBadge, { backgroundColor: colors.error, borderRadius: r.full }]}>
                  <Text variant="caption" color="#fff">{daysOverdue}d overdue</Text>
                </View>
              )}
              {item.status === 'paid' && methodIcon && (
                <View style={[styles.methodBadge, { backgroundColor: colors.successLight, borderRadius: r.full }]}>
                  <MaterialCommunityIcons name={methodIcon} size={13} color={colors.success} />
                  <Text variant="caption" color={colors.success} style={{ marginLeft: 4 }}>{paymentMethod}</Text>
                </View>
              )}
            </View>
          </View>
          {canPay && (
            <Button
              title="Pay Now"
              size="sm"
              onPress={() => handlePay(item._id)}
              loading={payingId === item._id}
              style={{ borderRadius: r.full }}
              leftIcon={<MaterialCommunityIcons name="credit-card-fast-outline" size={16} color={colors.textInverse} />}
            />
          )}
        </View>
      </Card>
    );
  };

  return (
    <SafeScreen noPadding>
      <GradientHeader height={170}>
        <View style={styles.headerContent}>
          <Text variant="h2" color="#fff">Payments</Text>
          {pendingTotal > 0 ? (
            <View style={{ marginTop: 4 }}>
              <Text variant="caption" color="rgba(255,255,255,0.7)">Pending Balance</Text>
              <Text variant="h1" color="#fff">{formatINR(pendingTotal)}</Text>
            </View>
          ) : (
            <Text variant="body" color="rgba(255,255,255,0.7)" style={{ marginTop: 4 }}>All settled</Text>
          )}
          <View style={styles.headerMiniStats}>
            <View style={styles.miniStat}>
              <Text variant="labelSmall" color="#fff">{formatINR(billedTotal)}</Text>
              <Text variant="caption" color="rgba(255,255,255,0.6)">Billed</Text>
            </View>
            <View style={[styles.miniStatDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.miniStat}>
              <Text variant="labelSmall" color="#fff">{formatINR(paidTotal)}</Text>
              <Text variant="caption" color="rgba(255,255,255,0.6)">Paid</Text>
            </View>
            <View style={[styles.miniStatDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.miniStat}>
              <Text variant="labelSmall" color="#fff">{formatINR(pendingTotal)}</Text>
              <Text variant="caption" color="rgba(255,255,255,0.6)">Outstanding</Text>
            </View>
          </View>
        </View>
      </GradientHeader>

      <View style={styles.filterRow}>
        {FILTERS.map(f => {
          const count = f.value === 'all' ? counts.all : (counts[f.value] || 0);
          return (
            <Chip
              key={f.value}
              label={`${f.label} (${count})`}
              selected={filter === f.value}
              onPress={() => setFilter(f.value)}
            />
          );
        })}
      </View>

      {loading ? (
        <ListSkeleton count={4} showFilters={false} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchPayments()} />
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <FlatList
            data={filteredInvoices}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={filteredInvoices.length === 0 ? { flex: 1, paddingHorizontal: 20 } : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
            ListEmptyComponent={
              <EmptyState
                title="No invoices"
                description={filter !== 'all' ? `No ${FILTERS.find(f => f.value === filter)?.label.toLowerCase()} invoices.` : 'Your payment history will appear here.'}
              />
            }
            ListHeaderComponent={
              invoices.length > 0 ? (
                <Card
                  onPress={() => navigation.navigate('FinancialSummary')}
                  style={{ ...styles.summaryBanner, borderRadius: r.lg }}
                >
                  <View style={styles.summaryRow}>
                    <MaterialCommunityIcons name="chart-pie" size={20} color={colors.primary} />
                    <Text variant="label" color={colors.primary} style={{ marginLeft: 8, flex: 1 }}>
                      View Financial Summary
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
                  </View>
                </Card>
              ) : null
            }
          />
        </Animated.View>
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerMiniStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  miniStat: {
    flex: 1,
    alignItems: 'center',
  },
  miniStatDivider: {
    width: 1,
    height: 24,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  card: {
    marginBottom: 14,
    padding: 20,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemsPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginTop: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  overdueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  methodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  summaryBanner: {
    padding: 14,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
