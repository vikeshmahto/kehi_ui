/**
 * Custom hook for tier limits and restrictions
 */

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

export interface TierLimits {
  tier: string;
  limits: {
    calls_per_month: number | null;
    campaigns: number | null;
    staff_members: number | null;
    locations: number | null;
  };
  usage: {
    calls_this_month: number;
    campaigns: number;
    staff_members: number;
    locations: number;
  };
}

/**
 * Hook to fetch tier limits and current usage
 */
export const useTierLimits = (businessId: string) => {
  const [limits, setLimits] = useState<TierLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) return;

    const fetchLimits = async () => {
      try {
        setLoading(true);

        // Get business info which includes tier
        const businessRes = await apiClient.get(`/businesses/${businessId}`);
        const tier = businessRes.data.tier || 'free';

        // Fetch usage data from various endpoints
        const [campaignsRes, staffRes] = await Promise.all([
          apiClient.get(`/businesses/${businessId}/campaigns`).catch(() => ({ data: [] })),
          apiClient.get(`/businesses/${businessId}/staff`).catch(() => ({ data: [] })),
        ]);

        // Define tier limits (matches backend tiers.js)
        const tierLimitsMap: Record<string, any> = {
          free: {
            calls_per_month: 100,
            campaigns: 0,
            staff_members: 2,
            locations: 1,
          },
          tier1: {
            calls_per_month: 1000,
            campaigns: 5,
            staff_members: 5,
            locations: 3,
          },
          tier2: {
            calls_per_month: 10000,
            campaigns: 50,
            staff_members: 20,
            locations: 10,
          },
          enterprise: {
            calls_per_month: null,
            campaigns: null,
            staff_members: null,
            locations: null,
          },
        };

        setLimits({
          tier,
          limits: tierLimitsMap[tier] || tierLimitsMap.free,
          usage: {
            calls_this_month: 0, // TODO: Fetch from analytics
            campaigns: campaignsRes.data?.length || 0,
            staff_members: staffRes.data?.length || 0,
            locations: 1, // TODO: Fetch actual locations count
          },
        });
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLimits();
  }, [businessId]);

  return { limits, loading, error };
};

/**
 * Check if user can perform an action based on tier limits
 */
export const useCanPerformAction = (
  businessId: string,
  action: 'create_campaign' | 'add_staff' | 'add_location'
) => {
  const { limits } = useTierLimits(businessId);

  if (!limits) return false;

  switch (action) {
    case 'create_campaign':
      return (
        limits.limits.campaigns === null ||
        limits.usage.campaigns < limits.limits.campaigns
      );
    case 'add_staff':
      return (
        limits.limits.staff_members === null ||
        limits.usage.staff_members < limits.limits.staff_members
      );
    case 'add_location':
      return (
        limits.limits.locations === null ||
        limits.usage.locations < limits.limits.locations
      );
    default:
      return false;
  }
};
