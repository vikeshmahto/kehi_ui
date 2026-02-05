/**
 * Custom hook for link tracking operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createTrackingLink,
  getBusinessLinks,
  getLinkStats,
  deleteTrackingLink,
  type TrackingLink,
  type CreateLinkPayload,
} from '@/lib/linkTrackingService';

/**
 * Hook to fetch all links for a business
 */
export const useLinks = (businessId: string) => {
  return useQuery({
    queryKey: ['links', businessId],
    queryFn: () => getBusinessLinks(businessId),
    enabled: !!businessId,
  });
};

/**
 * Hook to fetch link statistics
 */
export const useLinkStats = (trackingId: string) => {
  return useQuery({
    queryKey: ['link-stats', trackingId],
    queryFn: () => getLinkStats(trackingId),
    enabled: !!trackingId,
  });
};

/**
 * Hook to create a new tracking link
 */
export const useCreateLink = (businessId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateLinkPayload) =>
      createTrackingLink(businessId, payload),
    onSuccess: () => {
      // Invalidate links query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['links', businessId] });
    },
  });
};

/**
 * Hook to delete a tracking link
 */
export const useDeleteLink = (businessId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trackingId: string) => deleteTrackingLink(trackingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links', businessId] });
    },
  });
};
