import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Header } from '../../components/layout/Header';
import { Text, Card, Button, Spinner, ErrorState, IconContainer } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { inventoryApi } from '../../api/inventory.api';
import type { ProcedureTemplate, AvailabilityCheck, AvailabilityItem } from '../../types/models';
import type { DoctorScheduleStackParamList } from '../../types/navigation';

type RouteType = RouteProp<DoctorScheduleStackParamList, 'ProcedureAvailability'>;

export function ProcedureAvailabilityScreen() {
  const { colors, radius: r } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation();
  const { procedureId, appointmentId } = route.params;
  const userBranch = useAuthStore(s => s.user?.branch);

  const [procedure, setProcedure] = useState<ProcedureTemplate | null>(null);
  const [availability, setAvailability] = useState<AvailabilityCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [reserved, setReserved] = useState(false);
  const [error, setError] = useState('');

  const fetchProcedure = useCallback(async () => {
    try {
      setError('');
      const res = await inventoryApi.listProcedures({ limit: 100 });
      const found = res.data.find((p: ProcedureTemplate) => p._id === procedureId);
      if (found) setProcedure(found);
      else setError('Procedure not found');
    } catch (err: any) { setError(err.message || 'Failed to load procedure'); }
  }, [procedureId]);

  useEffect(() => {
    setLoading(true);
    fetchProcedure().finally(() => setLoading(false));
  }, [fetchProcedure]);

  const handleCheckAvailability = async (branchId: string) => {
    setChecking(true);
    try {
      const res = await inventoryApi.checkAvailability(procedureId, branchId);
      setAvailability(res.data);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to check availability');
    } finally { setChecking(false); }
  };

  const handleReserve = async () => {
    if (!appointmentId || !userBranch) return;
    setReserving(true);
    try {
      await inventoryApi.createReservation({
        appointmentId,
        procedureId,
        branch: userBranch,
      });
      setReserved(true);
      Alert.alert('Reserved', 'Materials have been reserved for this appointment.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reserve materials');
    } finally { setReserving(false); }
  };

  if (loading) return <SafeScreen><Header title="Procedure" /><Spinner fullScreen /></SafeScreen>;
  if (error || !procedure) return <SafeScreen><Header title="Procedure" /><ErrorState error={error || 'Not found'} onRetry={fetchProcedure} /></SafeScreen>;

  return (
    <SafeScreen>
      <Header title="Procedure Availability" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
        {/* Procedure Info */}
        <Card style={styles.card}>
          <Text variant="h3">{procedure.name}</Text>
          <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 4 }}>
            {procedure.code} | {procedure.category}
          </Text>
          {procedure.description && (
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: 8 }}>
              {procedure.description}
            </Text>
          )}
          {procedure.estimatedDuration && (
            <View style={[styles.infoRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginTop: 12 }]}>
              <Text variant="bodySmall" color={colors.textSecondary}>Duration</Text>
              <Text variant="label">{procedure.estimatedDuration} minutes</Text>
            </View>
          )}
        </Card>

        {/* Required Materials */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <IconContainer icon="package-variant" color={colors.primary} bgColor={colors.primaryLight} size="sm" />
            <Text variant="h4" style={{ marginLeft: 12 }}>Required Materials</Text>
          </View>
          {procedure.requiredMaterials.map((mat, i) => (
            <View
              key={i}
              style={[styles.materialRow, { backgroundColor: colors.backgroundSecondary, borderRadius: r.md, marginBottom: 8 }]}
            >
              <View style={{ flex: 1 }}>
                <Text variant="label">{mat.itemName || 'Item'}</Text>
                {mat.isOptional && (
                  <Text variant="caption" color={colors.textTertiary}>Optional</Text>
                )}
              </View>
              <Text variant="label">x{mat.quantity}</Text>
            </View>
          ))}
        </Card>

        {/* Check Availability Button */}
        {!availability && (
          <Button
            title="Check Availability"
            onPress={() => {
              if (!userBranch) {
                Alert.alert('No Branch', 'Your account has no branch assigned. Please contact admin.');
                return;
              }
              handleCheckAvailability(userBranch);
            }}
            loading={checking}
            leftIcon={<MaterialCommunityIcons name="magnify" size={18} color="#fff" />}
          />
        )}

        {/* Availability Results */}
        {availability && (
          <Card style={{ ...styles.card, borderTopWidth: 4, borderTopColor: availability.ready ? colors.success : colors.error }}>
            <View style={[styles.readyBanner, {
              backgroundColor: availability.ready ? colors.successLight : colors.errorLight,
              borderRadius: r.md,
            }]}>
              <MaterialCommunityIcons
                name={availability.ready ? 'check-circle' : 'close-circle'}
                size={24}
                color={availability.ready ? colors.success : colors.error}
              />
              <Text variant="h4" color={availability.ready ? colors.success : colors.error} style={{ marginLeft: 10 }}>
                {availability.ready ? 'READY' : 'NOT READY'}
              </Text>
            </View>

            {/* Per-item status */}
            {availability.items.map((ai: AvailabilityItem, i: number) => (
              <View
                key={i}
                style={[styles.materialRow, {
                  backgroundColor: ai.sufficient ? colors.successLight : colors.errorLight,
                  borderRadius: r.md,
                  marginTop: 8,
                }]}
              >
                <View style={{ flex: 1 }}>
                  <Text variant="label">{ai.itemName}</Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    Need: {ai.required} | Available: {ai.available}
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name={ai.sufficient ? 'check-circle' : 'close-circle'}
                  size={20}
                  color={ai.sufficient ? colors.success : colors.error}
                />
              </View>
            ))}

            {/* Reserve button — shown when ready + appointment context */}
            {availability.ready && appointmentId && !reserved && (
              <Button
                title="Reserve Materials"
                onPress={handleReserve}
                loading={reserving}
                style={{ marginTop: 16 }}
                leftIcon={<MaterialCommunityIcons name="package-variant-closed" size={18} color="#fff" />}
              />
            )}
            {reserved && (
              <View style={[styles.readyBanner, {
                backgroundColor: colors.successLight,
                borderRadius: r.md,
                marginTop: 16,
              }]}>
                <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} />
                <Text variant="label" color={colors.success} style={{ marginLeft: 8 }}>
                  Materials Reserved
                </Text>
              </View>
            )}

            {/* Check again */}
            <Button
              title="Check Again"
              variant="outline"
              onPress={() => setAvailability(null)}
              style={{ marginTop: 12 }}
            />
          </Card>
        )}
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, padding: 20, borderRadius: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  materialRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  readyBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, marginBottom: 8 },
});
