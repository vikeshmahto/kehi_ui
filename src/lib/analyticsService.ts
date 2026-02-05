/**
 * Analytics API Client Extensions
 * Campaign funnel and advanced analytics
 */

import { apiClient } from './api';

export interface CampaignFunnelData {
  stages: {
    dialed: number;
    connected: number;
    engaged: number;
    qualified: number;
    booked: number;
  };
  conversion_rates: {
    dial_to_connect: number;
    connect_to_engage: number;
    engage_to_qualify: number;
    qualify_to_book: number;
    overall_booking_rate: number;
  };
}

export interface CSATStats {
  total_responses: number;
  average_rating: number;
  distribution: {
    [key: string]: number; // '1'-'5' => count
  };
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

/**
 * Get campaign funnel analytics
 */
export const getCampaignFunnel = async (
  businessId: string,
  options?: {
    campaign_id?: string;
    start_date?: string;
    end_date?: string;
  }
): Promise<CampaignFunnelData> => {
  const params = new URLSearchParams();
  if (options?.campaign_id) params.append('campaign_id', options.campaign_id);
  if (options?.start_date) params.append('start_date', options.start_date);
  if (options?.end_date) params.append('end_date', options.end_date);

  const response = await apiClient.get(
    `/businesses/${businessId}/analytics/campaign-funnel?${params.toString()}`
  );
  return response.data.data;
};

/**
 * Get CSAT survey statistics
 */
export const getCSATStats = async (businessId: string): Promise<CSATStats> => {
  const response = await apiClient.get(`/businesses/${businessId}/csat/stats`);
  return response.data.stats;
};
