import React, { useCallback, useEffect, useState } from 'react';
import {
  View, StyleSheet, TouchableOpacity, FlatList, Modal, Platform, StatusBar,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { Text, Avatar, Card, SearchBar, SectionTitle, Spinner } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';
import { doctorApi } from '../../api/doctor.api';
import { MMKV } from 'react-native-mmkv';

const storage = new MMKV({ id: 'global-search' });
const RECENT_KEY = 'recent_searches';
const MAX_RECENT = 10;

interface SearchResult {
  id: string;
  type: 'patient' | 'appointment' | 'prescription';
  title: string;
  subtitle: string;
  avatar?: string;
  meta?: any;
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function GlobalSearchOverlay({ visible, onClose }: Props) {
  const { colors, radius: r, shadows } = useTheme();
  const navigation = useNavigation<any>();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (visible) {
      const stored = storage.getString(RECENT_KEY);
      setRecentSearches(stored ? JSON.parse(stored) : []);
      setQuery('');
      setResults([]);
    }
  }, [visible]);

  const saveRecent = useCallback((term: string) => {
    const stored = storage.getString(RECENT_KEY);
    let list: string[] = stored ? JSON.parse(stored) : [];
    list = [term, ...list.filter((s) => s !== term)].slice(0, MAX_RECENT);
    storage.set(RECENT_KEY, JSON.stringify(list));
    setRecentSearches(list);
  }, []);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const [patientsRes, appointmentsRes, prescriptionsRes] = await Promise.all([
          doctorApi.listPatients({ search: debouncedQuery, limit: 5 }).catch(() => ({ data: [] })),
          doctorApi.listAppointments({ search: debouncedQuery, limit: 5 }).catch(() => ({ data: [] })),
          doctorApi.listPrescriptions({ search: debouncedQuery, limit: 5 }).catch(() => ({ data: [] })),
        ]);

        if (cancelled) return;

        const mapped: SearchResult[] = [
          ...(patientsRes.data || []).map((p: any) => ({
            id: p._id,
            type: 'patient' as const,
            title: p.name || 'Unknown',
            subtitle: p.email || p.phone || '',
            avatar: p.avatar,
            meta: p,
          })),
          ...(appointmentsRes.data || []).map((a: any) => ({
            id: a._id,
            type: 'appointment' as const,
            title: a.patient?.name || 'Appointment',
            subtitle: `${a.type || 'General'} — ${new Date(a.scheduledAt).toLocaleDateString()}`,
            avatar: a.patient?.avatar,
            meta: a,
          })),
          ...(prescriptionsRes.data || []).map((rx: any) => ({
            id: rx._id,
            type: 'prescription' as const,
            title: rx.patient?.name || 'Prescription',
            subtitle: rx.diagnosis || 'No diagnosis',
            meta: rx,
          })),
        ];

        setResults(mapped);
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [debouncedQuery]);

  const handleSelect = useCallback((item: SearchResult) => {
    saveRecent(item.title);
    onClose();

    const parent = navigation.getParent?.() || navigation;
    switch (item.type) {
      case 'patient':
        parent.navigate('PatientsTab', { screen: 'PatientRecord', params: { patientId: item.id } });
        break;
      case 'appointment':
        parent.navigate('ScheduleTab', { screen: 'AppointmentDetail', params: { appointmentId: item.id } });
        break;
      case 'prescription':
        parent.navigate('ScheduleTab', { screen: 'PrescriptionDetail', params: { prescriptionId: item.id } });
        break;
    }
  }, [navigation, onClose, saveRecent]);

  const handleRecentTap = useCallback((term: string) => {
    setQuery(term);
  }, []);

  const clearRecent = useCallback(() => {
    storage.delete(RECENT_KEY);
    setRecentSearches([]);
  }, []);

  const typeConfig: Record<string, { icon: string; color: string; label: string }> = {
    patient: { icon: 'account', color: colors.info, label: 'Patient' },
    appointment: { icon: 'calendar-clock', color: colors.primary, label: 'Appointment' },
    prescription: { icon: 'pill', color: colors.success, label: 'Prescription' },
  };

  const renderResult = ({ item }: { item: SearchResult }) => {
    const cfg = typeConfig[item.type];
    return (
      <Card variant="outlined" style={styles.resultCard} onPress={() => handleSelect(item)}>
        <View style={styles.resultRow}>
          <Avatar name={item.title} source={item.avatar} size="sm" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="label" numberOfLines={1}>{item.title}</Text>
            <Text variant="caption" color={colors.textTertiary} numberOfLines={1}>{item.subtitle}</Text>
          </View>
          <View style={[styles.typeBadge, { backgroundColor: cfg.color + '15', borderRadius: r.sm }]}>
            <MaterialCommunityIcons name={cfg.icon} size={12} color={cfg.color} />
            <Text variant="caption" color={cfg.color} style={{ marginLeft: 4, fontWeight: '600', fontSize: 10 }}>
              {cfg.label}
            </Text>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) : 54 }]}>
        {/* Search header */}
        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}>
            <SearchBar value={query} onChangeText={setQuery} placeholder="Search patients, appointments, prescriptions..." />
          </View>
          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text variant="label" color={colors.primary}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.center}><Spinner /></View>
        ) : query.trim() && results.length > 0 ? (
          <FlatList
            data={results}
            keyExtractor={(item) => `${item.type}-${item.id}`}
            renderItem={renderResult}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            ItemSeparatorComponent={() => <View style={{ height: 4 }} />}
          />
        ) : query.trim() && results.length === 0 ? (
          <View style={styles.center}>
            <MaterialCommunityIcons name="magnify-close" size={48} color={colors.textDisabled} />
            <Text variant="body" color={colors.textTertiary} style={{ marginTop: 12 }}>No results found</Text>
          </View>
        ) : (
          /* Recent searches */
          <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
            {recentSearches.length > 0 && (
              <>
                <SectionTitle title="Recent Searches" actionLabel="Clear" onAction={clearRecent} />
                {recentSearches.map((term, i) => (
                  <TouchableOpacity
                    key={`${term}-${i}`}
                    onPress={() => handleRecentTap(term)}
                    style={[styles.recentRow, { borderBottomColor: colors.border }]}
                  >
                    <MaterialCommunityIcons name="history" size={18} color={colors.textTertiary} />
                    <Text variant="body" style={{ marginLeft: 12, flex: 1 }}>{term}</Text>
                    <MaterialCommunityIcons name="arrow-top-left" size={16} color={colors.textDisabled} />
                  </TouchableOpacity>
                ))}
              </>
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCard: {
    padding: 14,
    borderRadius: 16,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
