import publicClient from './publicClient';
import type { ApiResponse } from '../types/api';
import type { DoctorAvailability, AvailabilitySummary } from '../types/models';
import { qs } from './helpers';

export interface FeaturedDoctor {
  _id: string;
  name: string;
  specializations: string[];
  experienceYears?: number;
  averageRating?: number;
  totalReviews?: number;
  consultationFee?: number;
  acceptingNewPatients?: boolean;
  education?: Array<{ degree?: string; institution?: string; year?: number }>;
  bio?: string;
  photo?: string;
  clinicId: string;
  branchId?: string;
  branchName?: string;
  branchCode?: string;
}

export interface ClinicGroup {
  clinicName: string;
  clinicSlug: string;
  clinicCity: string;
  distanceKm?: number;
  doctors: FeaturedDoctor[];
}

export interface FeaturedDoctorFlat extends FeaturedDoctor {
  clinicName?: string;
  clinicSlug?: string;
  clinicCity?: string;
  distanceKm?: number;
}

export interface ClinicBranch {
  _id: string;
  name: string;
  code: string;
  address: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  phone?: string;
  email?: string;
  operatingHours: Array<{
    day: string;
    openTime: string;
    closeTime: string;
    isClosed: boolean;
  }>;
  doctorCount: number;
}

export const discoveryApi = {
  /** Search featured doctors — returns clinic-grouped when search/specialization present */
  searchDoctors: (params: {
    specialization?: string;
    search?: string;
    city?: string;
    lat?: number;
    lon?: number;
    page?: number;
    limit?: number;
  }): Promise<any> =>
    publicClient.get(`/public/featured-doctors${qs(params)}`),

  /** Get all doctors for a specific clinic */
  getClinicDoctors: (slug: string): Promise<ApiResponse<FeaturedDoctor[]>> =>
    publicClient.get(`/public/clinics/${slug}/doctors`),

  /** Get all branches for a specific clinic (public) */
  getClinicBranches: (slug: string): Promise<ApiResponse<ClinicBranch[]>> =>
    publicClient.get(`/public/clinics/${slug}/branches`),

  /** Get a single featured doctor by ID */
  getDoctor: (id: string): Promise<ApiResponse<FeaturedDoctor>> =>
    publicClient.get(`/public/featured-doctors/${id}`),

  /** Get doctor availability for a specific date (public) */
  getDoctorAvailability: (
    slug: string,
    doctorId: string,
    date: string,
    branchId?: string,
  ): Promise<ApiResponse<DoctorAvailability>> =>
    publicClient.get(
      `/public/clinics/${slug}/doctors/${doctorId}/availability?date=${date}${branchId ? `&branch=${branchId}` : ''}`,
    ),

  /** Get monthly availability summary for calendar heat map (public) */
  getDoctorAvailabilitySummary: (
    slug: string,
    doctorId: string,
    month: number,
    year: number,
    branchId?: string,
  ): Promise<ApiResponse<AvailabilitySummary>> =>
    publicClient.get(
      `/public/clinics/${slug}/doctors/${doctorId}/availability-summary?month=${month}&year=${year}${branchId ? `&branch=${branchId}` : ''}`,
    ),
};
