import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput as RNTextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
  Modal,
  FlatList,
  Keyboard,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../ui';
import { useTheme } from '../../theme/ThemeContext';
import { tenantApi, type GeoSearchResult, type PopularCity } from '../../api/tenant.api';

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectLocation: (lat: number, lon: number, label: string, city?: string) => void;
  onDetectLocation: () => void;
  detectingLocation: boolean;
  /** Dynamic list of cities where clinics exist (fetched from API) */
  popularCities?: PopularCity[];
}

export function LocationPickerModal({
  visible,
  onClose,
  onSelectLocation,
  onDetectLocation,
  detectingLocation,
  popularCities = [],
}: LocationPickerModalProps) {
  const { colors, spacing: s } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (text.trim().length < 2) {
      setResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await tenantApi.geocodeSearch(text.trim());
        setResults(res.data || []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  }, []);

  const handleSelect = useCallback((item: GeoSearchResult) => {
    Keyboard.dismiss();
    onSelectLocation(item.lat, item.lon, item.displayName, item.city || undefined);
    setQuery('');
    setResults([]);
    onClose();
  }, [onSelectLocation, onClose]);

  const handleCitySelect = useCallback((city: PopularCity) => {
    onSelectLocation(city.lat, city.lon, city.city, city.city);
    setQuery('');
    setResults([]);
    onClose();
  }, [onSelectLocation, onClose]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <Text variant="h3">Set Your Location</Text>
          <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
            <MaterialCommunityIcons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Search input */}
        <View style={[styles.modalSearchContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.textSecondary} />
          <RNTextInput
            style={[styles.modalSearchInput, { color: colors.textPrimary }]}
            placeholder="Search area, locality or city..."
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Detect location button — does NOT close modal; parent closes on success */}
        <TouchableOpacity
          onPress={onDetectLocation}
          style={[styles.detectBtn, { backgroundColor: colors.primaryLight }]}
          activeOpacity={0.7}
          disabled={detectingLocation}
        >
          <MaterialCommunityIcons
            name={detectingLocation ? 'loading' : 'crosshairs-gps'}
            size={20}
            color={colors.primary}
          />
          <Text variant="label" color={colors.primary} style={{ marginLeft: 8 }}>
            {detectingLocation ? 'Detecting...' : 'Detect My Location'}
          </Text>
        </TouchableOpacity>

        {/* Tip */}
        <View style={styles.tipRow}>
          <MaterialCommunityIcons name="information-outline" size={14} color={colors.textDisabled} />
          <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 6, flex: 1 }}>
            Allow location access to find clinics and doctors near you
          </Text>
        </View>

        {/* Search results */}
        {searching && (
          <View style={styles.modalLoadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text variant="body" color={colors.textSecondary} style={{ marginLeft: 8 }}>
              Searching...
            </Text>
          </View>
        )}

        {results.length > 0 && (
          <FlatList
            data={results}
            keyExtractor={(item, i) => `${item.lat}-${item.lon}-${i}`}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => handleSelect(item)}
                style={[styles.resultItem, { borderColor: colors.border }]}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text variant="label" numberOfLines={1}>
                    {item.locality || item.city || item.displayName}
                  </Text>
                  <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {item.displayName}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            style={{ marginTop: s.sm }}
          />
        )}

        {/* Popular cities — dynamic from API (shown when no search query) */}
        {!query && results.length === 0 && popularCities.length > 0 && (
          <View style={{ marginTop: s.lg }}>
            <Text variant="label" color={colors.textSecondary} style={{ marginBottom: s.md }}>
              Cities with Clinics
            </Text>
            <View style={styles.popularCitiesGrid}>
              {popularCities.map((city) => (
                <TouchableOpacity
                  key={city.city}
                  onPress={() => handleCitySelect(city)}
                  activeOpacity={0.7}
                  style={[styles.popularCityChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <MaterialCommunityIcons name="map-marker" size={16} color={colors.primary} />
                  <Text variant="label" style={{ marginLeft: 6 }}>{city.city}</Text>
                  <View style={[styles.countBadge, { backgroundColor: colors.primaryLight }]}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: colors.primary }}>
                      {city.clinicCount}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 36) + 12 : 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 15,
    marginLeft: 8,
    paddingVertical: 2,
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  modalLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
  },
  popularCitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  popularCityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 20,
    alignItems: 'center',
  },
});
