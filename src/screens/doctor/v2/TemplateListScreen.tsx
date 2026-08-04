import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import Animated, { useSharedValue, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { DoctorMoreStackParamList } from '../../../types/navigation';
import { SafeScreen } from '../../../components/layout/SafeScreen';
import { CollapsibleHeader } from '../../../components/layout/CollapsibleHeader';
import { Text, Card, SearchBar, Spinner, EmptyState, ErrorState, IconContainer } from '../../../components/ui';
import { useTheme } from '../../../theme/ThemeContext';
import { templateApi } from '../../../api/template.api';

type Nav = NativeStackNavigationProp<DoctorMoreStackParamList>;

export function TemplateListScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();

  const [templates, setTemplates] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const fetch = useCallback(async (q: string) => {
    try {
      setError('');
      const res = await templateApi.list({ search: q });
      setTemplates(res.data);
    } catch (err: any) { setError(err.message || 'Failed to load'); }
  }, []);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setLoading(true); fetch(search).finally(() => setLoading(false)); }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, fetch]);

  const onRefresh = useCallback(async () => { setRefreshing(true); await fetch(search); setRefreshing(false); }, [search, fetch]);

  const handleDelete = (id: string) => {
    Alert.alert('Delete Template', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await templateApi.delete(id); fetch(search); } catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const renderItem = ({ item }: { item: any }) => (
    <Card
      onPress={() => navigation.navigate('TemplateForm', { templateId: item._id })}
      onLongPress={() => handleDelete(item._id)}
      style={{ marginBottom: 8, marginHorizontal: 16 }}
    >
      <View style={styles.row}>
        <IconContainer icon="file-document-edit" color={colors.success} bgColor={colors.successLight} size="md" />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="body" style={{ fontWeight: '600' }}>{item.name}</Text>
          {item.category && <Text variant="caption" color={colors.info} style={{ textTransform: 'capitalize' }}>{item.category}</Text>}
          {item.diagnosis && <Text variant="caption" color={colors.textTertiary} numberOfLines={1} style={{ marginTop: 2 }}>{item.diagnosis}</Text>}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
      </View>
    </Card>
  );

  return (
    <SafeScreen noPadding>
      <CollapsibleHeader scrollY={scrollY} title="Templates" showBack rightActions={
        <TouchableOpacity onPress={() => navigation.navigate('TemplateForm', {})} style={styles.addBtn}>
          <MaterialCommunityIcons name="plus" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      } />
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search templates..." />
      </View>
      {loading ? <Spinner fullScreen /> : error ? <ErrorState error={error} onRetry={() => fetch(search)} /> : (
        <Animated.FlatList style={{ flex: 1 }} data={templates} keyExtractor={(i) => i._id} renderItem={renderItem}
          onScroll={scrollHandler} scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={templates.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
          ListEmptyComponent={<EmptyState title="No Templates" description={search ? `No results for "${search}"` : 'Create your first template'} />}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  addBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
