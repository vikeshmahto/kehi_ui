import axios from 'axios'

// Get API URL from environment variable
export const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  'https://makayla-nonaromatic-claribel.ngrok-free.dev'
console.log('API BASE_URL:', BASE_URL)
const API_URL = `${BASE_URL}/api/portal`

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true', // Required for ngrok tunnels
  },
  timeout: 30000,
})

// Request interceptor for Auth Token
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      try {
        const token = localStorage.getItem('auth_token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }

        // [NEW] Include x-business-id for owners if present in localStorage
        const activeBusinessId = localStorage.getItem('active_business_id')
        if (activeBusinessId) {
          config.headers['x-business-id'] = activeBusinessId
        }
      } catch (error) {
        console.error('[API] Error accessing localStorage:', error)
        // Continue without auth headers if localStorage fails
      }
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // 1. TIER UPGRADE INTERCEPTOR
    if (
      error.response?.data?.upgrade_required ||
      error.response?.data?.error?.includes('TIER2')
    ) {
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('show-toast', {
          detail: {
            message:
              error.response?.data?.error ||
              'This feature requires a premium subscription.',
            type: 'upgrade',
            duration: 8000,
            action: {
              label: 'Upgrade Now',
              url: '/dashboard/owner-billing',
            },
          },
        })
        window.dispatchEvent(event)
      }
      // Return rejected promise but handle gracefully in UI if needed?
      // Usually we still want the caller to know it failed.
      return Promise.reject(error)
    }

    // 2. SESSION EXPIRATION INTERCEPTOR
    // Check multiple conditions for forced logout
    const shouldForceLogout =
      error.response?.data?.forceLogout === true ||
      error.response?.data?.error?.includes('Session expired based on HIPAA') ||
      error.response?.data?.error?.includes('session expired') ||
      (error.response?.status === 401 &&
        error.response?.data?.error?.toLowerCase().includes('expired'))

    if (shouldForceLogout) {
      console.warn(
        '[Security] Session expired based on HIPAA policy. Forcing logout.'
      )

      if (typeof window !== 'undefined') {
        try {
          // Clear ALL auth-related data immediately
          localStorage.clear()
          sessionStorage.clear()
        } catch (error) {
          console.error('[API] Error clearing storage:', error)
        }

        // Immediately redirect - no delays
        window.location.replace('/login?expired=true')
      }

      // Still reject the promise to prevent any further processing
      return Promise.reject(new Error('Session expired - logged out'))
    }

    return Promise.reject(error)
  }
)

// --- Helper Functions ---

// Get business ID from localStorage (handles different field names)
export const getStoredBusinessId = (): string | null => {
  if (typeof window === 'undefined') return null

  try {
    const storedInfo = localStorage.getItem('business_info')
    if (!storedInfo) return null

    const business = JSON.parse(storedInfo)
    // Handle different possible field names for ID
    return business.id || business._id || business.business_id || null
  } catch (e) {
    console.error('Failed to access or parse business info:', e)
    return null
  }
}

// Get full business info from localStorage
export const getStoredBusinessInfo = (): any | null => {
  if (typeof window === 'undefined') return null

  try {
    const storedInfo = localStorage.getItem('business_info')
    if (!storedInfo) return null

    return JSON.parse(storedInfo)
  } catch (e) {
    console.error('Failed to access or parse business info:', e)
    return null
  }
}

// --- Owner APIs ---
export const ownerService = {
  async getOverview() {
    const response = await apiClient.get('/owner/overview')
    return response.data
  },
  async listBusinesses(
    params: { page?: number; pageSize?: number; search?: string } = {}
  ) {
    const response = await apiClient.get('/owner/businesses', { params })
    return response.data
  },
  async getBusiness(businessId: string) {
    const response = await apiClient.get(`/owner/businesses/${businessId}`)
    return response.data
  },
  async updateBusiness(businessId: string, data: any) {
    const response = await apiClient.patch(
      `/owner/businesses/${businessId}`,
      data
    )
    return response.data
  },
  async listAgents() {
    const response = await apiClient.get('/owner/agents')
    return response.data
  },
  async addAgentAndBusiness(data: {
    agentName: string
    agentEmail: string
    businessName: string
    businessEmail: string
    businessPhone: string
    aiConfig?: any
    schedule?: any
    services?: any
  }) {
    const response = await apiClient.post('/owner/add-agent-business', data)
    return response.data
  },
  async getAppointmentsByAgent(
    agentId: string,
    filters?: { status?: string; dateFrom?: string; dateTo?: string }
  ) {
    const response = await apiClient.get(
      `/owner/agents/${agentId}/appointments`,
      { params: filters }
    )
    return response.data
  },
  async getCallLogsByAgent(
    agentId: string,
    filters?: { status?: string; dateFrom?: string; dateTo?: string }
  ) {
    const response = await apiClient.get(`/owner/agents/${agentId}/calls`, {
      params: filters,
    })
    return response.data
  },
  async getPlatformActivity(limit?: number) {
    const response = await apiClient.get('/owner/activity', {
      params: { limit },
    })
    return response.data
  },
  async addAgent(data: {
    agentName: string
    agentEmail: string
    agentPhone?: string
    businessName: string
    businessPhone: string
    businessEmail?: string
    businessAddress?: string
    businessTimezone?: string
    aiWelcomeGreeting?: string
    aiAfterHoursMessage?: string
    aiTone?: string
    weeklyHours?: any
    services?: any[]
  }) {
    const response = await apiClient.post('/owner/add-agent', data)
    return response.data
  },
}

