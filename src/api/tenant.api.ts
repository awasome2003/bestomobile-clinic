import publicClient from './publicClient';
import type { ApiResponse, PaginatedResponse } from '../types/api';
import { qs } from './helpers';

export interface Tenant {
  _id: string;
  name: string;
  slug: string;
  clinicCode?: string;
  email?: string;
  phone?: string;
  logo?: string;
  address?: {
    street?: string;
    locality?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  location?: {
    type: string;
    coordinates: [number, number];
  };
  distanceKm?: number;
  status: string;
  isActive: boolean;
}

export interface GeocodedLocation {
  locality: string;
  city: string;
  state: string;
  displayName: string;
}

export interface GeoSearchResult {
  displayName: string;
  locality: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
}

export interface PopularCity {
  city: string;
  state: string;
  clinicCount: number;
  lat: number;
  lon: number;
}

export const tenantApi = {
  /**
   * Fetch all available clinics/tenants (public endpoint)
   */
  listTenants: (): Promise<PaginatedResponse<Tenant>> =>
    publicClient.get('/public/tenants'),

  /**
   * Fetch clinics sorted by proximity to the given coordinates.
   * When `city` is provided, results are filtered by city name (no radius cap)
   * and coordinates are only used for distance sorting.
   */
  listTenantsByLocation: (
    lat: number, lon: number,
    radiusKm?: number, search?: string, city?: string,
  ): Promise<PaginatedResponse<Tenant>> =>
    publicClient.get(`/public/tenants${qs({ lat, lon, radius: radiusKm, search, city })}`),

  /**
   * Get tenant details by slug (public endpoint)
   */
  getTenantBySlug: (slug: string): Promise<ApiResponse<Tenant>> =>
    publicClient.get(`/public/tenants/${slug}`),

  /**
   * Reverse geocode: lat/lon → locality, city, state
   */
  reverseGeocode: (lat: number, lon: number): Promise<ApiResponse<GeocodedLocation>> =>
    publicClient.get(`/public/reverse-geocode?lat=${lat}&lon=${lon}`),

  /**
   * Forward geocode: area name → coordinates + locality info
   */
  geocodeSearch: (query: string): Promise<ApiResponse<GeoSearchResult[]>> =>
    publicClient.get(`/public/geocode-search?q=${encodeURIComponent(query)}`),

  /**
   * Fetch cities where active clinics exist, sorted by clinic count
   */
  getPopularCities: (): Promise<ApiResponse<PopularCity[]>> =>
    publicClient.get('/public/popular-cities'),
};
