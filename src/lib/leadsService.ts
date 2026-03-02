import { apiClient, BASE_URL } from './api';

export interface Campaign {
  campaign_id: string;
  name: string;
  status: 'pending' | 'active' | 'paused' | 'completed';
  csv_phase: string;
  created_at: string;
}

export interface CampaignStats {
  campaign: {
    name: string;
    status: string;
  };
  stats: {
    pending: number;
    completed: number;
    failed: number;
    [key: string]: number;
  };
}

export interface UploadResponse {
  message: string;
  campaign_id: string;
  total_rows: number;
  inserted_leads: number;
  duplicates_skipped: number;
}

export interface LeadsResponse {
  leads: any[];
  total: number;
  page: number;
  limit: number;
  lead_status?: string;
  lead_score?: string;
}

const CAMPAIGN_API_CONFIG = {
  baseURL: `${BASE_URL}/api`
};

export const leadsService = {
  // Upload a new campaign
  uploadCampaign: async (formData: FormData): Promise<UploadResponse> => {
    // Ensure content-type is set, though axios usually handles formData automatically
    const response = await apiClient.post('/campaigns/upload-v2', formData, {
      ...CAMPAIGN_API_CONFIG,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get all campaigns
  getCampaigns: async (): Promise<Campaign[]> => {
    const response = await apiClient.get('/campaigns', CAMPAIGN_API_CONFIG);
    return response.data;
  },

  // Update a campaign
  updateCampaign: async (id: string, data: Partial<Campaign>): Promise<Campaign> => {
    const response = await apiClient.put(`/campaigns/${id}`, data, CAMPAIGN_API_CONFIG);
    return response.data;
  },

  // Delete a campaign
  deleteCampaign: async (id: string): Promise<void> => {
    await apiClient.delete(`/campaigns/${id}`, CAMPAIGN_API_CONFIG);
  },

  // Get campaign statistics
  getCampaignStatistics: async (id: string): Promise<CampaignStats> => {
    const response = await apiClient.get(`/campaigns/${id}`, CAMPAIGN_API_CONFIG);
    return response.data;
  },

  // Get campaign leads (paginated)
  getCampaignLeads: async (id: string, page = 1, limit = 50, status?: string, search?: string, tags?: string[], segmentId?: string) => {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
    if (status && status !== 'All Statuses') params.append('status', status);
    if (search) params.append('search', search);
    if (tags && tags.length > 0) params.append('tags', tags.join(','));
    if (segmentId) params.append('segment_id', segmentId);

    const res = await apiClient.get<LeadsResponse>(`/campaigns/${id}/leads?${params.toString()}`, CAMPAIGN_API_CONFIG);
    return res.data;
  },

  // Get all leads (Global)
  getAllLeads: async (page = 1, limit = 50, status?: string, search?: string, tags?: string[], segmentId?: string) => {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
    if (status && status !== 'All Statuses') params.append('status', status);
    if (search) params.append('search', search);
    if (tags && tags.length > 0) params.append('tags', tags.join(','));
    if (segmentId) params.append('segment_id', segmentId);

    const res = await apiClient.get<{ leads: any[], total: number }>(`/campaigns/leads/all?${params.toString()}`, CAMPAIGN_API_CONFIG);
    return res.data;
  },

  // Start a campaign
  startCampaign: async (id: string, welcome_template_id?: number): Promise<void> => {
    await apiClient.post(`/campaigns/${id}/start`, { welcome_template_id }, CAMPAIGN_API_CONFIG);
  },

  // Update lead classification manually
  updateLeadClassification: async (leadId: string, score: string, status: string) => {
    const response = await apiClient.patch('/campaigns/leads/classification', {
      lead_id: leadId,
      lead_score: score,
      lead_status: status
    }, CAMPAIGN_API_CONFIG);
    return response.data;
  },

  // Tag a lead (and promote to patient if needed)
  tagLead: async (leadId: string, tagId: string) => {
    const response = await apiClient.post(`/campaigns/leads/${leadId}/tag`, {
      tag_id: tagId
    }, CAMPAIGN_API_CONFIG);
    return response.data;
  }
};