// --- Staff Management APIs (for Agents) ---
export const staffService = {
  async listStaff(agentId: string) {
    const response = await apiClient.get(`/agents/${agentId}/staff`)
    return response.data
  },
  async addStaff(
    agentId: string,
    data: { name: string; email: string; permissions?: any; businessId: string }
  ) {
    const response = await apiClient.post(`/agents/${agentId}/staff`, data)
    return response.data
  },
  async updateStaff(
    staffId: string,
    data: { name?: string; permissions?: any; status?: string }
  ) {
    const response = await apiClient.patch(`/staff/${staffId}`, data)
    return response.data
  },
  async deleteStaff(staffId: string) {
    const response = await apiClient.delete(`/staff/${staffId}`)
    return response.data
  },
  async toggleStaffStatus(staffId: string) {
    const response = await apiClient.post(`/staff/${staffId}/toggle-status`)
    return response.data
  },
}

// --- Interfaces ---

export interface Business {
  id: string
  name: string
  email: string
  phone?: string
  website?: string
  logo_url?: string
  industry?: string
  address?: {
    street: string
    city: string
    state: string
    zip: string
  }
  timezone?: string
  twilio_number?: string
}

export interface AuthResponse {
  token: string
  business: Business
  role?: string
  user?: any
}

export interface Schedule {
  weekly_hours: Record<
    string,
    {
      open: string
      close: string
      closed: boolean
      breaks: { start: string; end: string }[]
    }
  >
  holidays: { id: string; date: string; name: string }[]
  settings: { buffer_time_minutes?: number }
}

export interface AISettings {
  greetings: {
    welcome: string
    after_hours: string
    holiday: string
  }
  persona: {
    tone: string
    pacing: string
    formality: string
  }
  pronunciation: {
    business_name: string
    doctor_names: string
    custom_terms: string
  }
  department_greetings: Record<string, string>
}

export interface Service {
  id: string
  service_id?: string
  name: string
  duration_minutes: number
  price?: number
  description?: string
  active: boolean
  locationIds?: number[]
}

export interface Appointment {
  appointment_id: string
  id?: string
  business_id: string
  service_name?: string
  patient_name: string
  patient_phone: string
  patient_email?: string
  date: string
  time: string
  scheduled_time: string
  scheduled_at?: string
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed'
  reason?: string
  reason_for_visit?: string
  symptoms?: string
  duration_minutes: number
}

// --- API Services ---

