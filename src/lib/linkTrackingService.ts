/**
 * Link Tracking API Client
 * Handles all link tracking related API calls
 */

import { apiClient } from './api';

export interface TrackingLink {
  tracking_id: string;
  business_id: string;
  original_url: string;
  short_code: string;
  short_url: string;
  link_type?: string;
  patient_id?: string;
  campaign_id?: string;
  created_at: string;
  expires_at?: string;
  total_clicks?: number;
  unique_visitors?: number;
}

export interface LinkStats {
  total_clicks: number;
  unique_visitors: number;
  device_distribution: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  first_click: string | null;
  last_click: string | null;
  hourly_distribution: Array<{
    hour: number;
    clicks: number;
  }>;
}

export interface CreateLinkPayload {
  original_url: string;
  link_type?: string;
  patient_id?: string;
  campaign_id?: string;
  expires_in_days?: number;
}

/**
 * Create a new tracking link
 */
export const createTrackingLink = async (
  businessId: string,
  payload: CreateLinkPayload
): Promise<TrackingLink> => {
  const response = await apiClient.post(
    `/businesses/${businessId}/links`,
    payload
  );
  return response.data.link;
};

/**
 * Get all tracking links for a business
 */
export const getBusinessLinks = async (
  businessId: string,
  options?: {
    link_type?: string;
    limit?: number;
    offset?: number;
  }
): Promise<TrackingLink[]> => {
  const params = new URLSearchParams();
  if (options?.link_type) params.append('link_type', options.link_type);
  if (options?.limit) params.append('limit', options.limit.toString());
  if (options?.offset) params.append('offset', options.offset.toString());

  const response = await apiClient.get(
    `/businesses/${businessId}/links?${params.toString()}`
  );
  return response.data.links;
};

/**
 * Get statistics for a specific link
 */
export const getLinkStats = async (trackingId: string): Promise<LinkStats> => {
  const response = await apiClient.get(`/links/${trackingId}/stats`);
  return response.data.stats;
};

/**
 * Delete a tracking link
 */
export const deleteTrackingLink = async (trackingId: string): Promise<void> => {
  await apiClient.delete(`/links/${trackingId}`);
};
