import { apiClient, type Appointment } from './api';

export interface BookAppointmentData {
  business_id: string;
  name: string;
  phone: string;
  email?: string;
  preferred_date: string;
  preferred_time: string;
  reason: string;
  symptoms?: string;
  duration?: number;
}

export const appointmentService = {
  async check(patientId: string): Promise<{ appointments: Appointment[] }> {
    const response = await apiClient.get(`/public/patients/${patientId}/appointments`);
    return response.data;
  },

  async book(data: BookAppointmentData): Promise<{ success: boolean; appointment_id: string }> {
    const response = await apiClient.post(`/public/appointments`, data);
    return response.data;
  },

  async getAvailability(businessId: string, date: string): Promise<{ date: string, slots: string[] }> {
    const response = await apiClient.get(`/public/businesses/${businessId}/availability`, {
      params: { date }
    });
    return response.data;
  }
};
