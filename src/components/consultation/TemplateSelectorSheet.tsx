import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { BottomSheet } from '../ui/BottomSheet';
import { SearchBar } from '../ui/SearchBar';
import { Chip } from '../ui/Chip';
import { Text } from '../ui/Text';
import { Card } from '../ui/Card';
import { Spinner } from '../ui/Spinner';
import { useTheme } from '../../theme/ThemeContext';
import { templateApi, type ConsultationTemplate } from '../../api/template.api';

const CATEGORIES = [
  'all', 'surgery', 'orthodontic', 'prosthetic', 'endodontic',
  'periodontic', 'cosmetic', 'diagnostic', 'other',
] as const;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onApply: (template: ConsultationTemplate) => void;
}

export function TemplateSelectorSheet({ isOpen, onClose, onApply }: Props) {
  const { colors, radius: r } = useTheme();
  const [templates, setTemplates] = useState<ConsultationTemplate[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await templateApi.list({ search: search.trim() || undefined } as any);
      setTemplates(res.data || []);
    } catch {
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (isOpen) fetchTemplates();
  }, [isOpen, fetchTemplates]);

  const filtered = category === 'all'
    ? templates
    : templates.filter((t) => t.category === category);

  const handleSelect = useCallback((template: ConsultationTemplate) => {
    onApply(template);
    onClose();
  }, [onApply, onClose]);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Apply Template"
      snapPoints={['60%', '90%']}
      enableDynamicSizing={false}
    >
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search templates..."
      />

      {/* Category Chips */}
      <FlatList
        horizontal
        data={CATEGORIES as unknown as string[]}
        keyExtractor={(item) => item}
        showsHorizontalScrollIndicator={false}
        style={styles.categoryBar}
        renderItem={({ item }) => (
          <Chip
            label={item === 'all' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1)}
            selected={category === item}
            onPress={() => setCategory(item)}
          />
        )}
      />

      {loading ? (
        <Spinner style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          style={{ maxHeight: 400 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="file-document-outline" size={32} color={colors.textDisabled} />
              <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 8 }}>No templates found</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => handleSelect(item)} style={[styles.templateCard, { borderColor: colors.border, borderRadius: r.md }]}>
              <View style={styles.templateRow}>
                <View style={{ flex: 1 }}>
                  <Text variant="label" numberOfLines={1}>{item.name}</Text>
                  {item.category && (
                    <Text variant="caption" color={colors.info} style={{ textTransform: 'capitalize', marginTop: 2 }}>
                      {item.category}
                    </Text>
                  )}
                  {item.description && (
                    <Text variant="caption" color={colors.textTertiary} numberOfLines={2} style={{ marginTop: 2 }}>
                      {item.description}
                    </Text>
                  )}
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
              </View>
              {/* Quick info badges */}
              <View style={styles.badgeRow}>
                {(item.defaultPrescriptions?.length || 0) > 0 && (
                  <View style={[styles.infoBadge, { backgroundColor: colors.warningLight }]}>
                    <Text variant="caption" color={colors.warning} style={{ fontSize: 10 }}>
                      {item.defaultPrescriptions!.length} meds
                    </Text>
                  </View>
                )}
                {(item.defaultCareTasks?.length || 0) > 0 && (
                  <View style={[styles.infoBadge, { backgroundColor: colors.successLight }]}>
                    <Text variant="caption" color={colors.success} style={{ fontSize: 10 }}>
                      {item.defaultCareTasks!.length} tasks
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  categoryBar: { marginVertical: 12, maxHeight: 40 },
  templateCard: { borderWidth: 1, padding: 12, marginBottom: 8 },
  templateRow: { flexDirection: 'row', alignItems: 'center' },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  infoBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  empty: { alignItems: 'center', paddingVertical: 40 },
});
