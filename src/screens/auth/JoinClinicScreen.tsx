import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput as RNTextInput,
  Image,
  AppState,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { AuthStackParamList } from '../../types/navigation';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { Text, Button, TextInput, TabBar } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';
import { useAuthStore } from '../../store/auth.store';
import { tenantApi, type Tenant, type PopularCity } from '../../api/tenant.api';
import { authApi } from '../../api/auth.api';
import { getUserLocation, getLocationErrorCode } from '../../utils/geolocation';
import { LocationPickerModal } from '../../components/shared/LocationPickerModal';
import { LocationErrorSheet, type LocationErrorType } from '../../components/shared/LocationErrorSheet';
import { resolveMediaUrl } from '../../utils/media';

type Props = NativeStackScreenProps<AuthStackParamList, 'JoinClinic'>;

export function JoinClinicScreen({ navigation }: Props) {
  const { colors, spacing: s } = useTheme();
  const setClinicContext = useAuthStore((st) => st.setClinicContext);
  const [tabIndex, setTabIndex] = useState(0);

  // ── Location state ──
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('');
  const [locationCity, setLocationCity] = useState<string | undefined>(undefined);
  const [detectingLocation, setDetectingLocation] = useState(true);
  const [locationFailed, setLocationFailed] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locationErrorType, setLocationErrorType] = useState<LocationErrorType>(null);
  const [popularCities, setPopularCities] = useState<PopularCity[]>([]);
  const sentToSettingsRef = useRef(false);

  // ── Find Clinic tab state ──
  const [searchQuery, setSearchQuery] = useState('');
  const [clinics, setClinics] = useState<Tenant[]>([]);
  const [loadingClinics, setLoadingClinics] = useState(false);
  const [clinicError, setClinicError] = useState<string | null>(null);

  // ── I Have a Code tab state ──
  const [code, setCode] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [failedLogos, setFailedLogos] = useState<Set<string>>(new Set());

  // ── Fetch clinics — when city is known, filters by city name (no radius cap) ──
  const fetchClinicsNearby = useCallback(async (lat: number, lon: number, city?: string) => {
    setLoadingClinics(true);
    setClinicError(null);
    try {
      const response = await tenantApi.listTenantsByLocation(lat, lon, undefined, undefined, city);
      setClinics(response.data || []);
    } catch (err: any) {
      setClinicError(err.message || 'Failed to load clinics');
    } finally {
      setLoadingClinics(false);
    }
  }, []);

  // ── Reverse geocode location ──
  const resolveLocation = useCallback(async (lat: number, lon: number): Promise<string | undefined> => {
    try {
      const res = await tenantApi.reverseGeocode(lat, lon);
      setLocationLabel(res.data?.displayName || 'Your Location');
      return res.data?.city || undefined;
    } catch {
      setLocationLabel('Your Location');
      return undefined;
    }
  }, []);

  // ── Detect GPS location ──
  // showAlert=false on initial mount (silent fallback), true on user-initiated taps
  const detectLocation = useCallback(async (showAlert = true) => {
    setDetectingLocation(true);
    setLocationFailed(false);
    try {
      const loc = await getUserLocation();
      setUserLocation(loc);
      setShowLocationPicker(false); // close modal on success
      const city = await resolveLocation(loc.lat, loc.lon);
      setLocationCity(city);
      await fetchClinicsNearby(loc.lat, loc.lon, city);
    } catch (err) {
      setLocationFailed(true);
      setLocationCity(undefined);
      setShowLocationPicker(false);

      if (!showAlert) return; // Silent mode on mount — just show fallback UI

      const errorCode = getLocationErrorCode(err);
      setLocationErrorType(errorCode === 'PERMISSION_DENIED' ? 'permission' : 'unavailable');
    } finally {
      setDetectingLocation(false);
    }
  }, [resolveLocation, fetchClinicsNearby]);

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
    detectLocation(false); // Silent on first mount — no Alert, just fallback UI
  }, [detectLocation]);

  // ── Handle location selection ──
  const handleLocationSelect = useCallback(
    async (lat: number, lon: number, label: string, city?: string) => {
      setUserLocation({ lat, lon });
      setLocationLabel(label);
      setLocationCity(city);
      setLocationFailed(false);
      setSearchQuery('');
      if (!city && label && !label.includes(',')) {
        const resolvedCity = await resolveLocation(lat, lon);
        setLocationCity(resolvedCity);
        await fetchClinicsNearby(lat, lon, resolvedCity);
      } else {
        await fetchClinicsNearby(lat, lon, city);
      }
    },
    [resolveLocation, fetchClinicsNearby],
  );

  // ── Filter clinics ──
  const filteredClinics = clinics.filter((clinic) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      clinic.name.toLowerCase().includes(query) ||
      clinic.address?.locality?.toLowerCase().includes(query) ||
      clinic.address?.city?.toLowerCase().includes(query) ||
      clinic.address?.state?.toLowerCase().includes(query)
    );
  });

  // ── Select clinic ──
  const handleSelectClinic = useCallback(
    (clinic: Tenant) => {
      setClinicContext({
        slug: clinic.slug,
        clinicName: clinic.name,
        clinicLogo: clinic.logo || undefined,
        clinicCode: clinic.clinicCode || '',
        clinicId: clinic._id,
      });
      navigation.navigate('Register', {
        clinicId: clinic._id,
        clinicName: clinic.name,
        clinicCode: clinic.clinicCode || '',
        clinicLogo: clinic.logo || undefined,
      });
    },
    [navigation, setClinicContext],
  );

  // ── Resolve clinic code ──
  const handleCodeSubmit = useCallback(async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed || trimmed.length < 4) {
      setCodeError('Please enter a valid clinic code');
      return;
    }
    setCodeError('');
    setCodeLoading(true);
    try {
      const res = await authApi.resolveClinicCode(trimmed);
      if (!res.data.found || !res.data.clinicId) {
        setCodeError('Invalid clinic code. Please try again.');
        return;
      }
      setClinicContext({
        slug: '',
        clinicName: res.data.clinicName!,
        clinicLogo: res.data.clinicLogo,
        clinicCode: res.data.clinicCode!,
        clinicId: res.data.clinicId,
      });
      navigation.navigate('Register', {
        clinicId: res.data.clinicId,
        clinicName: res.data.clinicName!,
        clinicCode: res.data.clinicCode!,
        clinicLogo: res.data.clinicLogo || undefined,
      });
    } catch (err: any) {
      setCodeError(err.message || 'Something went wrong');
    } finally {
      setCodeLoading(false);
    }
  }, [code, navigation, setClinicContext]);

  // ═══════════════════════════════════
  // RENDER
  // ═══════════════════════════════════
  return (
    <SafeScreen scroll>
      {/* ── Header ── */}
      <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="h3">Join a Clinic</Text>
          <Text variant="caption" color={colors.textTertiary}>
            Find your clinic to get started
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('ClinicCode', { returnTo: 'Register' })}
          style={[styles.headerQrBtn, { backgroundColor: colors.primaryLight }]}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="qrcode-scan" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {/* ── Tabs ── */}
        <TabBar
          tabs={['Find Nearby', 'Enter Code']}
          activeIndex={tabIndex}
          onChange={setTabIndex}
          variant="pill"
        />

        {/* ══════════════════════════════
            TAB 1: FIND CLINIC
        ══════════════════════════════ */}
        {tabIndex === 0 && (
          <View style={{ marginTop: 16 }}>
            {detectingLocation ? (
              /* ── Detecting location ── */
              <View style={styles.stateContainer}>
                <View style={[styles.stateIcon, { backgroundColor: colors.primaryLight }]}>
                  <MaterialCommunityIcons name="crosshairs-gps" size={36} color={colors.primary} />
                </View>
                <Text variant="h4" style={{ marginTop: 20 }}>
                  Finding your location...
                </Text>
                <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 6, maxWidth: 260 }}>
                  Looking for clinics near you
                </Text>
              </View>
            ) : locationFailed && !userLocation ? (
              /* ── Location failed — guide user to enable or pick manually ── */
              <View style={styles.stateContainer}>
                <View style={[styles.stateIcon, { backgroundColor: colors.primaryLight }]}>
                  <MaterialCommunityIcons name="map-marker-radius-outline" size={36} color={colors.primary} />
                </View>
                <Text variant="h4" style={{ marginTop: 20 }}>
                  Where are you located?
                </Text>
                <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 6, maxWidth: 280 }}>
                  Enable location access to find clinics near you, or choose your city below.
                </Text>

                <Button
                  title="Enable Location Access"
                  onPress={() => detectLocation(true)}
                  size="md"
                  fullWidth
                  style={{ marginTop: 20 }}
                />

                <TouchableOpacity
                  onPress={() => setShowLocationPicker(true)}
                  style={[styles.searchLocationBtn, { borderColor: colors.border }]}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="magnify" size={18} color={colors.textTertiary} />
                  <Text variant="body" color={colors.textTertiary} style={{ marginLeft: 8, flex: 1 }}>
                    Search for your area...
                  </Text>
                </TouchableOpacity>

                {/* Popular cities */}
                {popularCities.length > 0 && (
                  <>
                    <Text variant="label" color={colors.textSecondary} style={{ marginTop: 24, alignSelf: 'flex-start' }}>
                      Cities with Clinics
                    </Text>
                    <View style={styles.cityGrid}>
                      {popularCities.map((city) => (
                        <TouchableOpacity
                          key={city.city}
                          onPress={() => handleLocationSelect(city.lat, city.lon, city.city, city.city)}
                          activeOpacity={0.7}
                          style={[styles.cityChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                        >
                          <MaterialCommunityIcons name="map-marker" size={14} color={colors.primary} />
                          <Text variant="labelSmall" style={{ marginLeft: 6 }}>{city.city}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
              </View>
            ) : (
              /* ── Clinic list ── */
              <>
                {/* Location bar + search */}
                <View style={[styles.locationBar, { backgroundColor: colors.primaryLight }]}>
                  <MaterialCommunityIcons name="map-marker" size={16} color={colors.primary} />
                  <Text variant="labelSmall" color={colors.primary} numberOfLines={1} style={{ flex: 1, marginLeft: 6 }}>
                    {locationLabel}
                  </Text>
                  <TouchableOpacity onPress={() => detectLocation(true)} style={{ marginRight: 8 }} activeOpacity={0.7}>
                    <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                      Refresh
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setShowLocationPicker(true)} activeOpacity={0.7}>
                    <Text variant="caption" color={colors.primary} style={{ fontWeight: '700' }}>
                      Change
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Search */}
                <View style={[styles.searchBar, { borderColor: colors.borderLight, backgroundColor: colors.backgroundSecondary }]}>
                  <MaterialCommunityIcons name="magnify" size={18} color={colors.textTertiary} />
                  <RNTextInput
                    style={[styles.searchInput, { color: colors.textPrimary }]}
                    placeholder="Search clinics..."
                    placeholderTextColor={colors.textTertiary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <MaterialCommunityIcons name="close-circle" size={16} color={colors.textTertiary} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Count */}
                <View style={styles.resultsMeta}>
                  <Text variant="caption" color={colors.textTertiary}>
                    {filteredClinics.length} clinic{filteredClinics.length !== 1 ? 's' : ''}
                    {locationCity ? ` in ${locationCity}` : ' nearby'}
                  </Text>
                </View>

                {/* Clinic cards */}
                {loadingClinics ? (
                  <View style={styles.stateContainer}>
                    <View style={[styles.stateIcon, { backgroundColor: colors.primaryLight }]}>
                      <MaterialCommunityIcons name="hospital-building" size={32} color={colors.primary} />
                    </View>
                    <Text variant="body" color={colors.textSecondary} style={{ marginTop: 16 }}>
                      Finding clinics nearby...
                    </Text>
                  </View>
                ) : clinicError ? (
                  <View style={styles.stateContainer}>
                    <View style={[styles.stateIcon, { backgroundColor: colors.errorLight }]}>
                      <MaterialCommunityIcons name="alert-circle-outline" size={32} color={colors.error} />
                    </View>
                    <Text variant="body" color={colors.textSecondary} style={{ marginTop: 12 }}>
                      {clinicError}
                    </Text>
                    <Button
                      title="Retry"
                      onPress={() => userLocation && fetchClinicsNearby(userLocation.lat, userLocation.lon, locationCity)}
                      variant="outline"
                      size="md"
                      style={{ marginTop: 12 }}
                    />
                  </View>
                ) : filteredClinics.length === 0 ? (
                  <View style={styles.stateContainer}>
                    <View style={[styles.stateIcon, { backgroundColor: colors.backgroundSecondary }]}>
                      <MaterialCommunityIcons name="hospital-marker" size={32} color={colors.textTertiary} />
                    </View>
                    <Text variant="h4" style={{ marginTop: 16 }}>
                      {searchQuery ? 'No results' : 'No clinics nearby'}
                    </Text>
                    <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 6, maxWidth: 260 }}>
                      {searchQuery ? 'Try a different search term' : 'Try a different location or enter a clinic code'}
                    </Text>
                    <Button
                      title="Change Location"
                      onPress={() => setShowLocationPicker(true)}
                      variant="outline"
                      size="md"
                      style={{ marginTop: 16 }}
                    />
                  </View>
                ) : (
                  <View style={styles.clinicList}>
                    {filteredClinics.map((clinic) => {
                      const addressParts = [clinic.address?.locality, clinic.address?.city].filter(Boolean);
                      return (
                        <View key={clinic._id} style={[styles.clinicCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                          <View style={styles.clinicCardTop}>
                            {clinic.logo && !failedLogos.has(clinic._id) ? (
                              <Image source={{ uri: resolveMediaUrl(clinic.logo) }} style={styles.clinicLogo} onError={() => setFailedLogos(prev => new Set(prev).add(clinic._id))} />
                            ) : (
                              <View style={[styles.clinicLogo, { backgroundColor: colors.primaryLight }]}>
                                <MaterialCommunityIcons name="hospital-building" size={22} color={colors.primary} />
                              </View>
                            )}
                            <View style={{ flex: 1, marginLeft: 14 }}>
                              <Text variant="h4" numberOfLines={1}>{clinic.name}</Text>
                              {addressParts.length > 0 && (
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                                  <MaterialCommunityIcons name="map-marker-outline" size={12} color={colors.textTertiary} />
                                  <Text variant="caption" color={colors.textTertiary} numberOfLines={1} style={{ marginLeft: 3, flex: 1 }}>
                                    {addressParts.join(', ')}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {clinic.distanceKm != null && (
                              <View style={[styles.distancePill, { backgroundColor: colors.primaryLight }]}>
                                <Text variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
                                  {clinic.distanceKm} km
                                </Text>
                              </View>
                            )}
                          </View>
                          <TouchableOpacity
                            onPress={() => handleSelectClinic(clinic)}
                            activeOpacity={0.7}
                            style={[styles.joinBtn, { backgroundColor: colors.primary }]}
                          >
                            <MaterialCommunityIcons name="plus" size={16} color="#fff" />
                            <Text variant="labelSmall" color="#fff" style={{ marginLeft: 6 }}>
                              Join This Clinic
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* ══════════════════════════════
            TAB 2: ENTER CODE
        ══════════════════════════════ */}
        {tabIndex === 1 && (
          <View style={styles.codeTab}>
            {/* Visual */}
            <View style={[styles.codeVisual, { backgroundColor: colors.primaryLight }]}>
              <MaterialCommunityIcons name="pound-box-outline" size={40} color={colors.primary} />
            </View>
            <Text variant="h3" style={{ marginTop: 20 }}>
              Enter Clinic Code
            </Text>
            <Text variant="body" color={colors.textSecondary} align="center" style={{ marginTop: 6, maxWidth: 300 }}>
              Your clinic gave you a code like{' '}
              <Text variant="label" color={colors.textPrimary}>SMILE2847</Text>
              {'. '}Look on your appointment card or ask the front desk.
            </Text>

            {/* Error */}
            {codeError ? (
              <View style={[styles.errorCard, { backgroundColor: colors.errorLight, borderColor: colors.error }]}>
                <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.error} />
                <Text variant="bodySmall" color={colors.error} style={{ marginLeft: 8, flex: 1 }}>
                  {codeError}
                </Text>
              </View>
            ) : null}

            {/* Input + Button */}
            <View style={{ marginTop: 24, width: '100%' }}>
              <TextInput
                label="Clinic Code"
                placeholder="e.g. SMILE2847"
                value={code}
                onChangeText={(t) => {
                  setCode(t.toUpperCase());
                  setCodeError('');
                }}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={10}
              />
              <Button
                title="Continue"
                onPress={handleCodeSubmit}
                loading={codeLoading}
                fullWidth
                style={{ marginTop: s.sm }}
              />
            </View>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: colors.borderLight }]} />
              <Text variant="caption" color={colors.textTertiary} style={{ marginHorizontal: 16 }}>
                OR
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.borderLight }]} />
            </View>

            {/* Scan QR */}
            <TouchableOpacity
              onPress={() => navigation.navigate('ClinicCode', { returnTo: 'Register' })}
              style={[styles.optionRow, { borderColor: colors.borderLight }]}
              activeOpacity={0.7}
            >
              <View style={[styles.optionIcon, { backgroundColor: colors.primaryLight }]}>
                <MaterialCommunityIcons name="qrcode-scan" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text variant="label">Scan QR Code</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  Point your camera at the clinic's QR
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
            </TouchableOpacity>

            {/* Sign in */}
            <TouchableOpacity
              onPress={() => navigation.navigate('UnifiedLogin')}
              style={[styles.optionRow, { borderColor: colors.borderLight, marginTop: 10 }]}
              activeOpacity={0.7}
            >
              <View style={[styles.optionIcon, { backgroundColor: colors.infoLight }]}>
                <MaterialCommunityIcons name="login" size={20} color={colors.info} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text variant="label">Already have an account?</Text>
                <Text variant="caption" color={colors.textTertiary}>
                  Sign in with your email
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        )}

        {/* ── Footer ── */}
        <View style={styles.footer}>
          <Text variant="body" color={colors.textTertiary}>
            Have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('UnifiedLogin')}>
            <Text variant="label" color={colors.primary}>
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerQrBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },

  /* ── State container ── */
  stateContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  stateIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Location bar ── */
  locationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  searchLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
  },

  /* ── Search ── */
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    marginLeft: 8,
    paddingVertical: 0,
  },

  /* ── Results meta ── */
  resultsMeta: {
    marginTop: 12,
    marginBottom: 8,
  },

  /* ── Clinic list ── */
  clinicList: {
    gap: 10,
  },
  clinicCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  clinicCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  clinicLogo: {
    width: 46,
    height: 46,
    borderRadius: 13,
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
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 14,
    marginBottom: 14,
    borderRadius: 10,
  },

  /* ── Code tab ── */
  codeTab: {
    alignItems: 'center',
    paddingTop: 32,
  },
  codeVisual: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
    width: '100%',
  },

  /* ── Divider ── */
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 20,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },

  /* ── Option rows ── */
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    width: '100%',
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── City grid ── */
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
  },

  /* ── Footer ── */
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    marginBottom: 16,
  },
});