export const authService = {
  async signup(data: any): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/signup', data)
    return response.data
  },

  async login(data: any): Promise<AuthResponse> {
    const response = await apiClient.post('/auth/login', data)
    return response.data
  },

  async me(): Promise<{
    role: string
    user_id: string
    business_id: string
    user: any
    business: Business | null
  }> {
    const response = await apiClient.get('/auth/me')
    return response.data
  },

  async checkEmail(email: string): Promise<{ exists: boolean }> {
    const response = await apiClient.post('/auth/check-email', { email })
    return response.data
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await apiClient.post('/auth/forgot-password', { email })
    return response.data
  },

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const response = await apiClient.post('/auth/reset-password', {
      token,
      newPassword,
    })
    return response.data
  },

  // OTP-based password reset flow
  async sendOtp(
    email: string
  ): Promise<{ message: string; expiresIn: number }> {
    const response = await apiClient.post('/auth/send-otp', { email })
    return response.data
  },

  async verifyOtp(
    email: string,
    otp: string
  ): Promise<{
    message: string
    resetToken: string
    expiresIn: number
  }> {
    const response = await apiClient.post('/auth/verify-otp', { email, otp })
    return response.data
  },

  async resetPasswordWithOtp(
    resetToken: string,
    newPassword: string
  ): Promise<{ message: string; testMode?: boolean }> {
    const response = await apiClient.post('/auth/reset-password-otp', {
      resetToken,
      newPassword,
    })
    return response.data
  },

  async staffForgotPassword(email: string): Promise<{ message: string }> {
    const response = await apiClient.post('/staff/forgot-password', { email })
    return response.data
  },

  async staffResetPassword(
    token: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const response = await apiClient.post('/staff/reset-password', {
      token,
      newPassword,
    })
    return response.data
  },

  async verifyPassword(
    password: string
  ): Promise<{ valid: boolean; message?: string }> {
    const response = await apiClient.post('/auth/verify-password', { password })
    return response.data
  },

  async deleteAccount(password: string): Promise<{
    message: string
    recovery_deadline: string
    recovery_days: number
  }> {
    const response = await apiClient.post('/auth/delete-account', { password })
    return response.data
  },

  async initiateRecovery(
    email: string,
    password: string
  ): Promise<{ message: string }> {
    const response = await apiClient.post('/auth/initiate-recovery', {
      email,
      password,
    })
    return response.data
  },

  async verifyRecovery(
    token: string,
    newPassword: string
  ): Promise<{
    message: string
    token: string
    user: any
    business?: any
    role?: string
  }> {
    const response = await apiClient.post('/auth/verify-recovery', {
      token,
      newPassword,
    })
    return response.data
  },

  // OTP-based account recovery
  async initiateRecoveryOtp(
    email: string,
    password: string
  ): Promise<{ message: string; expiresIn: number }> {
    const response = await apiClient.post('/auth/initiate-recovery-otp', {
      email,
      password,
    })
    return response.data
  },

  async verifyRecoveryOtp(
    email: string,
    otp: string
  ): Promise<{
    message: string
    token: string
    user: any
    business?: any
    role?: string
  }> {
    const response = await apiClient.post('/auth/verify-recovery-otp', {
      email,
      otp,
    })
    return response.data
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const response = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword,
    })
    return response.data
  },

  // Email verification for signup
  async sendVerificationEmail(
    email: string
  ): Promise<{ message: string; expiresIn: number }> {
    const response = await apiClient.post('/auth/send-verification-email', {
      email,
    })
    return response.data
  },

  async verifyEmail(
    email: string,
    otp: string
  ): Promise<{
    message: string
    verified: boolean
    verificationToken: string
    expiresIn: number
  }> {
    const response = await apiClient.post('/auth/verify-email', {
      email,
      otp,
    })
    return response.data
  },
}

export const twilioService = {
  async getAvailableNumbers(areaCode: string) {
    const response = await apiClient.get('/twilio/available-numbers', {
      params: { areaCode, limit: 10 },
    })
    return response.data
  },
  async searchNumbers(areaCode: string) {
    return this.getAvailableNumbers(areaCode)
  },
}

