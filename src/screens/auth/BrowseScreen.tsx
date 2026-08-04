import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput as RNTextInput,
  ActivityIndicator,
  ScrollView,
  Image,
  Platform,
  AppState,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, Card, TabBar, EmptyState } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { tenantApi, type Tenant, type PopularCity } from '../../api/tenant.api';
import {
  discoveryApi,
  type FeaturedDoctorFlat,
  type ClinicGroup,
} from '../../api/discovery.api';
import { getUserLocation, getLocationErrorCode } from '../../utils/geolocation';
import { LocationPickerModal } from '../../components/shared/LocationPickerModal';
import { LocationErrorSheet, type LocationErrorType } from '../../components/shared/LocationErrorSheet';
import { resolveMediaUrl } from '../../utils/media';

type Props = NativeStackScreenProps<AuthStackParamList, 'Browse'>;

const SPECIALTIES = [
  { name: 'General Dentistry', icon: 'tooth-outline' },
  { name: 'Orthodontics', icon: 'format-align-bottom' },
  { name: 'Endodontics', icon: 'needle' },
  { name: 'Periodontics', icon: 'wave' },
  { name: 'Oral Surgery', icon: 'hospital-box-outline' },
  { name: 'Pediatric', icon: 'baby-face-outline' },
  { name: 'Prosthodontics', icon: 'crown-outline' },
  { name: 'Cosmetic', icon: 'star-outline' },
];

/* ══════════════════════════════════════════════════════
   DOCTOR CARD — Premium horizontal layout
   ══════════════════════════════════════════════════════ */
