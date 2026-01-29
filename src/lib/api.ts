import axios from 'axios';

// Get API URL from environment variable
export const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://makayla-nonaromatic-claribel.ngrok-free.dev';
console.log('API BASE_URL:', BASE_URL);
const API_URL = `${BASE_URL}/api/portal`;

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',  // Required for ngrok tunnels
  },
  timeout: 30000,
});

// Request interceptor for Auth Token
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

// --- Helper Functions ---

// Get business ID from localStorage (handles different field names)
export const getStoredBusinessId = (): string | null => {
  if (typeof window === 'undefined') return null;

  const storedInfo = localStorage.getItem('business_info');
  if (!storedInfo) return null;

  try {
    const business = JSON.parse(storedInfo);
    // Handle different possible field names for ID
    return business.id || business._id || business.business_id || null;
  } catch (e) {
    console.error('Failed to parse business info:', e);
    return null;
  }
};

// Get full business info from localStorage
export const getStoredBusinessInfo = (): any | null => {
  if (typeof window === 'undefined') return null;

  const storedInfo = localStorage.getItem('business_info');
  if (!storedInfo) return null;

  try {
    return JSON.parse(storedInfo);
  } catch (e) {
    console.error('Failed to parse business info:', e);
    return null;
  }
};

// --- Owner APIs ---
export const ownerService = {
  async getOverview() {
    const response = await apiClient.get('/owner/overview');
    return response.data;
  },
  async listBusinesses(params: { page?: number; pageSize?: number; search?: string } = {}) {
    const response = await apiClient.get('/owner/businesses', { params });
    return response.data;
  },
  async updateBusiness(businessId: string, data: any) {
    const response = await apiClient.patch(`/owner/businesses/${businessId}`, data);
    return response.data;
  },
  async listAgents() {
    const response = await apiClient.get('/owner/agents');
    return response.data;
  },
  async addAgentAndBusiness(data: {
    agentName: string;
    agentEmail: string;
    businessName: string;
    businessEmail: string;
    businessPhone: string;
    aiConfig?: any;
    schedule?: any;
    services?: any;
  }) {
    const response = await apiClient.post('/owner/add-agent-business', data);
    return response.data;
  },
  async getAppointmentsByAgent(agentId: string, filters?: { status?: string; dateFrom?: string; dateTo?: string }) {
    const response = await apiClient.get(`/owner/agents/${agentId}/appointments`, { params: filters });
    return response.data;
  },
  async getCallLogsByAgent(agentId: string, filters?: { status?: string; dateFrom?: string; dateTo?: string }) {
    const response = await apiClient.get(`/owner/agents/${agentId}/calls`, { params: filters });
    return response.data;
  },
  async getPlatformActivity(limit?: number) {
    const response = await apiClient.get('/owner/activity', { params: { limit } });
    return response.data;
  },
  async addAgent(data: {
    agentName: string;
    agentEmail: string;
    agentPhone?: string;
    businessName: string;
    businessPhone: string;
    businessEmail?: string;
    businessAddress?: string;
    businessTimezone?: string;
    aiWelcomeGreeting?: string;
    aiAfterHoursMessage?: string;
    aiTone?: string;
    weeklyHours?: any;
    services?: any[];
  }) {
    const response = await apiClient.post('/owner/add-agent', data);
    return response.data;
  },
};

// --- Staff Management APIs (for Agents) ---
export const staffService = {
  async listStaff(agentId: string) {
    const response = await apiClient.get(`/agents/${agentId}/staff`);
    return response.data;
  },
  async addStaff(agentId: string, data: { name: string; email: string; permissions?: any; businessId: string }) {
    const response = await apiClient.post(`/agents/${agentId}/staff`, data);
    return response.data;
  },
  async updateStaff(staffId: string, data: { name?: string; permissions?: any; status?: string }) {
    const response = await apiClient.patch(`/staff/${staffId}`, data);
    return response.data;
  },
  async deleteStaff(staffId: string) {
    const response = await apiClient.delete(`/staff/${staffId}`);
    return response.data;
  },
  async toggleStaffStatus(staffId: string) {
    const response = await apiClient.post(`/staff/${staffId}/toggle-status`);
    return response.data;
  },
};

// --- Interfaces ---

export interface Business {
  id: string;
  name: string;
  email: string;
  phone?: string;
  website?: string;
  logo_url?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  timezone?: string;
  twilio_number?: string;
}

export interface AuthResponse {
  token: string;
  business: Business;
  role?: string;
  user?: any;
}

export interface Schedule {
  weekly_hours: Record<string, { open: string; close: string; closed: boolean; breaks: { start: string; end: string }[] }>;
  holidays: { id: string; date: string; name: string }[];
  settings: { buffer_time_minutes?: number };
}