export const businessService = {
  async getProfile(id: string): Promise<Business> {
    const response = await apiClient.get(`/businesses/${id}`)
    return response.data
  },

  async updateProfile(id: string, data: Partial<Business>): Promise<Business> {
    const response = await apiClient.patch(`/businesses/${id}`, data)
    return response.data
  },

  async uploadLogo(formData: FormData): Promise<{ url: string }> {
    const response = await apiClient.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async autoPopulate(
    id: string,
    url: string
  ): Promise<{ success: boolean; scraped_data: any; business: Business }> {
    const response = await apiClient.post(`/businesses/${id}/auto-populate`, {
      url,
    })
    return response.data
  },
}

export const scheduleService = {
  async get(businessId: string): Promise<Schedule> {
    const response = await apiClient.get(`/businesses/${businessId}/schedule`)
    return response.data
  },

  async update(businessId: string, data: Schedule): Promise<Schedule> {
    const response = await apiClient.patch(
      `/businesses/${businessId}/schedule`,
      data
    )
    return response.data
  },
}

export const aiConfigService = {
  async get(businessId: string): Promise<AISettings> {
    const response = await apiClient.get(
      `/businesses/${businessId}/ai-settings`
    )
    return response.data
  },

  async update(
    businessId: string,
    data: Partial<AISettings>
  ): Promise<AISettings> {
    const response = await apiClient.patch(
      `/businesses/${businessId}/ai-settings`,
      data
    )
    return response.data
  },

  async getVoices() {
    const response = await apiClient.get('/ai/voices')
    return response.data
  },
}

export const servicesService = {
  async list(businessId: string): Promise<Service[]> {
    const response = await apiClient.get(`/businesses/${businessId}/services`)
    return response.data
  },

  async create(
    businessId: string,
    data: Omit<Service, 'id'>
  ): Promise<Service> {
    const response = await apiClient.post(
      `/businesses/${businessId}/services`,
      data
    )
    return response.data
  },

  async update(serviceId: string, data: Partial<Service>): Promise<Service> {
    const response = await apiClient.patch(`/services/${serviceId}`, data)
    return response.data
  },

  async delete(serviceId: string): Promise<void> {
    await apiClient.delete(`/services/${serviceId}`)
  },
}

export const publicBookingService = {
  async getAvailability(
    businessId: string,
    date: string
  ): Promise<{ date: string; slots: string[] }> {
    const response = await apiClient.get(
      `/public/businesses/${businessId}/availability`,
      {
        params: { date },
      }
    )
    return response.data
  },

  async bookAppointment(
    data: any
  ): Promise<{ success: boolean; appointment_id: string }> {
    const response = await apiClient.post(`/public/appointments`, data)
    return response.data
  },
}

// Knowledge Base
export const knowledgeBaseService = {
  list: async (businessId: string) => {
    const response = await apiClient.get(
      `/businesses/${businessId}/knowledge-base`
    )
    return response.data
  },
  create: async (businessId: string, data: any) => {
    const response = await apiClient.post(
      `/businesses/${businessId}/knowledge-base`,
      data
    )
    return response.data
  },
  update: async (businessId: string, kbId: string, data: any) => {
    const response = await apiClient.patch(
      `/businesses/${businessId}/knowledge-base/${kbId}`,
      data
    )
    return response.data
  },
  delete: async (businessId: string, kbId: string) => {
    const response = await apiClient.delete(
      `/businesses/${businessId}/knowledge-base/${kbId}`
    )
    return response.data
  },
}

export const dashboardService = {
  async getCalls(
    businessId: string,
    params?: {
      limit?: number
      page?: number
      search?: string
      outcome?: string
    }
  ): Promise<any> {
    const response = await apiClient.get('/calls', {
      params: { business_id: businessId, ...params },
    })
    return response.data
  },

  async getAppointments(
    businessId: string,
    params?: { date_range?: string; business_id?: string }
  ): Promise<any> {
    const response = await apiClient.get('/appointments', {
      params: { business_id: businessId, ...params },
    })
    return response.data
  },

  async getAnalytics(
    businessId: string,
    timeRange: string = '30d'
  ): Promise<any> {
    const response = await apiClient.get(
      `/businesses/${businessId}/analytics`,
      {
        params: { time_range: timeRange },
      }
    )
    return response.data
  },

  async rescheduleAppointment(id: string, newDate: string, newTime: string) {
    return apiClient.post(`/appointments/${id}/reschedule`, {
      new_date: newDate,
      new_time: newTime,
    })
  },

  async cancelAppointment(id: string, reason: string) {
    return apiClient.post(`/appointments/${id}/cancel`, { reason })
  },

  async updateAppointmentStatus(id: string, status: string) {
    return apiClient.patch(`/appointments/${id}/status`, { status })
  },

  async deleteAppointment(id: string) {
    return apiClient.delete(`/appointments/${id}`)
  },

  async syncCalls(businessId: string, hours: number = 24) {
    const response = await apiClient.post(
      `/businesses/${businessId}/calls/sync`,
      {},
      { params: { hours } }
    )
    return response.data
  },
}

export const locationService = {
  async list(params?: { business_id?: string }) {
    const response = await apiClient.get('/locations', { params })
    return response.data
  },
  async create(data: any) {
    const response = await apiClient.post('/locations', data)
    return response.data
  },
  async update(id: string, data: any) {
    const response = await apiClient.patch(`/locations/${id}`, data)
    return response.data
  },
  async delete(id: string) {
    const response = await apiClient.delete(`/locations/${id}`)
    return response.data
  },
}

export const integrationService = {
  async getGoogleAuthUrl(locationId?: string) {
    const response = await apiClient.get('/integrations/google/auth-url', {
      params: { location_id: locationId },
    })
    return response.data
  },
  async getOutlookAuthUrl(locationId?: string) {
    const response = await apiClient.get('/integrations/outlook/auth-url', {
      params: { location_id: locationId },
    })
    return response.data
  },
  async list() {
    const response = await apiClient.get('/integrations')
    return response.data
  },
  async disconnect(id: string) {
    const response = await apiClient.delete(`/integrations/${id}`)
    return response.data
  },
}

export const ringGroupService = {
  async list() {
    const response = await apiClient.get('/ring-groups')
    return response.data
  },
  async create(data: any) {
    const response = await apiClient.post('/ring-groups', data)
    return response.data
  },
  async update(id: string, data: any) {
    const response = await apiClient.put(`/ring-groups/${id}`, data)
    return response.data
  },
  async delete(id: string) {
    const response = await apiClient.delete(`/ring-groups/${id}`)
    return response.data
  },
}

export const masterResetService = {
  async reset(
    businessId: string,
    password: string
  ): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post(
      `/businesses/${businessId}/master-reset`,
      {
        confirm: true,
        password,
      }
    )
    return response.data
  },
}
