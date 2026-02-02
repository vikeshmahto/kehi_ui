import { apiClient } from './api';

export interface Message {
  id: number;
  business_id: string;
  patient_id: string;
  direction: 'inbound' | 'outbound';
  channel: 'sms' | 'email';
  body: string;
  is_read: boolean;
  status: 'sent' | 'received' | 'failed' | 'delivered';
  created_at: string;
}

export interface Thread {
  patient_id: string;
  patient_name: string;
  phone_number: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

export const smsService = {
  // Get all conversation threads
  getThreads: async (businessId: string): Promise<Thread[]> => {
    const response = await apiClient.get(`/sms/threads/${businessId}`);
    return Array.isArray(response.data) ? response.data : [];
  },

  // Get messages for a specific patient
  getMessages: async (businessId: string, patientId: string): Promise<Message[]> => {
    const response = await apiClient.get(`/sms/messages/${businessId}/${patientId}`);
    return Array.isArray(response.data) ? response.data : [];
  },

  // Send a message
  sendSms: async (businessId: string, patientId: string, body: string) => {
    const response = await apiClient.post(`/sms/send`, {
      business_id: businessId,
      patient_id: patientId,
      body
    });
    return response.data;
  }
};