export interface AISettings {
  greetings: {
    welcome: string;
    after_hours: string;
    holiday: string;
  };
  persona: {
    tone: string;
    pacing: string;
    formality: string;
  };
  pronunciation: {
    business_name: string;
    doctor_names: string;
    custom_terms: string;
  };
  department_greetings: Record<string, string>;
}

export interface Service {
  id: string;
  name: string;
  duration_minutes: number;
  price?: number;
  description?: string;
  active: boolean;
}

export interface Appointment {
  appointment_id: string;
  id?: string;
  business_id: string;
  service_name?: string;
  patient_name: string;
  patient_phone: string;
  patient_email?: string;
  date: string;
  time: string;
  scheduled_time: string;
  scheduled_at?: string;
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed';
  reason?: string;
  reason_for_visit?: string;
  symptoms?: string;
  duration_minutes: number;
}

// --- API Services ---

export const authService = {
  async signup(data: any): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/signup', data);
    return response.data;
  },

  async login(data: any): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/login', data);
    return response.data;
  },

  async me(): Promise<{ business: Business }> {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  async forgotPassword(email: string) {
    return apiClient.post('/auth/forgot-password', { email });
  },

  async resetPassword(token: string, new_password: string) {
    return apiClient.post('/auth/reset-password', { token, new_password });
  }
};

export const businessService = {
  async getProfile(id: string): Promise<Business> {
    const response = await apiClient.get(`/businesses/${id}`);
    return response.data;
  },

  async updateProfile(id: string, data: Partial<Business>): Promise<Business> {
    const response = await apiClient.patch(`/businesses/${id}`, data);
    return response.data;
  },

  async uploadLogo(formData: FormData): Promise<{ url: string }> {
    const response = await apiClient.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }
};

export const scheduleService = {
  async get(businessId: string): Promise<Schedule> {
    const response = await apiClient.get(`/businesses/${businessId}/schedule`);
    return response.data;
  },

  async update(businessId: string, data: Schedule): Promise<Schedule> {
    const response = await apiClient.patch(`/businesses/${businessId}/schedule`, data);
    return response.data;
  }
};

export const aiConfigService = {
  async get(businessId: string): Promise<AISettings> {
    const response = await apiClient.get(`/businesses/${businessId}/ai-settings`);
    return response.data;
  },

  async update(businessId: string, data: Partial<AISettings>): Promise<AISettings> {
    const response = await apiClient.patch(`/businesses/${businessId}/ai-settings`, data);
    return response.data;
  },

  async getVoices() {
    const response = await apiClient.get('/ai/voices');
    return response.data;
  }
};

export const servicesService = {
  async list(businessId: string): Promise<Service[]> {
    const response = await apiClient.get(`/businesses/${businessId}/services`);
    return response.data;
  },

  async create(businessId: string, data: Omit<Service, 'id'>): Promise<Service> {
    const response = await apiClient.post(`/businesses/${businessId}/services`, data);
    return response.data;
  },

  async update(serviceId: string, data: Partial<Service>): Promise<Service> {
    const response = await apiClient.patch(`/services/${serviceId}`, data);
    return response.data;
  },

  async delete(serviceId: string): Promise<void> {
    await apiClient.delete(`/services/${serviceId}`);
  }
};

export const publicBookingService = {
  async getAvailability(businessId: string, date: string): Promise<{ date: string, slots: string[] }> {
    const response = await apiClient.get(`/public/businesses/${businessId}/availability`, {
      params: { date }
    });
    return response.data;
  },

  async bookAppointment(data: any): Promise<{ success: boolean; appointment_id: string }> {
    const response = await apiClient.post(`/public/appointments`, data);
    return response.data;
  }
};

export const dashboardService = {
  async getCalls(businessId: string, params?: { limit?: number; page?: number; search?: string; outcome?: string }): Promise<any> {
    const response = await apiClient.get('/calls', { params: { business_id: businessId, ...params } });
    return response.data;
  },

  async getAppointments(businessId: string, params?: { date_range?: string; business_id?: string }): Promise<any> {
    const response = await apiClient.get('/appointments', { params: { business_id: businessId, ...params } });
    return response.data;
  },

  async getAnalytics(businessId: string, timeRange: string = '30d'): Promise<any> {
    const response = await apiClient.get(`/businesses/${businessId}/analytics`, {
      params: { time_range: timeRange }
    });
    return response.data;
  },

  async rescheduleAppointment(id: string, newDate: string, newTime: string) {
    return apiClient.post(`/appointments/${id}/reschedule`, { new_date: newDate, new_time: newTime });
  },

  async cancelAppointment(id: string, reason: string) {
    return apiClient.post(`/appointments/${id}/cancel`, { reason });
  }
};
