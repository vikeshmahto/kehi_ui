'use client';

import { useState, useEffect } from 'react';
import { Calendar, Filter, ChevronDown, X } from 'lucide-react';
import { ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';

interface Agent {
  user_id: string;
  name: string;
  email: string;
}

interface Appointment {
  appointment_id: string;
  patient_name: string;
  patient_phone: string;
  scheduled_time: string;
  status: string;
  reason_for_visit: string;
  business_name: string;
}

export default function OwnerAppointmentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    if (selectedAgent) {
      fetchAppointments();
    }
  }, [selectedAgent, statusFilter]);

  const fetchAgents = async () => {
    try {
      const data = await ownerService.listAgents();
      setAgents(data.agents);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load agents', 'error');
    }
  };

  const fetchAppointments = async () => {
    if (!selectedAgent) return;

    setIsLoading(true);
    try {
      const data = await ownerService.getAppointmentsByAgent(selectedAgent, {
        status: statusFilter || undefined,
      });
      setAppointments(data.appointments);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load appointments', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedAgentName = agents.find((a) => a.user_id === selectedAgent)?.name || 'Select Agent';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Appointments by Agent</h1>
        <p className="text-gray-600">View all appointments for any agent on the platform</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Agent Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Agent
            </label>
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">-- Select an agent --</option>
              {agents.map((agent) => (
                <option key={agent.user_id} value={agent.user_id}>
                  {agent.name} ({agent.email})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              disabled={!selectedAgent}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            >
              <option value="">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Appointments List */}
      {!selectedAgent ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="Select an agent"
          description="Choose an agent from the dropdown to view their appointments"
        />
      ) : isLoading ? (
        <LoadingSpinner size="lg" text="Loading appointments..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="No appointments found"
          description={`No appointments found for ${selectedAgentName}${statusFilter ? ` with status "${statusFilter}"` : ''}`}
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">
              {appointments.length} appointment{appointments.length !== 1 ? 's' : ''} for {selectedAgentName}
            </h3>
          </div>
          <div className="divide-y divide-gray-200">
            {appointments.map((apt) => (
              <div key={apt.appointment_id} className="p-6 hover:bg-gray-50 transition-colors">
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
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Business:</span>
                    <p className="font-medium text-gray-900">{apt.business_name}</p>
                  </div>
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
        </div>
      )}
    </div>
  );
}