function DoctorCard({
  doctor,
  onPress,
  colors,
  spacing: s,
}: {
  doctor: FeaturedDoctorFlat;
  onPress: () => void;
  colors: any;
  spacing: any;
}) {
  const [imgErr, setImgErr] = useState(false);
  const initials = doctor.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.doctorCardWrap}>
      <View style={[styles.doctorCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
        {/* Left: Avatar */}
        <View style={styles.doctorCardLeft}>
          {doctor.photo && !imgErr ? (
            <Image source={{ uri: resolveMediaUrl(doctor.photo) }} style={styles.doctorAvatar} onError={() => setImgErr(true)} />
          ) : (
            <View style={[styles.doctorAvatar, { backgroundColor: colors.primaryLight }]}>
              <Text variant="label" color={colors.primary} style={{ fontSize: 18 }}>
                {initials}
              </Text>
            </View>
          )}
          {/* Rating badge on avatar */}
          {doctor.averageRating != null && doctor.averageRating > 0 && (
            <View style={[styles.ratingBadgeOnAvatar, { backgroundColor: colors.warning }]}>
              <MaterialCommunityIcons name="star" size={9} color="#fff" />
              <Text style={styles.ratingBadgeText}>{doctor.averageRating.toFixed(1)}</Text>
            </View>
          )}
        </View>

        {/* Center: Info */}
        <View style={styles.doctorCardCenter}>
          <Text variant="h4" numberOfLines={1}>
            {doctor.name}
          </Text>
          {doctor.specializations?.length > 0 && (
            <Text
              variant="bodySmall"
              color={colors.textSecondary}
              numberOfLines={1}
              style={{ marginTop: 2 }}
            >
              {doctor.specializations[0]}
            </Text>
          )}

          {/* Clinic + Distance row */}
          {doctor.clinicName && (
            <View style={styles.doctorMetaRow}>
              <MaterialCommunityIcons name="hospital-building" size={12} color={colors.textTertiary} />
              <Text
                variant="caption"
                color={colors.textTertiary}
                numberOfLines={1}
                style={{ marginLeft: 4, flex: 1 }}
              >
                {doctor.clinicName}
              </Text>
              {doctor.distanceKm != null && (
                <Text variant="caption" color={colors.textTertiary}>
                  {doctor.distanceKm.toFixed(1)} km
                </Text>
              )}
            </View>
          )}
          {/* Branch row */}
          {doctor.branchName && (
            <View style={styles.doctorMetaRow}>
              <MaterialCommunityIcons name="map-marker-outline" size={12} color={colors.textTertiary} />
              <Text
                variant="caption"
                color={colors.textTertiary}
                numberOfLines={1}
                style={{ marginLeft: 4 }}
              >
                {doctor.branchName}
              </Text>
            </View>
          )}

          {/* Stats row */}
          <View style={styles.doctorStatsRow}>
            {doctor.experienceYears != null && (
              <View style={[styles.miniTag, { backgroundColor: colors.backgroundSecondary }]}>
                <Text variant="caption" color={colors.textSecondary} style={{ fontWeight: '500' }}>
                  {doctor.experienceYears} yrs
                </Text>
              </View>
            )}
            {doctor.consultationFee != null && (
              <View style={[styles.miniTag, { backgroundColor: colors.secondaryLight }]}>
                <MaterialCommunityIcons name="currency-inr" size={10} color={colors.secondary} />
                <Text variant="caption" style={{ color: colors.secondary, fontWeight: '600', marginLeft: 2 }}>
                  {doctor.consultationFee}
                </Text>
              </View>
            )}
            {doctor.acceptingNewPatients && (
              <View style={[styles.miniTag, { backgroundColor: colors.secondaryLight }]}>
                <View style={[styles.liveDot, { backgroundColor: colors.secondary }]} />
                <Text variant="caption" color={colors.secondary} style={{ marginLeft: 4, fontWeight: '500' }}>
                  Available
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Right: Chevron */}
        <View style={styles.doctorCardRight}>
          <View style={[styles.viewBtn, { backgroundColor: colors.primaryLight }]}>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ══════════════════════════════════════════════════════
   CLINIC CARD — Clean with prominent Join
   ══════════════════════════════════════════════════════ */
function ClinicCard({
  clinic,
  onPress,
  colors,
}: {
  clinic: Tenant;
  onPress: () => void;
  colors: any;
}) {
  const [logoErr, setLogoErr] = useState(false);
  const locationParts = [clinic.address?.locality, clinic.address?.city].filter(Boolean);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.clinicCardWrap}>
      <View style={[styles.clinicCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
        <View style={styles.clinicCardRow}>
          {clinic.logo && !logoErr ? (
            <Image source={{ uri: resolveMediaUrl(clinic.logo) }} style={styles.clinicLogo} onError={() => setLogoErr(true)} />
          ) : (
            <View style={[styles.clinicLogo, { backgroundColor: colors.primaryLight }]}>
              <MaterialCommunityIcons name="hospital-building" size={24} color={colors.primary} />
            </View>
          )}
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text variant="h4" numberOfLines={1}>{clinic.name}</Text>
            {locationParts.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                <MaterialCommunityIcons name="map-marker-outline" size={12} color={colors.textTertiary} />
                <Text variant="caption" color={colors.textTertiary} style={{ marginLeft: 3 }} numberOfLines={1}>
                  {locationParts.join(', ')}
                </Text>
              </View>
            )}
            {clinic.clinicCode && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Text variant="caption" color={colors.textDisabled}>
                  Code: {clinic.clinicCode}
                </Text>
              </View>
            )}
          </View>
          {clinic.distanceKm != null && (
            <View style={[styles.distancePill, { backgroundColor: colors.primaryLight }]}>
              <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
                {clinic.distanceKm.toFixed(1)} km
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ══════════════════════════════════════════════════════
   SCREEN
   ══════════════════════════════════════════════════════ */
export function BrowseScreen({ navigation, route }: Props) {
  const { colors, spacing: s } = useTheme();

  // Location
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('');
  const [locationCity, setLocationCity] = useState<string | undefined>(undefined);
  const [detectingLocation, setDetectingLocation] = useState(true);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locationErrorType, setLocationErrorType] = useState<LocationErrorType>(null);
  const [popularCities, setPopularCities] = useState<PopularCity[]>([]);
  const sentToSettingsRef = useRef(false);

  // Tabs
  const [tabIndex, setTabIndex] = useState(0);

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string | null>(
    route.params?.specialty ?? null,
  );
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<RNTextInput>(null);
  const [searchFocused, setSearchFocused] = useState(false);

  // Doctors
  const [doctors, setDoctors] = useState<FeaturedDoctorFlat[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorPage, setDoctorPage] = useState(1);
  const [hasMoreDoctors, setHasMoreDoctors] = useState(false);

  // Clinics
  const [clinics, setClinics] = useState<Tenant[]>([]);
  const [loadingClinics, setLoadingClinics] = useState(false);

  // Error
  const [error, setError] = useState<string | null>(null);

  // ── Flatten clinic-grouped response ──
  const flattenDoctors = (data: any): FeaturedDoctorFlat[] => {
    if (Array.isArray(data) && data.length > 0 && data[0]?.doctors) {
      return (data as ClinicGroup[]).flatMap((group) =>
        group.doctors.map((doc) => ({
          ...doc,
          clinicName: group.clinicName,
          clinicSlug: group.clinicSlug,
          clinicCity: group.clinicCity,
          distanceKm: group.distanceKm,
        })),
      );
    }
    return data || [];
  };

  // ── Fetch doctors ──
  const fetchDoctors = useCallback(
    async (
      opts: {
        lat?: number;
        lon?: number;
        search?: string;
        specialization?: string;
        city?: string;
        page?: number;
        append?: boolean;
      } = {},
    ) => {
      setLoadingDoctors(true);
      setError(null);
      try {
        const params: any = { limit: 15 };
        if (opts.lat != null) params.lat = opts.lat;
        if (opts.lon != null) params.lon = opts.lon;
        if (opts.search) params.search = opts.search;
        if (opts.specialization) params.specialization = opts.specialization;
        if (opts.city) params.city = opts.city;
        if (opts.page) params.page = opts.page;

        const res = await discoveryApi.searchDoctors(params);
        const flat = flattenDoctors(res.data);

        if (opts.append) {
          setDoctors((prev) => [...prev, ...flat]);
        } else {
          setDoctors(flat);
        }

        if (res.meta?.hasNextPage) {
          setHasMoreDoctors(true);
        } else {
          setHasMoreDoctors(flat.length >= 15);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load doctors');
      } finally {
        setLoadingDoctors(false);
      }
    },
    [],
  );

  // ── Fetch clinics ──
  const fetchClinics = useCallback(async (lat?: number, lon?: number, city?: string) => {
    setLoadingClinics(true);
    setError(null);
    try {
      let res;
      if (lat != null && lon != null) {
        res = await tenantApi.listTenantsByLocation(lat, lon, undefined, undefined, city);
      } else {
        res = await tenantApi.listTenants();
      }
      setClinics(res.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load clinics');
    } finally {
      setLoadingClinics(false);
    }
  }, []);

  // ── Detect location ──
  // showAlert=false on initial mount (silent fallback), true on user-initiated taps
  const detectLocation = useCallback(async (showAlert = true) => {
    setDetectingLocation(true);
    try {
      const loc = await getUserLocation();
      setUserLocation(loc);
      setShowLocationPicker(false); // close modal on success

      let city: string | undefined;
      try {
        const geoRes = await tenantApi.reverseGeocode(loc.lat, loc.lon);
        setLocationLabel(geoRes.data?.displayName || 'Your Location');
        city = geoRes.data?.city || undefined;
      } catch {
        setLocationLabel('Your Location');
      }
      setLocationCity(city);

      await fetchDoctors({
        lat: loc.lat,
        lon: loc.lon,
        city,
        specialization: selectedSpecialty || undefined,
      });
    } catch (err) {
      setLocationLabel('');
      setLocationCity(undefined);
      setShowLocationPicker(false);

      await fetchDoctors({ specialization: selectedSpecialty || undefined });

      if (!showAlert) return; // Silent mode on mount — just show fallback content

      const errorCode = getLocationErrorCode(err);
      setLocationErrorType(errorCode === 'PERMISSION_DENIED' ? 'permission' : 'unavailable');
    } finally {
      setDetectingLocation(false);
    }
  }, [fetchDoctors, selectedSpecialty]);

  // ── Auto-retry when returning from Settings ──
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && sentToSettingsRef.current) {
        sentToSettingsRef.current = false;
        detectLocation(true);
      }
    });
    return () => sub.remove();
  }, [detectLocation]);

  // ── Fetch popular cities on mount ──
  useEffect(() => {
    tenantApi.getPopularCities()
      .then((res) => setPopularCities(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    detectLocation(false); // Silent on first mount
  }, [detectLocation]);

  // ── Handle location select ──
  const handleLocationSelect = useCallback(
    async (lat: number, lon: number, label: string, city?: string) => {
      setUserLocation({ lat, lon });
      setLocationLabel(label);
      setLocationCity(city);
      setDoctorPage(1);
      setSelectedSpecialty(null);
      setSearchQuery('');

      if (tabIndex === 0) {
        await fetchDoctors({ lat, lon, city });
      } else {
        await fetchClinics(lat, lon, city);
      }
    },
    [tabIndex, fetchDoctors, fetchClinics],
  );

  // ── Tab switch ──
  const handleTabChange = useCallback(
    async (index: number) => {
      setTabIndex(index);
      setError(null);
      if (index === 1 && clinics.length === 0) {
        await fetchClinics(userLocation?.lat, userLocation?.lon, locationCity);
      }
    },
    [userLocation, clinics.length, locationCity, fetchClinics],
  );

  // ── Search with debounce ──
  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchQuery(text);
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

      searchTimeoutRef.current = setTimeout(async () => {
        setDoctorPage(1);
        if (tabIndex === 0) {
          await fetchDoctors({
            lat: userLocation?.lat,
            lon: userLocation?.lon,
            city: locationCity,
            search: text.trim() || undefined,
            specialization: selectedSpecialty || undefined,
          });
        } else {
          if (text.trim()) {
            const q = text.toLowerCase();
            const filtered = clinics.filter(
              (c) =>
                c.name.toLowerCase().includes(q) ||
                c.address?.city?.toLowerCase().includes(q) ||
                c.address?.locality?.toLowerCase().includes(q),
            );
            setClinics(filtered);
          } else {
            await fetchClinics(userLocation?.lat, userLocation?.lon, locationCity);
          }
        }
      }, 400);
    },
    [tabIndex, userLocation, locationCity, selectedSpecialty, clinics, fetchDoctors, fetchClinics],
  );

  // ── Specialty filter ──
  const handleSpecialtyTap = useCallback(
    async (specialty: string | null) => {
      const newSpec = specialty === selectedSpecialty ? null : specialty;
      setSelectedSpecialty(newSpec);
      setDoctorPage(1);

      await fetchDoctors({
        lat: userLocation?.lat,
        lon: userLocation?.lon,
        city: locationCity,
        search: searchQuery.trim() || undefined,
        specialization: newSpec || undefined,
      });
    },
    [selectedSpecialty, userLocation, locationCity, searchQuery, fetchDoctors],
  );

  // ── Load more ──
  const handleLoadMore = useCallback(async () => {
    const nextPage = doctorPage + 1;
    setDoctorPage(nextPage);

    await fetchDoctors({
      lat: userLocation?.lat,
      lon: userLocation?.lon,
      city: locationCity,
      search: searchQuery.trim() || undefined,
      specialization: selectedSpecialty || undefined,
      page: nextPage,
      append: true,
    });
  }, [doctorPage, userLocation, locationCity, searchQuery, selectedSpecialty, fetchDoctors]);

  const isLoading = tabIndex === 0 ? loadingDoctors : loadingClinics;

  return (
    <SafeScreen noPadding scroll>
      {/* ═══════ STICKY HEADER AREA ═══════ */}
      <View style={[styles.headerArea, { backgroundColor: colors.background, borderBottomColor: colors.borderLight }]}>
        {/* Top row: Back + title */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h3" style={{ flex: 1, marginLeft: 12 }}>
            Explore
          </Text>
          {locationLabel ? (
            <TouchableOpacity
              onPress={() => setShowLocationPicker(true)}
              style={[styles.locationChip, { backgroundColor: colors.primaryLight }]}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="map-marker" size={14} color={colors.primary} />
              <Text
                variant="caption"
                color={colors.primary}
                numberOfLines={1}
                style={{ marginLeft: 3, maxWidth: 100, fontWeight: '600' }}
              >
                {locationLabel}
              </Text>
            </TouchableOpacity>
          ) : !detectingLocation ? (
            <TouchableOpacity
              onPress={() => setShowLocationPicker(true)}
              style={[styles.locationChip, { backgroundColor: colors.backgroundSecondary }]}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="map-marker-plus-outline" size={14} color={colors.textSecondary} />
              <Text variant="caption" color={colors.textSecondary} style={{ marginLeft: 3 }}>
                Location
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Search bar */}
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.backgroundSecondary,
              borderColor: searchFocused ? colors.primary : colors.borderLight,
            },
          ]}
        >
          <MaterialCommunityIcons
            name="magnify"
            size={20}
            color={searchFocused ? colors.primary : colors.textTertiary}
          />
          <RNTextInput
            ref={searchInputRef}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder={tabIndex === 0 ? 'Search doctors, specialties...' : 'Search clinics...'}
            placeholderTextColor={colors.textTertiary}
            value={searchQuery}
            onChangeText={handleSearchChange}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => handleSearchChange('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Tab bar */}
        <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
          <TabBar
            tabs={['Doctors', 'Clinics']}
            activeIndex={tabIndex}
            onChange={handleTabChange}
            variant="pill"
          />
        </View>
      </View>

      {/* ═══════ CONTENT ═══════ */}
      <View style={styles.content}>
        {/* ── Specialty Chips (doctors tab only) ── */}
        {tabIndex === 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}
            style={styles.chipScrollWrap}
          >
            <TouchableOpacity
              onPress={() => handleSpecialtyTap(null)}
              activeOpacity={0.7}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selectedSpecialty === null ? colors.primary : colors.surface,
                  borderColor: selectedSpecialty === null ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                variant="labelSmall"
                color={selectedSpecialty === null ? '#fff' : colors.textSecondary}
              >
                All
              </Text>
            </TouchableOpacity>
            {SPECIALTIES.map((spec) => {
              const active = selectedSpecialty === spec.name;
              return (
                <TouchableOpacity
                  key={spec.name}
                  onPress={() => handleSpecialtyTap(spec.name)}
                  activeOpacity={0.7}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={spec.icon as any}
                    size={13}
                    color={active ? '#fff' : colors.textTertiary}
                  />
                  <Text
                    variant="labelSmall"
                    color={active ? '#fff' : colors.textSecondary}
                    style={{ marginLeft: 5 }}
                  >
                    {spec.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* ── Results ── */}
        {detectingLocation ? (
          <View style={styles.centerState}>
            <View style={[styles.stateIconCircle, { backgroundColor: colors.primaryLight }]}>
              <MaterialCommunityIcons name="crosshairs-gps" size={32} color={colors.primary} />
            </View>
            <Text variant="h4" style={{ marginTop: 16 }}>
              Finding your location...
            </Text>
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: 4 }}>
              We'll show doctors near you
            </Text>
          </View>
        ) : isLoading && (tabIndex === 0 ? doctors.length === 0 : clinics.length === 0) ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="body" color={colors.textSecondary} style={{ marginTop: 16 }}>
              {tabIndex === 0 ? 'Finding doctors...' : 'Finding clinics...'}
            </Text>
          </View>
        ) : error ? (
          <View style={{ paddingHorizontal: 20 }}>
            <EmptyState
              icon="alert-circle-outline"
              title="Something went wrong"
              description={error}
              actionLabel="Retry"
              onAction={() => {
                if (tabIndex === 0)
                  fetchDoctors({ lat: userLocation?.lat, lon: userLocation?.lon, city: locationCity });
                else fetchClinics(userLocation?.lat, userLocation?.lon, locationCity);
              }}
            />
          </View>
        ) : tabIndex === 0 ? (
          /* ══════ DOCTORS TAB ══════ */
          doctors.length === 0 ? (
            <View style={{ paddingHorizontal: 20 }}>
              <EmptyState
                icon="doctor"
                title="No doctors found"
                description={
                  selectedSpecialty
                    ? `No ${selectedSpecialty} doctors found. Try a different specialty or location.`
                    : 'No doctors found in this area. Try changing your location.'
                }
                actionLabel="Change Location"
                onAction={() => setShowLocationPicker(true)}
              />
            </View>
          ) : (
            <View style={styles.resultsSection}>
              {/* Results count */}
              <View style={styles.resultsHeader}>
                <Text variant="label" color={colors.textSecondary}>
                  {doctors.length} doctor{doctors.length !== 1 ? 's' : ''}
                </Text>
                {selectedSpecialty && (
                  <TouchableOpacity
                    onPress={() => handleSpecialtyTap(null)}
                    style={[styles.clearFilter, { backgroundColor: colors.errorLight }]}
                  >
                    <Text variant="caption" color={colors.error}>
                      Clear filter
                    </Text>
                    <MaterialCommunityIcons name="close" size={12} color={colors.error} style={{ marginLeft: 4 }} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Doctor list */}
              {doctors.map((doctor) => (
                <DoctorCard
                  key={doctor._id}
                  doctor={doctor}
                  colors={colors}
                  spacing={s}
                  onPress={() =>
                    navigation.navigate('DoctorDetail', {
                      doctorId: doctor._id,
                      clinicSlug: doctor.clinicSlug || '',
                      doctor: { ...doctor, clinicName: doctor.clinicName },
                    })
                  }
                />
              ))}

              {/* Load more */}
              {hasMoreDoctors && !loadingDoctors && (
                <Button
                  title="Load More Doctors"
                  onPress={handleLoadMore}
                  variant="outline"
                  size="md"
                  fullWidth
                  style={{ marginTop: 8 }}
                />
              )}
              {loadingDoctors && doctors.length > 0 && (
                <ActivityIndicator
                  size="small"
                  color={colors.primary}
                  style={{ marginTop: 12 }}
                />
              )}
            </View>
          )
        ) : (
          /* ══════ CLINICS TAB ══════ */
          clinics.length === 0 ? (
            <View style={{ paddingHorizontal: 20 }}>
              <EmptyState
                icon="hospital-building"
                title="No clinics found"
                description="No clinics found in this area. Try changing your location."
                actionLabel="Change Location"
                onAction={() => setShowLocationPicker(true)}
              />
            </View>
          ) : (
            <View style={styles.resultsSection}>
              <View style={styles.resultsHeader}>
                <Text variant="label" color={colors.textSecondary}>
                  {clinics.length} clinic{clinics.length !== 1 ? 's' : ''}
                </Text>
              </View>
              {clinics.map((clinic) => (
                <ClinicCard
                  key={clinic._id}
                  clinic={clinic}
                  colors={colors}
                  onPress={() => navigation.navigate('ClinicDetail', { slug: clinic.slug })}
                />
              ))}
            </View>
          )
        )}
      </View>

      <LocationPickerModal
        visible={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        onSelectLocation={handleLocationSelect}
        onDetectLocation={() => detectLocation(true)}
        detectingLocation={detectingLocation}
        popularCities={popularCities}
      />

      <LocationErrorSheet
        visible={locationErrorType !== null}
        errorType={locationErrorType}
        onClose={() => setLocationErrorType(null)}
        onTryAgain={() => {
          setLocationErrorType(null);
          detectLocation(true);
        }}
        onChooseManually={() => {
          setLocationErrorType(null);
          setShowLocationPicker(true);
        }}
        onOpenSettings={() => {
          sentToSettingsRef.current = true;
        }}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  /* ── Header Area ── */
  headerArea: {
    paddingTop: Platform.OS === 'ios' ? 0 : 4,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },

  /* ── Search ── */
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    marginLeft: 8,
    paddingVertical: 0,
  },

  /* ── Content ── */
  content: {
    paddingBottom: 40,
  },

  /* ── Chips ── */
  chipScrollWrap: {
    marginTop: 12,
  },
  chipScroll: {
    paddingHorizontal: 20,
    gap: 8,
    paddingVertical: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },

  /* ── Results ── */
  resultsSection: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  clearFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },

  /* ── Center state ── */
  centerState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  stateIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Doctor Card ── */
  doctorCardWrap: {
    marginBottom: 10,
  },
  doctorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  doctorCardLeft: {
    position: 'relative',
  },
  doctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ratingBadgeOnAvatar: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
  },
  ratingBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
    marginLeft: 2,
  },
  doctorCardCenter: {
    flex: 1,
    marginLeft: 14,
  },
  doctorMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  doctorStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  miniTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  doctorCardRight: {
    marginLeft: 8,
  },
  viewBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Clinic Card ── */
  clinicCardWrap: {
    marginBottom: 10,
  },
  clinicCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  clinicCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clinicLogo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  distancePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginLeft: 8,
  },
});
