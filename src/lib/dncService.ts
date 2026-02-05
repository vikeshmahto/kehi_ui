import axios from 'axios';

// Use same environment variable as api.ts for consistency
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://makayla-nonaromatic-claribel.ngrok-free.dev';

export interface DNCEntry {
  id: number;
  business_id: string;
  phone_number: string;
  reason: string | null;
  source: 'manual' | 'opt_out' | 'campaign' | 'complaint';
  added_by: string | null;
  added_by_email?: string | null;
  added_at: string;
  notes: string | null;
}

export interface DNCListResponse {
  data: DNCEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DNCFilters {
  page?: number;
  limit?: number;
  source?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface BulkImportResult {
  message: string;
  results: {
    total: number;
    success: number;
    skipped: number;
    failed: number;
    errors: Array<{ phoneNumber: string; error: string }>;
  };
}

const token = () => typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

const getHeaders = () => ({
  Authorization: `Bearer ${token()}`,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true'
});

/**
 * Get DNC list with pagination and filters
 */
export async function getDNCList(filters?: DNCFilters): Promise<DNCListResponse> {
  const params = new URLSearchParams();
  if (filters?.page) params.append('page', filters.page.toString());
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.source) params.append('source', filters.source);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.sortBy) params.append('sortBy', filters.sortBy);
  if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder);

  const response = await axios.get(`${BASE_URL}/api/portal/dnc?${params.toString()}`, {
    headers: getHeaders()
  });

  return response.data;
}

/**
 * Add a single number to DNC list
 */
export async function addToDNC(
  phoneNumber: string,
  reason: string,
  source?: string,
  notes?: string
): Promise<{ message: string; entry: DNCEntry }> {
  const response = await axios.post(
    `${BASE_URL}/api/portal/dnc`,
    {
      phoneNumber,
      reason,
      source: source || 'manual',
      notes
    },
    {
      headers: getHeaders()
    }
  );

  return response.data;
}

/**
 * Bulk import DNC numbers from CSV
 */
export async function bulkImportDNC(
  csvData: string,
  source?: string,
  reason?: string
): Promise<BulkImportResult> {
  const response = await axios.post(
    `${BASE_URL}/api/portal/dnc/bulk`,
    {
      csvData,
      source: source || 'manual',
      reason: reason || 'Bulk import'
    },
    {
      headers: getHeaders()
    }
  );

  return response.data;
}

/**
 * Remove a number from DNC list
 */
export async function removeDNC(id: number): Promise<{ message: string }> {
  const response = await axios.delete(`${BASE_URL}/api/portal/dnc/${id}`, {
    headers: getHeaders()
  });

  return response.data;
}

/**
 * Check if a phone number is on DNC list
 */
export async function checkDNC(phoneNumber: string): Promise<{
  phoneNumber: string;
  isDNC: boolean;
  message: string;
}> {
  const response = await axios.get(`${BASE_URL}/api/portal/dnc/check/${phoneNumber}`, {
    headers: getHeaders()
  });

  return response.data;
}

/**
 * Export DNC list to CSV
 */
export async function exportDNC(): Promise<Blob> {
  const response = await axios.get(`${BASE_URL}/api/portal/dnc/export`, {
    headers: getHeaders(),
    responseType: 'blob'
  });

  return response.data;
}

/**
 * Helper function to download exported CSV
 */
export function downloadDNCExport(csvBlob: Blob) {
  const url = window.URL.createObjectURL(csvBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dnc-list-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
