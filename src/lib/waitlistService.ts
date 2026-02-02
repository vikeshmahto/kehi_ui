import axios from 'axios';

// Use same environment variable as api.ts for consistency
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://makayla-nonaromatic-claribel.ngrok-free.dev';

export interface WaitlistEntry {
  id: number;
  business_id: string;
  patient_id: string | null;
  patient_name: string;
  patient_phone: string;
  patient_email: string | null;
  preferred_date: string;
  preferred_time: string | null;
  preferred_time_range: string;
  service_requested: string;
  priority: number;
  status: 'waiting' | 'notified' | 'claimed' | 'expired' | 'cancelled';
  notified_at: string | null;
  expires_at: string | null;
  notes: string | null;
  created_at: string;
  created_by: string | null;
  created_by_email?: string | null;
}

export interface WaitlistFilters {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface WaitlistStats {
  total_waiting: number;
  total_notified: number;
  total_claimed: number;
  total_expired: number;
  claimed_today: number;
  avg_wait_hours: number | null;
}

const token = () => typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

const getHeaders = () => ({
  Authorization: `Bearer ${token()}`,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true'
});

// Helper function to convert snake_case frontend data to camelCase backend format
function toBackendFormat(entry: Partial<WaitlistEntry>): any {
  return {
    patientName: entry.patient_name,
    patientPhone: entry.patient_phone,
    patientEmail: entry.patient_email || undefined,
    preferredDate: entry.preferred_date,
    preferredTime: entry.preferred_time || undefined,
    preferredTimeRange: entry.preferred_time_range || 'any',
    serviceRequested: entry.service_requested,
    priority: entry.priority || 0,
    notes: entry.notes || undefined,
    status: entry.status
  };
}

export async function getWaitlist(filters?: WaitlistFilters) {
  const params = new URLSearchParams();
  if (filters?.page) params.append('page', filters.page.toString());
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.status) params.append('status', filters.status);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.sortBy) params.append('sortBy', filters.sortBy);
  if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder);

  const response = await axios.get(`${BASE_URL}/api/portal/waitlist?${params.toString()}`, {
    headers: getHeaders()
  });
  return response.data;
}

export async function getWaitlistEntry(id: number) {
  const response = await axios.get(`${BASE_URL}/api/portal/waitlist/${id}`, {
    headers: getHeaders()
  });
  return response.data;
}

export async function addToWaitlist(entry: Partial<WaitlistEntry>) {
  // Convert snake_case to camelCase for backend
  const payload = toBackendFormat(entry);
  const response = await axios.post(`${BASE_URL}/api/portal/waitlist`, payload, {
    headers: getHeaders()
  });
  return response.data;
}

export async function updateWaitlistEntry(id: number, entry: Partial<WaitlistEntry>) {
  // Convert snake_case to camelCase for backend
  const payload = toBackendFormat(entry);
  const response = await axios.patch(`${BASE_URL}/api/portal/waitlist/${id}`, payload, {
    headers: getHeaders()
  });
  return response.data;
}

export async function removeFromWaitlist(id: number) {
  const response = await axios.delete(`${BASE_URL}/api/portal/waitlist/${id}`, {
    headers: getHeaders()
  });
  return response.data;
}

export async function notifyWaitlistMember(id: number) {
  const response = await axios.post(`${BASE_URL}/api/portal/waitlist/${id}/notify`, {}, {
    headers: getHeaders()
  });
  return response.data;
}

export async function getWaitlistStats(): Promise<WaitlistStats> {
  const response = await axios.get(`${BASE_URL}/api/portal/waitlist/stats`, {
    headers: getHeaders()
  });
  return response.data;
}
