import axios from 'axios';

// Use same environment variable as api.ts for consistency
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://makayla-nonaromatic-claribel.ngrok-free.dev';
// ngrok requires special header
const axiosConfig = {
  headers: {
    'ngrok-skip-browser-warning': 'true'
  }
};

export interface Template {
  id: number;
  business_id: string;
  name: string;
  category: string;
  channel: 'sms' | 'email' | 'voice';
  subject?: string;
  body: string;
  variables: string[];
  is_active: boolean;
  created_by: string | null;
  created_by_email?: string | null;
  created_at: string;
  updated_at: string;
  version?: number;
  timing_config?: {
    delay_value?: number;
    delay_unit?: 'minutes' | 'hours' | 'days';
  };
}

export interface TemplateFilters {
  page?: number;
  limit?: number;
  category?: string;
  channel?: string;
  search?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface Category {
  value: string;
  label: string;
}

const token = () => typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

const getHeaders = () => ({
  Authorization: `Bearer ${token()}`,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true'
});

export async function getTemplates(filters?: TemplateFilters) {
  const params = new URLSearchParams();
  if (filters?.page) params.append('page', filters.page.toString());
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.category) params.append('category', filters.category);
  if (filters?.channel) params.append('channel', filters.channel);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.isActive !== undefined) params.append('isActive', filters.isActive.toString());
  if (filters?.sortBy) params.append('sortBy', filters.sortBy);
  if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder);

  const response = await axios.get(`${BASE_URL}/api/portal/templates?${params.toString()}`, {
    headers: getHeaders()
  });
  return response.data;
}

export async function getTemplateById(id: number) {
  const response = await axios.get(`${BASE_URL}/api/portal/templates/${id}`, {
    headers: getHeaders()
  });
  return response.data;
}

export async function createTemplate(template: Partial<Template>) {
  const response = await axios.post(`${BASE_URL}/api/portal/templates`, template, {
    headers: getHeaders()
  });
  return response.data;
}

export async function updateTemplate(id: number, template: Partial<Template>) {
  const response = await axios.patch(`${BASE_URL}/api/portal/templates/${id}`, template, {
    headers: getHeaders()
  });
  return response.data;
}

export async function deleteTemplate(id: number) {
  const response = await axios.delete(`${BASE_URL}/api/portal/templates/${id}`, {
    headers: getHeaders()
  });
  return response.data;
}

export async function previewTemplate(id: number, variables: Record<string, string>) {
  const response = await axios.post(`${BASE_URL}/api/portal/templates/${id}/preview`, { variables }, {
    headers: getHeaders()
  });
  return response.data;
}

// Default categories - used as fallback if API returns empty
export const DEFAULT_CATEGORIES: Category[] = [
  { value: 'appointment_confirmation', label: 'Appointment Confirmation' },
  { value: 'appointment_reminder', label: 'Appointment Reminder' },
  { value: 'appointment_cancellation', label: 'Appointment Cancellation' },
  { value: 'appointment_reschedule', label: 'Appointment Reschedule' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'welcome', label: 'Welcome Message' },
  { value: 'thank_you', label: 'Thank You' },
  { value: 'feedback_request', label: 'Feedback Request' },
  { value: 'payment_reminder', label: 'Payment Reminder' },
  { value: 'waitlist', label: 'Waitlist Notification' },
  { value: 'promotion', label: 'Promotion / Marketing' },
  { value: 'holiday', label: 'Holiday Greeting' },
  { value: 'custom', label: 'Custom / Other' },
];

export async function getCategories(): Promise<{ categories: Category[] }> {
  try {
    const response = await axios.get(`${BASE_URL}/api/portal/templates/categories`, {
      headers: getHeaders()
    });
    // If API returns categories, use them; otherwise fallback to defaults
    const apiCategories = response.data?.categories || [];
    if (apiCategories.length > 0) {
      return { categories: apiCategories };
    }
    return { categories: DEFAULT_CATEGORIES };
  } catch (error) {
    console.warn('Failed to fetch categories from API, using defaults:', error);
    return { categories: DEFAULT_CATEGORIES };
  }
}
