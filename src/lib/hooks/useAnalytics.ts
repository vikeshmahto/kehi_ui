/**
 * Custom hook for analytics and campaign funnel
 */

import { useQuery } from '@tanstack/react-query';
import {
  getCampaignFunnel,
  getCSATStats,
  type CampaignFunnelData,
} from '@/lib/analyticsService';

/**
 * Hook to fetch campaign funnel data
 */
export const useCampaignFunnel = (
  businessId: string,
  options?: {
    campaign_id?: string;
    start_date?: string;
    end_date?: string;
  }
) => {
  return useQuery({
    queryKey: ['campaign-funnel', businessId, options],
    queryFn: () => getCampaignFunnel(businessId, options),
    enabled: !!businessId,
  });
};

/**
 * Hook to fetch CSAT statistics
 */
export const useCSATStats = (businessId: string) => {
  return useQuery({
    queryKey: ['csat-stats', businessId],
    queryFn: () => getCSATStats(businessId),
    enabled: !!businessId,
  });
};
