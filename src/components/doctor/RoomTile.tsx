import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, Animated, StyleSheet, Dimensions } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Line } from 'react-native-svg';
import { Text, Avatar } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import type { ConsultationRoom } from '../../types/models';
import { stripDrPrefix } from '../../utils/doctorName';

interface Props {
  room: ConsultationRoom;
  onPress: (room: ConsultationRoom) => void;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const TILE_WIDTH = (SCREEN_WIDTH - 52) / 2; // 20px padding * 2 + 12px gap
const TILE_HEIGHT = 190;

const ROOM_TYPE_ICONS: Record<string, string> = {
  consultation: 'stethoscope',
  procedure: 'medical-bag',
  emergency: 'ambulance',
  general: 'door-open',
};

const FURNITURE_ICONS: Record<string, [string, string]> = {
  consultation: ['desk', 'clipboard-pulse'],
  procedure: ['needle', 'hospital-box'],
  emergency: ['heart-pulse', 'iv-bag'],
  general: ['sofa-single', 'clipboard-text-outline'],
};

type RoomStatus = ConsultationRoom['status'];

function useStatusColors(status: RoomStatus) {
  const { colors } = useTheme();
  const map: Record<RoomStatus, { accent: string; bg: string }> = {
    available: { accent: colors.success, bg: colors.successLight },
    occupied: { accent: colors.primary, bg: colors.primaryLight },
    cleaning: { accent: colors.warning, bg: colors.warningLight },
    maintenance: { accent: colors.error, bg: colors.errorLight },
    reserved: { accent: colors.info, bg: colors.infoLight },
  };
  return map[status] || map.available;
}

function getTimerColor(minutes: number, colors: any) {
  if (minutes >= 45) return colors.error;
  if (minutes >= 25) return colors.warning;
  return colors.success;
}

function formatElapsed(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function RoomTile({ room, onPress }: Props) {
  const { colors, radius: r, shadows: sh } = useTheme();
  const statusColors = useStatusColors(room.status);

  // Press-scale animation
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  // Pulsing live dot for occupied rooms
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (room.status !== 'occupied') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [room.status, pulseAnim]);

  // Live elapsed timer
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  useEffect(() => {
    if (room.status !== 'occupied' || !room.occupiedSince) {
      setElapsedMinutes(0);
      return;
    }
    const calc = () => {
      const diff = Date.now() - new Date(room.occupiedSince!).getTime();
      setElapsedMinutes(Math.max(0, Math.floor(diff / 60000)));
    };
    calc();
    const timer = setInterval(calc, 60000);
    return () => clearInterval(timer);
  }, [room.occupiedSince, room.status]);

  const typeIcon = ROOM_TYPE_ICONS[room.type] || 'door';
  const furniture = FURNITURE_ICONS[room.type] || FURNITURE_ICONS.general;
  const timerColor = getTimerColor(elapsedMinutes, colors);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => onPress(room)}
        style={[
          styles.tile,
          sh.md,
          {
            backgroundColor: colors.cardBackground,
            borderRadius: r.lg,
            borderLeftWidth: 4,
            borderLeftColor: statusColors.accent,
          },
        ]}
      >
        {/* SVG floor grid pattern */}
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          {[0.25, 0.5, 0.75].map((ratio) => (
            <Line
              key={`h${ratio}`}
              x1="0"
              y1={`${ratio * 100}%`}
              x2="100%"
              y2={`${ratio * 100}%`}
              stroke={colors.border}
              strokeWidth="0.5"
              strokeDasharray="4,4"
              opacity={0.25}
            />
          ))}
          {[0.33, 0.66].map((ratio) => (
            <Line
              key={`v${ratio}`}
              x1={`${ratio * 100}%`}
              y1="0"
              x2={`${ratio * 100}%`}
              y2="100%"
              stroke={colors.border}
              strokeWidth="0.5"
              strokeDasharray="4,4"
              opacity={0.25}
            />
          ))}
        </Svg>

        {/* Background furniture icons (decorative) */}
        <View style={styles.furnitureOverlay} pointerEvents="none">
          <MaterialCommunityIcons name={furniture[0]} size={40} color={statusColors.accent} style={{ opacity: 0.1 }} />
          <MaterialCommunityIcons name={furniture[1]} size={32} color={statusColors.accent} style={{ opacity: 0.08 }} />
        </View>

        {/* Header strip */}
        <View style={[styles.header, { backgroundColor: statusColors.bg }]}>
          <View style={styles.headerLeft}>
            <MaterialCommunityIcons name={typeIcon} size={16} color={statusColors.accent} />
            <Text variant="labelSmall" color={statusColors.accent} style={{ marginLeft: 4, flex: 1 }} numberOfLines={1}>
              {room.name}
            </Text>
          </View>
          <Text variant="caption" color={colors.textTertiary}>{room.code}</Text>
        </View>

        {/* Floor label */}
        {room.floor ? (
          <View style={[styles.floorBadge, { backgroundColor: colors.cardBackground }]}>
            <Text variant="caption" color={colors.textTertiary}>{room.floor}</Text>
          </View>
        ) : null}

        {/* Room interior — occupant overlay when occupied */}
        <View style={styles.interior}>
          {room.status === 'occupied' && (room.currentDoctor || room.currentPatient) ? (
            <>
              <View style={styles.occupantsRow}>
                {room.currentDoctor ? (
                  <View style={styles.occupant}>
                    <Avatar name={room.currentDoctor.name} size="sm" />
                    <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={styles.occupantName}>
                      Dr. {stripDrPrefix(room.currentDoctor.name).split(' ')[0]}
                    </Text>
                  </View>
                ) : null}
                {room.currentDoctor && room.currentPatient ? (
                  <MaterialCommunityIcons name="stethoscope" size={14} color={colors.primary} style={{ marginHorizontal: 4 }} />
                ) : null}
                {room.currentPatient ? (
                  <View style={styles.occupant}>
                    <Avatar name={room.currentPatient.name} size="sm" />
                    <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={styles.occupantName}>
                      {room.currentPatient.name.split(' ')[0]}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Live timer */}
              <View style={styles.timerRow}>
                <Animated.View style={[styles.liveDot, { backgroundColor: timerColor, opacity: pulseAnim }]} />
                <Text variant="caption" color={timerColor} style={{ fontWeight: '600' }}>
                  {formatElapsed(elapsedMinutes)}
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.emptyInterior}>
              <MaterialCommunityIcons
                name={room.status === 'available' ? 'check-circle-outline' : room.status === 'cleaning' ? 'broom' : room.status === 'maintenance' ? 'wrench' : 'clock-outline'}
                size={28}
                color={statusColors.accent}
                style={{ opacity: 0.6 }}
              />
            </View>
          )}
        </View>

        {/* Status pill */}
        <View style={[styles.statusPill, { backgroundColor: statusColors.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColors.accent }]} />
          <Text variant="caption" color={statusColors.accent} style={{ fontWeight: '600', textTransform: 'capitalize' }}>
            {room.status}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
    overflow: 'hidden',
    position: 'relative',
  },
  furnitureOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    alignItems: 'flex-end',
    gap: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 4,
  },
  floorBadge: {
    position: 'absolute',
    top: 36,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  interior: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  occupantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  occupant: {
    alignItems: 'center',
    maxWidth: 60,
  },
  occupantName: {
    marginTop: 4,
    maxWidth: 58,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  emptyInterior: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginLeft: 10,
    marginBottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
