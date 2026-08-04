import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, RefreshControl, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text, Card, Avatar, Button, EmptyState, ErrorState, IconContainer } from '../../components/ui';
import { ListSkeleton } from '../../components/skeleton/ListSkeleton';
import { useTheme } from '../../theme/ThemeContext';
import { portalApi } from '../../api/portal.api';
import type { PatientProfileStackParamList } from '../../types/navigation';

type Nav = NativeStackNavigationProp<PatientProfileStackParamList, 'Dependents'>;

export function DependentsScreen() {
  const { colors, radius: r, shadows: sh } = useTheme();
  const navigation = useNavigation<Nav>();
  const [dependents, setDependents] = useState<any[]>([]);
  const [archives, setArchives] = useState<any[]>([]);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchDependents = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [depRes, archRes] = await Promise.all([
        portalApi.listDependents(),
        portalApi.listDependentArchives().catch(() => ({ data: [] })),
      ]);
      setDependents(depRes.data || []);
      setArchives(archRes.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load dependents');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDependents(); }, [fetchDependents]);

  useEffect(() => {
    if (!loading) {
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }
  }, [loading, fadeAnim]);

  // Refresh when coming back from add/edit screens
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchDependents(true);
    });
    return unsubscribe;
  }, [navigation, fetchDependents]);


  const renderDependent = ({ item }: { item: any }) => (
    <Card style={{ ...styles.depCard, borderRadius: r.xl }}>
      <View style={styles.depRow}>
        <View style={styles.depLeft}>
          <Avatar name={item.name} size="md" />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text variant="label">{item.name}</Text>
            <View style={styles.metaRow}>
              {item.age !== null && item.age !== undefined && (
                <View style={[styles.metaBadge, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
                  <MaterialCommunityIcons name="cake-variant-outline" size={11} color={colors.textTertiary} />
                  <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 3 }}>{item.age} yrs</Text>
                </View>
              )}
              {item.gender && (
                <View style={[styles.metaBadge, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
                  <Text variant="caption" color={colors.textTertiary} style={{ textTransform: 'capitalize' }}>
                    {item.gender}
                  </Text>
                </View>
              )}
              {item.bloodGroup && (
                <View style={[styles.metaBadge, { backgroundColor: colors.errorLight, borderRadius: r.full }]}>
                  <MaterialCommunityIcons name="water-outline" size={11} color={colors.error} />
                  <Text variant="caption" color={colors.error} style={{ marginLeft: 3 }}>{item.bloodGroup}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={[
          styles.badge,
          { backgroundColor: item.isMinor ? colors.infoLight : colors.warningLight, borderRadius: r.full },
        ]}>
          <Text variant="caption" color={item.isMinor ? colors.info : colors.warning}>
            {item.isMinor ? 'Minor' : '18+'}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primaryLight, borderRadius: r.md }]}
          onPress={() => navigation.navigate('DependentCompliance', { dependentId: item._id, dependentName: item.name })}
        >
          <MaterialCommunityIcons name="heart-pulse" size={16} color={colors.primary} />
          <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>Care</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primaryLight, borderRadius: r.md }]}
          onPress={() => navigation.navigate('EditDependent', { dependent: item })}
        >
          <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.primary} />
          <Text variant="caption" color={colors.primary} style={{ marginLeft: 4 }}>Edit</Text>
        </TouchableOpacity>

        {item.canDetach && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.warningLight, borderRadius: r.md }]}
            onPress={() => navigation.navigate('EditDependent', { dependent: { ...item, showDetach: true } })}
          >
            <MaterialCommunityIcons name="account-arrow-right" size={16} color={colors.warning} />
            <Text variant="caption" color={colors.warning} style={{ marginLeft: 4 }}>Detach</Text>
          </TouchableOpacity>
        )}

      </View>
    </Card>
  );

  return (
    <SafeScreen noPadding>
      {/* Header */}
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('AddDependent')}
              style={styles.addBtn}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
            <Text variant="h2" color="#fff">Dependents</Text>
            {!loading && (
              <Text variant="bodySmall" color="rgba(255,255,255,0.7)">
                {dependents.length} {dependents.length === 1 ? 'dependent' : 'dependents'}
              </Text>
            )}
          </View>
        </View>
      </GradientHeader>

      {loading ? (
        <ListSkeleton count={3} showFilters={false} />
      ) : error && dependents.length === 0 ? (
        <ErrorState error={error} onRetry={() => fetchDependents()} />
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <FlatList
            data={dependents}
            keyExtractor={(item) => item._id}
            renderItem={renderDependent}
            contentContainerStyle={dependents.length === 0 ? { flex: 1, paddingHorizontal: 20 } : { padding: 20, paddingBottom: 100 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchDependents(true); }} tintColor={colors.primary} />
            }
            ListEmptyComponent={
              <EmptyState
                title="No dependents yet"
                description="Add your children or family members to manage their healthcare."
              />
            }
            ListFooterComponent={archives.length > 0 ? (
              <View style={{ marginTop: 8, marginBottom: 20 }}>
                <TouchableOpacity
                  style={[styles.archiveToggle, { backgroundColor: colors.backgroundSecondary, borderRadius: r.lg }]}
                  onPress={() => setArchivesOpen(!archivesOpen)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialCommunityIcons name="archive-outline" size={18} color={colors.textSecondary} />
                    <Text variant="label" color={colors.textSecondary} style={{ marginLeft: 8 }}>
                      Archived Dependents ({archives.length})
                    </Text>
                  </View>
                  <MaterialCommunityIcons
                    name={archivesOpen ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={colors.textTertiary}
                  />
                </TouchableOpacity>

                {archivesOpen && archives.map((arc: any) => (
                  <Card key={arc._id} style={{ ...styles.depCard, borderRadius: r.xl, opacity: 0.8 }}>
                    <View style={styles.depRow}>
                      <View style={styles.depLeft}>
                        <Avatar name={arc.snapshotData?.name || 'Unknown'} size="md" />
                        <View style={{ marginLeft: 12, flex: 1 }}>
                          <Text variant="label">{arc.snapshotData?.name || 'Unknown'}</Text>
                          <Text variant="caption" color={colors.textTertiary}>
                            Detached {arc.detachedAt ? new Date(arc.detachedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.badge, { backgroundColor: colors.backgroundSecondary, borderRadius: r.full }]}>
                        <Text variant="caption" color={colors.textTertiary}>Archived</Text>
                      </View>
                    </View>
                    <View style={{ marginTop: 8 }}>
                      <Text variant="caption" color={colors.textTertiary}>
                        {arc.appointments?.length || 0} appointments  {arc.prescriptions?.length || 0} prescriptions
                      </Text>
                    </View>
                  </Card>
                ))}
              </View>
            ) : null}
          />
        </Animated.View>
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  depCard: {
    padding: 16,
    marginBottom: 12,
  },
  depRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  depLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  archiveToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
});
