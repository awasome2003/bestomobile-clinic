import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, Avatar, StatusBadge, IconContainer } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { ConsultationRoom } from '../../types/models';
import { stripDrPrefix } from '../../utils/doctorName';

interface Props {
  room: ConsultationRoom | null;
  onClose: () => void;
}

const ROOM_TYPE_ICONS: Record<string, string> = {
  consultation: 'stethoscope',
  procedure: 'medical-bag',
  emergency: 'ambulance',
  general: 'door-open',
};

const STATUS_COLOR_KEY: Record<string, string> = {
  available: 'success',
  occupied: 'info',
  cleaning: 'warning',
  maintenance: 'error',
  reserved: 'info',
};

function getTimerColor(minutes: number, colors: any) {
  if (minutes >= 45) return colors.error;
  if (minutes >= 25) return colors.warning;
  return colors.success;
}

function formatElapsed(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function RoomDetailSheet({ room, onClose }: Props) {
  const { colors, radius: r } = useTheme();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['55%'], []);

  // Keep last non-null room for display during close animation
  const [displayRoom, setDisplayRoom] = useState<ConsultationRoom | null>(null);
  useEffect(() => {
    if (room) setDisplayRoom(room);
  }, [room]);

  // Live elapsed timer
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  useEffect(() => {
    const r = displayRoom;
    if (!r || r.status !== 'occupied' || !r.occupiedSince) {
      setElapsedMinutes(0);
      return;
    }
    const calc = () => {
      const diff = Date.now() - new Date(r.occupiedSince!).getTime();
      setElapsedMinutes(Math.max(0, Math.floor(diff / 60000)));
    };
    calc();
    const timer = setInterval(calc, 60000);
    return () => clearInterval(timer);
  }, [displayRoom?.occupiedSince, displayRoom?.status]);

  // Open/close based on room prop
  useEffect(() => {
    if (room) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.close();
    }
  }, [room]);

  const handleSheetChange = useCallback((index: number) => {
    if (index === -1) onClose();
  }, [onClose]);

  const renderBackdrop = useCallback(
    (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />,
    [],
  );

  // Always render the BottomSheet — use displayRoom for content
  const shown = displayRoom;
  const typeIcon = shown ? (ROOM_TYPE_ICONS[shown.type] || 'door') : 'door';
  const timerColor = shown?.status === 'occupied' ? getTimerColor(elapsedMinutes, colors) : colors.textTertiary;

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      onChange={handleSheetChange}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{ backgroundColor: colors.border, width: 40 }}
      backgroundStyle={{ backgroundColor: colors.cardBackground, borderRadius: r.xxl }}
    >
      <BottomSheetView style={styles.content}>
        {shown ? (
          <>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <IconContainer icon={typeIcon} color={colors.primary} bgColor={colors.primaryLight} size="md" />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text variant="h3" color={colors.textPrimary}>{shown.name}</Text>
                  <Text variant="caption" color={colors.textTertiary}>{shown.code}</Text>
                </View>
              </View>
              <StatusBadge status={shown.status} colorKey={STATUS_COLOR_KEY[shown.status]} />
            </View>

            {/* Info rows */}
            <View style={[styles.infoCard, { backgroundColor: colors.surface, borderRadius: r.md }]}>
              <InfoRow icon="layers-outline" label="Type" value={shown.type} colors={colors} />
              {shown.floor ? <InfoRow icon="office-building-outline" label="Floor" value={shown.floor} colors={colors} /> : null}
              <InfoRow icon="source-branch" label="Branch" value={shown.branch?.name || '—'} colors={colors} />
            </View>

            {/* Occupants section */}
            {shown.status === 'occupied' && (shown.currentDoctor || shown.currentPatient) ? (
              <View style={{ marginTop: 16 }}>
                <Text variant="label" color={colors.textSecondary} style={{ marginBottom: 10 }}>Current Session</Text>

                <View style={[styles.occupantCard, { backgroundColor: colors.surface, borderRadius: r.md }]}>
                  {shown.currentDoctor ? (
                    <View style={styles.occupantRow}>
                      <Avatar name={shown.currentDoctor.name} size="md" />
                      <View style={{ marginLeft: 12, flex: 1 }}>
                        <Text variant="body" color={colors.textPrimary}>Dr. {stripDrPrefix(shown.currentDoctor.name)}</Text>
                        {shown.currentDoctor.specialization ? (
                          <Text variant="caption" color={colors.textTertiary}>{shown.currentDoctor.specialization}</Text>
                        ) : null}
                      </View>
                      <MaterialCommunityIcons name="doctor" size={20} color={colors.primary} />
                    </View>
                  ) : null}

                  {shown.currentDoctor && shown.currentPatient ? (
                    <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />
                  ) : null}

                  {shown.currentPatient ? (
                    <View style={styles.occupantRow}>
                      <Avatar name={shown.currentPatient.name} size="md" />
                      <View style={{ marginLeft: 12, flex: 1 }}>
                        <Text variant="body" color={colors.textPrimary}>{shown.currentPatient.name}</Text>
                        {shown.currentPatient.patientId ? (
                          <Text variant="caption" color={colors.textTertiary}>ID: {shown.currentPatient.patientId}</Text>
                        ) : null}
                      </View>
                      <MaterialCommunityIcons name="account" size={20} color={colors.info} />
                    </View>
                  ) : null}
                </View>

                {/* Timer */}
                <View style={[styles.timerCard, { backgroundColor: colors.surface, borderRadius: r.md }]}>
                  <MaterialCommunityIcons name="timer-outline" size={20} color={timerColor} />
                  <Text variant="body" color={timerColor} style={{ marginLeft: 8, fontWeight: '600' }}>
                    {formatElapsed(elapsedMinutes)}
                  </Text>
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 8 }}>
                    consultation duration
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Empty room message */}
            {shown.status === 'available' ? (
              <View style={[styles.emptyMsg, { backgroundColor: colors.successLight, borderRadius: r.md }]}>
                <MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.success} />
                <Text variant="body" color={colors.success} style={{ marginLeft: 8 }}>Room is available</Text>
              </View>
            ) : null}

            {shown.status === 'cleaning' ? (
              <View style={[styles.emptyMsg, { backgroundColor: colors.warningLight, borderRadius: r.md }]}>
                <MaterialCommunityIcons name="broom" size={20} color={colors.warning} />
                <Text variant="body" color={colors.warning} style={{ marginLeft: 8 }}>Being cleaned</Text>
              </View>
            ) : null}

            {shown.status === 'maintenance' ? (
              <View style={[styles.emptyMsg, { backgroundColor: colors.errorLight, borderRadius: r.md }]}>
                <MaterialCommunityIcons name="wrench" size={20} color={colors.error} />
                <Text variant="body" color={colors.error} style={{ marginLeft: 8 }}>Under maintenance</Text>
              </View>
            ) : null}
          </>
        ) : null}
      </BottomSheetView>
    </BottomSheet>
  );
}

function InfoRow({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={styles.infoRow}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} />
      <Text variant="bodySmall" color={colors.textTertiary} style={{ marginLeft: 8, width: 60 }}>{label}</Text>
      <Text variant="body" color={colors.textPrimary} style={{ flex: 1, textTransform: 'capitalize' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  infoCard: {
    padding: 14,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  occupantCard: {
    padding: 14,
  },
  occupantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 10,
  },
  timerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginTop: 10,
  },
  emptyMsg: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginTop: 16,
  },
});
