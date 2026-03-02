'use client';

import { useEffect, useState } from 'react';
import { CalendarCheck, PhoneCall, Eye, Filter } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';

interface Appointment {
  appointment_id: string;
  patient_name: string;
  patient_phone: string;
  scheduled_time: string;
  status: string;
  reason_for_visit: string;
}

interface CallLog {
  call_id: string;
  patient_name: string;
  patient_phone: string;
  started_at: string;
  call_status: string;
  call_duration: number;
}

export default function StaffDashboardPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'appointments' | 'calls'>('appointments');
  const [statusFilter, setStatusFilter] = useState('');
  const { showToast } = useToast();

  const businessId = typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('business_info') || '{}').id
    : null;

  useEffect(() => {
    if (activeTab === 'appointments') {
      fetchAppointments();
    } else {
      fetchCallLogs();
    }
  }, [activeTab, statusFilter]);

  const fetchAppointments = async () => {
    if (!businessId) return;

    setIsLoading(true);
    try {
      const response = await apiClient.get('/appointments', {
        params: { business_id: businessId, status: statusFilter || undefined },
      });
      setAppointments(response.data.appointments || []);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load appointments', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCallLogs = async () => {
    if (!businessId) return;

    setIsLoading(true);
    try {
      const response = await apiClient.get('/calls', {
        params: { business_id: businessId },
      });
      setCallLogs(response.data.calls || []);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load call logs', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Staff Dashboard</h1>
        <p className="text-gray-600">View appointments and call logs (Read-only access)</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('appointments')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'appointments'
                ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:bg-gray-50'
              }`}
          >
            <CalendarCheck className="w-5 h-5 inline mr-2" />
            Appointments
          </button>
          <button
            onClick={() => setActiveTab('calls')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'calls'
                ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:bg-gray-50'
              }`}
          >
            <PhoneCall className="w-5 h-5 inline mr-2" />
            Call Logs
          </button>
        </div>

        {/* Filters */}
        {activeTab === 'appointments' && (
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center gap-4">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="p-6">
          {isLoading ? (
            <LoadingSpinner size="lg" text={`Loading ${activeTab}...`} />
          ) : activeTab === 'appointments' ? (
            appointments.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck className="w-12 h-12" />}
                title="No appointments found"
                description="There are no appointments to display"
              />
            ) : (
              <div className="space-y-4">
                {appointments.map((apt) => (
                  <div
                    key={apt.appointment_id}
                    className="p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 text-lg">{apt.patient_name}</h4>
                        <p className="text-sm text-gray-500">{apt.patient_phone}</p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${apt.status === 'confirmed' || apt.status === 'completed'
                            ? 'bg-green-100 text-green-700'
                            : apt.status === 'cancelled'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                      >
                        {apt.status}
                      </span>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Date & Time:</span>
                        <p className="font-medium text-gray-900">
                          {new Date(apt.scheduled_time).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-500">Reason:</span>
                        <p className="font-medium text-gray-900">{apt.reason_for_visit || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            callLogs.length === 0 ? (
              <EmptyState
                icon={<PhoneCall className="w-12 h-12" />}
                title="No call logs found"
                description="There are no call logs to display"
              />
            ) : (
              <div className="space-y-4">
                {callLogs.map((call) => (
                  <div
                    key={call.call_id}
                    className="p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 text-lg">
                          {call.patient_name || 'Unknown Caller'}
                        </h4>
                        <p className="text-sm text-gray-500">{call.patient_phone}</p>
                      </div>
                      <div className="flex gap-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${call.call_status === 'ended'
                              ? 'bg-green-100 text-green-700'
                              : call.call_status === 'failed'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                        >
                          {call.call_status}
                        </span>
                        {call.call_duration > 0 && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                            {formatDuration(call.call_duration)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-500">Started At:</span>
                      <p className="font-medium text-gray-900">
                        {new Date(call.started_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> You have read-only access to appointments and call logs.
          Contact your manager to modify or reschedule appointments.
        </p>
      </div>
    </div>
  );
}
