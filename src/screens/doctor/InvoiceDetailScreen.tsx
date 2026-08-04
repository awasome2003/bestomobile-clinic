import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Share, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorPatientsStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Button, Spinner, ErrorState, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { invoiceApi, Invoice, InvoiceItem } from '../../api/invoice.api';
import { formatDate } from '../../utils/date';
import { formatINR } from '../../utils/currency';

type Props = NativeStackScreenProps<DoctorPatientsStackParamList, 'InvoiceDetail'>;

const STATUS_STYLES: Record<string, { colorKey: string; label: string }> = {
  paid: { colorKey: 'success', label: 'Paid' },
  sent: { colorKey: 'info', label: 'Sent' },
  overdue: { colorKey: 'error', label: 'Overdue' },
  partially_paid: { colorKey: 'warning', label: 'Partially Paid' },
  draft: { colorKey: 'textTertiary', label: 'Draft' },
  cancelled: { colorKey: 'error', label: 'Cancelled' },
  refunded: { colorKey: 'warning', label: 'Refunded' },
};

export function InvoiceDetailScreen({ route }: Props) {
  const { colors, spacing: s, radius: r, shadows: sh } = useTheme();
  const { invoiceId } = route.params;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    invoiceApi.get(invoiceId)
      .then((res) => setInvoice(res.data))
      .catch((err: any) => setError(err.message || 'Failed to load invoice'))
      .finally(() => setLoading(false));
  }, [invoiceId]);

  const handleSharePdf = async () => {
    try {
      const pdfUrl = invoiceApi.getPdfUrl(invoiceId);
      await Share.share({
        title: `Invoice #${invoice?.invoiceNumber}`,
        message: `Invoice #${invoice?.invoiceNumber} - ${formatINR(invoice?.totalAmount || 0)}`,
        url: pdfUrl,
      });
    } catch (err: any) {
      if (err.message !== 'User did not share') {
        Alert.alert('Error', 'Failed to share invoice');
      }
    }
  };

  if (loading) {
    return <SafeScreen><Spinner fullScreen /></SafeScreen>;
  }

  if (error || !invoice) {
    return <SafeScreen><ErrorState error={error || 'Invoice not found'} /></SafeScreen>;
  }

  const statusConfig = STATUS_STYLES[invoice.status] || STATUS_STYLES.draft;
  const statusColor = (colors as any)[statusConfig.colorKey] || colors.textTertiary;
  const statusBg = (colors as any)[`${statusConfig.colorKey}Light`] || colors.backgroundSecondary;
  const remaining = invoice.totalAmount - invoice.paidAmount;

  return (
    <SafeScreen>
      <Header title="Invoice Detail" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: s.md, paddingBottom: 40 }}
      >
        {/* Invoice Header */}
        <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
          <View style={styles.headerRow}>
            <IconContainer
              icon="receipt"
              color={colors.primary}
              bgColor={colors.primaryLight}
              size="lg"
            />
            <View style={{ marginLeft: 16, flex: 1 }}>
              <Text variant="h3">#{invoice.invoiceNumber}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusBg, marginTop: 6 }]}>
                <Text variant="label" color={statusColor}>
                  {statusConfig.label}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="h2" color={colors.textPrimary}>
                {formatINR(invoice.totalAmount)}
              </Text>
              {invoice.paidAmount > 0 && invoice.paidAmount < invoice.totalAmount && (
                <Text variant="caption" color={colors.success}>
                  Paid: {formatINR(invoice.paidAmount)}
                </Text>
              )}
            </View>
          </View>
        </Card>

        {/* Patient & Date Info */}
        <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
          <DetailRow icon="account" label="Patient" value={invoice.patient?.name || '--'} colors={colors} />
          {invoice.doctor ? (
            <DetailRow icon="doctor" label="Doctor" value={invoice.doctor.name} colors={colors} />
          ) : null}
          {invoice.branch ? (
            <DetailRow icon="map-marker" label="Branch" value={invoice.branch.name} colors={colors} />
          ) : null}
          {invoice.createdAt ? (
            <DetailRow icon="calendar" label="Created" value={formatDate(invoice.createdAt)} colors={colors} />
          ) : null}
          {invoice.dueDate ? (
            <DetailRow icon="calendar-clock" label="Due Date" value={formatDate(invoice.dueDate)} colors={colors} />
          ) : null}
          {invoice.paidAt ? (
            <DetailRow icon="calendar-check" label="Paid At" value={formatDate(invoice.paidAt)} colors={colors} />
          ) : null}
          {invoice.paymentMethod ? (
            <DetailRow icon="credit-card" label="Payment Method" value={invoice.paymentMethod} colors={colors} />
          ) : null}
        </Card>

        {/* Line Items */}
        <Text variant="h4" color={colors.textPrimary} style={{ marginBottom: s.sm }}>
          Items
        </Text>
        <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
          {invoice.items.map((item, index) => (
            <View key={index}>
              <View style={styles.lineItem}>
                <View style={{ flex: 1 }}>
                  <Text variant="label" numberOfLines={2}>{item.description}</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {item.quantity} x {formatINR(item.unitPrice)}
                    {item.itemType ? ` • ${item.itemType}` : ''}
                  </Text>
                </View>
                <Text variant="label" color={colors.textPrimary}>
                  {formatINR(item.total)}
                </Text>
              </View>
              {index < invoice.items.length - 1 && (
                <View style={[styles.itemDivider, { backgroundColor: colors.borderLight }]} />
              )}
            </View>
          ))}
        </Card>

        {/* Totals */}
        <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
          <TotalRow label="Subtotal" value={formatINR(invoice.subtotal)} colors={colors} />
          {invoice.discountAmount > 0 && (
            <TotalRow label="Discount" value={`-${formatINR(invoice.discountAmount)}`} colors={colors} valueColor={colors.success} />
          )}
          {invoice.taxAmount > 0 && (
            <TotalRow label="Tax" value={formatINR(invoice.taxAmount)} colors={colors} />
          )}
          {invoice.gstDetails && (invoice.gstDetails.cgst > 0 || invoice.gstDetails.sgst > 0) && (
            <>
              <TotalRow label="  CGST" value={formatINR(invoice.gstDetails.cgst)} colors={colors} small />
              <TotalRow label="  SGST" value={formatINR(invoice.gstDetails.sgst)} colors={colors} small />
            </>
          )}
          <View style={[styles.totalDivider, { borderBottomColor: colors.border }]} />
          <View style={styles.totalRow}>
            <Text variant="h4" color={colors.textPrimary}>Total</Text>
            <Text variant="h3" color={colors.primary}>{formatINR(invoice.totalAmount)}</Text>
          </View>
          {remaining > 0 && invoice.status !== 'paid' && (
            <View style={[styles.remainingBadge, { backgroundColor: colors.warningLight }]}>
              <Text variant="label" color={colors.warning}>
                Balance Due: {formatINR(remaining)}
              </Text>
            </View>
          )}
        </Card>

        {/* Notes */}
        {invoice.notes ? (
          <Card style={{ ...sh.md, borderRadius: r.lg, marginBottom: s.md }}>
            <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 4 }}>Notes</Text>
            <Text variant="body" color={colors.textPrimary}>{invoice.notes}</Text>
          </Card>
        ) : null}

        {/* Share Button */}
        <Button
          title="Share Invoice"
          onPress={handleSharePdf}
          variant="outlined"
          fullWidth
          style={{ borderRadius: r.full }}
          leftIcon={
            <MaterialCommunityIcons name="share-variant" size={18} color={colors.primary} />
          }
        />
      </ScrollView>
    </SafeScreen>
  );
}

function DetailRow({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={styles.detailRow}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text variant="caption" color={colors.textTertiary}>{label}</Text>
        <Text variant="body" color={colors.textPrimary}>{value}</Text>
      </View>
    </View>
  );
}

function TotalRow({ label, value, colors, valueColor, small }: {
  label: string; value: string; colors: any; valueColor?: string; small?: boolean;
}) {
  return (
    <View style={styles.totalRow}>
      <Text variant={small ? 'caption' : 'body'} color={colors.textSecondary}>{label}</Text>
      <Text variant={small ? 'caption' : 'body'} color={valueColor || colors.textPrimary}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  lineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  itemDivider: {
    height: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  totalDivider: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    marginVertical: 8,
  },
  remainingBadge: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
});
