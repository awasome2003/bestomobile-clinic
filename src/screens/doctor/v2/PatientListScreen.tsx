import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, FlatList, SectionList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { MMKV } from 'react-native-mmkv';
import { format, isSameDay } from 'date-fns';
import type { Appointment } from '../../../types/models';
import type { DoctorPatientsStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import {
  Text, Card, Avatar, SearchBar, Spinner, EmptyState, ErrorState,
} from '../../../components/ui';
import { GlobalSearchOverlay } from '../../../components/doctor/GlobalSearchOverlay';
import { useTheme } from '../../../theme/ThemeContext';
import { doctorApi } from '../../../api/doctor.api';
import { formatDate } from '../../../utils/date';

type Nav = NativeStackNavigationProp<DoctorPatientsStackParamList>;

const storage = new MMKV({ id: 'recent-patients' });
const RECENT_KEY = 'recent_patient_ids';
const MAX_RECENT = 5;

interface PatientItem {
  _id: string;
  name: string;
  patientId: string;
  phone?: string;
  lastVisit?: string;
  avatar?: string;
}

function getRecentIds(): string[] {
  const raw = storage.getString(RECENT_KEY);
  return raw ? JSON.parse(raw) : [];
}

function addRecentId(id: string) {
  const ids = getRecentIds().filter((i) => i !== id);
  ids.unshift(id);
  storage.set(RECENT_KEY, JSON.stringify(ids.slice(0, MAX_RECENT)));
}

export function PatientListScreen() {
  const { colors, spacing: s, radius: r } = useTheme();
  const navigation = useNavigation<Nav>();

  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [todayPatientIds, setTodayPatientIds] = useState<Set<string>>(new Set());
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchVisible, setSearchVisible] = useState(false);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  const fetchPatients = useCallback(
    async (pageNum: number, searchQuery: string, append = false) => {
      try {
        setError('');
        const res = await doctorApi.listPatients({ page: pageNum, limit: 20, search: searchQuery });
        const data = res.data as PatientItem[];
        if (append) {
          setPatients((prev) => [...prev, ...data]);
        } else {
          setPatients(data);
        }
        setHasMore(res.meta.hasNextPage);
      } catch (err: any) {
        setError(err.message || 'Failed to load patients');
      }
    },
    [],
  );

  // Fetch today's appointments to identify today's patients
  const fetchTodayPatients = useCallback(async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const res = await doctorApi.listAppointments({ from: today, to: today });
      const ids = new Set(res.data.map((a: Appointment) => a.patient?._id).filter(Boolean) as string[]);
      setTodayPatientIds(ids);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchPatients(1, ''), fetchTodayPatients()]).finally(() => setLoading(false));
    setRecentIds(getRecentIds());
  }, [fetchPatients, fetchTodayPatients]);

  // Reload recent IDs when screen focuses
  useFocusEffect(
    useCallback(() => { setRecentIds(getRecentIds()); }, []),
  );

  // Debounced search
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      setLoading(true);
      fetchPatients(1, search).finally(() => setLoading(false));
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, fetchPatients]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await Promise.all([fetchPatients(1, search), fetchTodayPatients()]);
    setRecentIds(getRecentIds());
    setRefreshing(false);
  }, [search, fetchPatients, fetchTodayPatients]);

  const onEndReached = useCallback(async () => {
    if (!hasMore || loadingMore || loading || search) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    setPage(nextPage);
    await fetchPatients(nextPage, search, true);
    setLoadingMore(false);
  }, [hasMore, loadingMore, loading, page, search, fetchPatients]);

  const handlePress = useCallback((patientId: string) => {
    addRecentId(patientId);
    setRecentIds(getRecentIds());
    navigation.navigate('PatientRecord', { patientId });
  }, [navigation]);

  // Smart grouping
  const recentPatients = useMemo(
    () => patients.filter((p) => recentIds.includes(p._id)),
    [patients, recentIds],
  );
  const todayPatients = useMemo(
    () => patients.filter((p) => todayPatientIds.has(p._id) && !recentIds.includes(p._id)),
    [patients, todayPatientIds, recentIds],
  );
  const allPatients = useMemo(
    () => patients.filter((p) => !recentIds.includes(p._id) && !todayPatientIds.has(p._id)),
    [patients, recentIds, todayPatientIds],
  );

  const isSearching = search.length > 0;

  const renderPatientCard = (item: PatientItem) => (
    <Card
      key={item._id}
      onPress={() => handlePress(item._id)}
      style={{ marginBottom: 8, marginHorizontal: 16 }}
    >
      <View style={styles.itemRow}>
        <Avatar name={item.name} source={item.avatar} size={42} />
        <View style={[styles.info, { marginLeft: 12 }]}>
          <Text variant="body" numberOfLines={1} style={{ fontWeight: '600' }}>{item.name}</Text>
          <Text variant="caption" color={colors.textTertiary}>ID: {item.patientId}</Text>
          {item.lastVisit && (
            <View style={[styles.lastVisitBadge, { backgroundColor: colors.primaryLight, borderRadius: r.sm }]}>
              <MaterialCommunityIcons name="calendar-check" size={13} color={colors.primary} />
              <Text variant="caption" color={colors.primary} style={{ marginLeft: 3, fontSize: 11 }}>
                {formatDate(item.lastVisit)}
              </Text>
            </View>
          )}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
      </View>
    </Card>
  );

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader
        scrollY={scrollY}
        title="Patients"
        rightActions={
          <TouchableOpacity onPress={() => setSearchVisible(true)} style={styles.searchBtn}>
            <MaterialCommunityIcons name="magnify" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        }
      />

      {/* Inline search */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, ID, or phone..."
        />
      </View>

      {loading ? (
        <Spinner fullScreen />
      ) : error ? (
        <ErrorState error={error} onRetry={() => fetchPatients(1, search)} />
      ) : (
        <Animated.ScrollView
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={{ paddingBottom: 100 }}
          onMomentumScrollEnd={() => { if (!isSearching) onEndReached(); }}
        >
          {isSearching ? (
            /* Search mode — flat list */
            patients.length === 0 ? (
              <EmptyState title="No Results" description={`No patients match "${search}"`} />
            ) : (
              patients.map(renderPatientCard)
            )
          ) : (
            /* Smart grouped mode */
            <>
              {/* Recent Patients */}
              {recentPatients.length > 0 && (
                <View style={{ marginBottom: 16 }}>
                  <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons name="history" size={16} color={colors.info} />
                    <Text variant="label" color={colors.info} style={{ marginLeft: 6 }}>Recent</Text>
                  </View>
                  <FlatList
                    horizontal
                    data={recentPatients}
                    keyExtractor={(i) => i._id}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        onPress={() => handlePress(item._id)}
                        style={[styles.recentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                        activeOpacity={0.7}
                      >
                        <Avatar name={item.name} source={item.avatar} size={40} />
                        <Text variant="caption" numberOfLines={1} style={{ marginTop: 6, textAlign: 'center', fontWeight: '500' }}>
                          {item.name.split(' ')[0]}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                </View>
              )}

              {/* Today's Patients */}
              {todayPatients.length > 0 && (
                <View style={{ marginBottom: 16 }}>
                  <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons name="calendar-today" size={16} color={colors.success} />
                    <Text variant="label" color={colors.success} style={{ marginLeft: 6 }}>
                      Today's Patients ({todayPatients.length})
                    </Text>
                  </View>
                  {todayPatients.map(renderPatientCard)}
                </View>
              )}

              {/* All Patients */}
              <View>
                <View style={styles.sectionHeader}>
                  <MaterialCommunityIcons name="account-group" size={16} color={colors.textSecondary} />
                  <Text variant="label" color={colors.textSecondary} style={{ marginLeft: 6 }}>
                    All Patients ({patients.length})
                  </Text>
                </View>
                {allPatients.length === 0 && recentPatients.length === 0 && todayPatients.length === 0 ? (
                  <EmptyState title="No Patients" description="Your patient list is empty" />
                ) : (
                  allPatients.map(renderPatientCard)
                )}
                {loadingMore && (
                  <View style={{ paddingVertical: 16 }}><Spinner size="small" /></View>
                )}
              </View>
            </>
          )}
        </Animated.ScrollView>
      )}

      <GlobalSearchOverlay visible={searchVisible} onClose={() => setSearchVisible(false)} />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  searchBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  recentCard: {
    alignItems: 'center', padding: 12,
    borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, width: 84,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center' },
  info: { flex: 1 },
  lastVisitBadge: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    paddingHorizontal: 8, paddingVertical: 4, marginTop: 4,
  },
});
